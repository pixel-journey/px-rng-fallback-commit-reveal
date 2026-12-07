import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { commit, isCommitted, isOpen, openRound } from "./commit.ts";

describe("isOpen", () => {
  it("is true after openRound and false after commit", () => {
    const round = openRound({
      id: 1,
      player: "alice",
      house: "house",
      bond: 100n,
      timeoutSec: 3600,
      nowTs: 1000,
    });
    assert.equal(isOpen(round), true);
    const next = commit(
      round,
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    );
    assert.equal(next.ok, true);
    if (!next.ok) return;
    assert.equal(isOpen(next.round), false);
    assert.equal(isCommitted(next.round), true);
  });
});
