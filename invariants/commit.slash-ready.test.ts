import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  commit,
  isSlashReady,
  openRound,
  secondsUntilSlash,
} from "./commit.ts";

describe("isSlashReady", () => {
  it("is true only after the bond timeout", () => {
    const open = openRound({
      id: 1,
      player: "alice",
      house: "house",
      bond: 10n,
      timeoutSec: 60,
      nowTs: 1000,
    });
    const c = commit(open, "a".repeat(64));
    assert.equal(c.ok, true);
    if (!c.ok) return;
    assert.equal(secondsUntilSlash(c.round, 1059), 1);
    assert.equal(isSlashReady(c.round, 1059), false);
    assert.equal(secondsUntilSlash(c.round, 1060), 0);
    assert.equal(isSlashReady(c.round, 1060), true);
  });
});
