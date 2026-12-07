import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { commit, isCommitted, isSlashed, openRound } from "./commit.ts";

describe("isCommitted", () => {
  it("is false on open and true after commit", () => {
    const open = openRound({
      id: 1,
      player: "alice",
      house: "housea",
      bond: 100n,
      timeoutSec: 3600,
      nowTs: 1000,
    });
    assert.equal(isCommitted(open), false);
    assert.equal(isSlashed(open), false);
    const hash = "a".repeat(64);
    const next = commit(open, hash);
    assert.equal(next.ok, true);
    if (!next.ok) return;
    assert.equal(isCommitted(next.round), true);
  });
});
