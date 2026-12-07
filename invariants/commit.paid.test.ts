import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { commit, isCommitted, isPaid, openRound, reveal, settleReveal, sha256Hex } from "./commit.ts";

describe("isPaid", () => {
  it("stays false until settleReveal", () => {
    const secret = "aabbccdd";
    let round = openRound({
      id: 1,
      player: "alice",
      house: "houseacct",
      bond: 100n,
      timeoutSec: 60,
      nowTs: 1_000,
    });
    const committed = commit(round, sha256Hex(secret));
    assert.equal(committed.ok, true);
    if (!committed.ok) return;
    assert.equal(isCommitted(committed.round), true);
    assert.equal(isPaid(committed.round), false);
    const revealed = reveal(committed.round, secret);
    assert.equal(revealed.ok, true);
    if (!revealed.ok) return;
    const paid = settleReveal(revealed.round);
    assert.equal(paid.ok, true);
    if (!paid.ok) return;
    assert.equal(isPaid(paid.round), true);
  });
});
