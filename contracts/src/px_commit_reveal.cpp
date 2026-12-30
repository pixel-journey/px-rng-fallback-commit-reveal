#include <eosio/action.hpp>
#include <eosio/asset.hpp>
#include <eosio/crypto.hpp>
#include <eosio/eosio.hpp>
#include <eosio/system.hpp>
#include <string>
#include <tuple>
#include <vector>

using namespace eosio;

/**
 * Educational two-party P2P commit-reveal escrow contract for WAX / Antelope.
 *
 * Teaches:
 * - On-chain eosio::sha256 commitment verification (commit_hash == sha256(secret_bytes))
 * - Bonded timeout / permissionless slash() as the Antelope alternative to deferred transactions
 * - State machine transitions: open -> committed -> revealed (or slashed on timeout)
 * - RAM hygiene: erasing settled rounds
 *
 * Randomness policy:
 * - Use orng.wax VRF for value-bearing drops and house games on WAX.
 * - Commit-reveal is appropriate for two-party P2P escrow where a bonded timeout penalizes non-reveal.
 *
 * Educational example — not deployed on mainnet and not audited.
 */
CONTRACT px_commit_reveal : public contract {
public:
    using contract::contract;

    static constexpr uint32_t MIN_TIMEOUT = 60;
    static constexpr uint32_t MAX_TIMEOUT = 86400 * 7;

    enum phase_t : uint8_t {
        PHASE_OPEN = 0,
        PHASE_COMMITTED = 1,
    };

    struct [[eosio::table]] round_row {
        uint64_t round_id = 0;
        name player;
        name house;
        name token_contract;
        asset bond;
        checksum256 commit_hash{};
        uint32_t commit_sec = 0;
        uint32_t timeout_sec = 0;
        uint8_t phase = PHASE_OPEN;

        uint64_t primary_key() const { return round_id; }
    };

    using rounds_table = multi_index<"rounds"_n, round_row>;

    [[eosio::action]]
    void openround(
        uint64_t round_id,
        const name& player,
        const name& house,
        const name& token_contract,
        const asset& bond,
        uint32_t timeout_sec
    ) {
        require_auth(player);
        check(is_account(house), "house account does not exist");
        check(is_account(token_contract), "token contract does not exist");
        check(player != house, "player and house must differ");
        check(bond.is_valid() && bond.amount > 0, "bond must be positive");
        check(timeout_sec >= MIN_TIMEOUT && timeout_sec <= MAX_TIMEOUT, "timeout out of bounds");

        rounds_table tbl(get_self(), get_self().value);
        check(tbl.find(round_id) == tbl.end(), "round_id already exists");

        tbl.emplace(player, [&](auto& r) {
            r.round_id = round_id;
            r.player = player;
            r.house = house;
            r.token_contract = token_contract;
            r.bond = bond;
            r.timeout_sec = timeout_sec;
            r.phase = PHASE_OPEN;
        });
    }

    [[eosio::action]]
    void commit(uint64_t round_id, const checksum256& commit_hash) {
        rounds_table tbl(get_self(), get_self().value);
        auto it = tbl.find(round_id);
        check(it != tbl.end(), "round not found");
        check(it->phase == PHASE_OPEN, "round is not open");
        require_auth(it->house);

        const uint32_t now = current_time_point().sec_since_epoch();
        tbl.modify(it, same_payer, [&](auto& r) {
            r.commit_hash = commit_hash;
            r.commit_sec = now;
            r.phase = PHASE_COMMITTED;
        });
    }

    [[eosio::action]]
    void reveal(uint64_t round_id, const std::string& secret_hex) {
        rounds_table tbl(get_self(), get_self().value);
        auto it = tbl.find(round_id);
        check(it != tbl.end(), "round not found");
        check(it->phase == PHASE_COMMITTED, "round is not committed");
        require_auth(it->house);

        const uint32_t now = current_time_point().sec_since_epoch();
        check(now < it->commit_sec + it->timeout_sec, "reveal window expired; call slash");

        const std::vector<char> raw = decode_hex(secret_hex);
        const checksum256 computed = sha256(raw.data(), static_cast<uint32_t>(raw.size()));
        check(computed == it->commit_hash, "secret does not match commit_hash");

        // Derive parity bit from the first byte of the verified hash (educational 50/50 settlement).
        const auto bytes = computed.extract_as_byte_array();
        const name winner = (bytes[0] & 1U) == 0U ? it->player : it->house;
        const asset payout = it->bond;
        const name token_contract = it->token_contract;

        tbl.erase(it); // RAM hygiene

        action(
            permission_level{get_self(), "active"_n},
            token_contract,
            "transfer"_n,
            std::make_tuple(get_self(), winner, payout, std::string("commit-reveal settlement"))
        ).send();
    }

    // Permissionless timeout (deferred-transaction alternative):
    // If house withholds the reveal past timeout_sec, anyone can slash the bond to the player.
    [[eosio::action]]
    void slash(uint64_t round_id) {
        rounds_table tbl(get_self(), get_self().value);
        auto it = tbl.find(round_id);
        check(it != tbl.end(), "round not found");
        check(it->phase == PHASE_COMMITTED, "round is not committed");

        const uint32_t now = current_time_point().sec_since_epoch();
        check(now >= it->commit_sec + it->timeout_sec, "timeout not reached yet");

        const name player = it->player;
        const asset payout = it->bond;
        const name token_contract = it->token_contract;

        tbl.erase(it); // RAM hygiene

        action(
            permission_level{get_self(), "active"_n},
            token_contract,
            "transfer"_n,
            std::make_tuple(get_self(), player, payout, std::string("commit-reveal timeout slash"))
        ).send();
    }

private:
    static uint8_t hex_nibble(char c) {
        if (c >= '0' && c <= '9') return static_cast<uint8_t>(c - '0');
        if (c >= 'a' && c <= 'f') return static_cast<uint8_t>(10 + (c - 'a'));
        check(false, "secret_hex must be lowercase hex");
        return 0;
    }

    static std::vector<char> decode_hex(const std::string& hex) {
        check(hex.size() >= 8 && hex.size() <= 64, "secret_hex length must be 8..64");
        check((hex.size() % 2) == 0, "secret_hex must have even length");
        std::vector<char> out;
        out.reserve(hex.size() / 2);
        for (size_t i = 0; i < hex.size(); i += 2) {
            const uint8_t byte = static_cast<uint8_t>((hex_nibble(hex[i]) << 4) | hex_nibble(hex[i + 1]));
            out.push_back(static_cast<char>(byte));
        }
        return out;
    }
};
