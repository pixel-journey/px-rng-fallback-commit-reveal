import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  commit,
  isPaid,
  isRevealed,
  openRound,
  reveal,
  settleReveal,
  sha256Hex,
} from "./commit.ts";

const SECRET = "aabbccdd11223344";

describe("isRevealed", () => {
  it("is true after reveal and false after settleReveal", () => {
    let round = openRound({
      id: 1,
      player: "alice",
      house: "housea",
      bond: 100n,
      timeoutSec: 120,
      nowTs: 1_000,
    });
    const c = commit(round, sha256Hex(SECRET));
    assert.equal(c.ok, true);
    if (!c.ok) return;
    const r = reveal(c.round, SECRET);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(isRevealed(r.round), true);
    const paid = settleReveal(r.round);
    assert.equal(paid.ok, true);
    if (!paid.ok) return;
    assert.equal(isRevealed(paid.round), false);
    assert.equal(isPaid(paid.round), true);
  });
});
