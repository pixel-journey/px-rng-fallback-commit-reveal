# Commit-reveal fallback (bonded house)

Educational open → commit → reveal or slash-to-player. Prefer orng.wax when available.

A timeout of `59` seconds is refused. `60` is the shortest, and `604800` is the longest. The coin reads the first byte only: `00` followed by `ff` bytes is the player, and `01` followed by `00` bytes is the house. [FIFTY-NINE.md](FIFTY-NINE.md).

| Doc | Role |
| --- | --- |
| [EDUCATION.md](EDUCATION.md) | Lifecycle |
| [WORKED-EXAMPLES.md](WORKED-EXAMPLES.md) | Slash / settle |
| [TIPS.md](TIPS.md) | Bond design |
| [SECURITY.md](SECURITY.md) | Gaps |
| [SOURCES.md](SOURCES.md) | Links |

```bash
npm test
```

MIT — Pixel Journey


## C++ Smart Contract (`contracts/src/px_commit_reveal.cpp`)

This repository now includes a compiling Antelope / WAX C++17 contract (`px_commit_reveal`) built deterministically in CI via `waxteam/cdt:v5.0.3wax02-v4.1.0`.

- **Status**: Educational example — not deployed on WAX mainnet and not audited.
- **Randomness rule**: Prefer `orng.wax` VRF for value-bearing drops and games on WAX. Use commit-reveal only for P2P escrow where a bonded timeout makes withholding strictly unprofitable.

### Actions & Invariants

- `openround(round_id, player, house, token_contract, bond, timeout_sec)`: Player pays RAM to open a round with bounded timeout (`60s..7d`).
- `commit(round_id, commit_hash)`: House commits `sha256(secret_bytes)` and starts the reveal clock.
- `reveal(round_id, secret_hex)`: House reveals lowercase hex before `commit_sec + timeout_sec`; contract verifies `eosio::sha256` on-chain, settles the bond, and erases the row.
- `slash(round_id)`: Permissionless timeout (replaces deprecated deferred transactions). Once `now >= commit_sec + timeout_sec`, anyone may slash the bond to `player`.

### Common Misconceptions

- **"Commit-reveal prevents the last revealer from aborting."** False. Without a bond at least as large as the maximum payout, the house can simply refuse to reveal whenever it loses.
- **"Hashing the hex ASCII string is the same as hashing the raw bytes."** False. Match the exact encoding between off-chain commitment and on-chain `eosio::sha256` (this contract decodes lowercase hex into raw bytes before hashing).

### Read More

- [WAX RNG (`orng.wax`) Docs](https://docs.wax.io/build/tools/wax-rng/)
- [Antelope Crypto Intrinsics (`eosio::sha256`)](https://docs.antelope.io/)
