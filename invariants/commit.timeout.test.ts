import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { commit, openRound, secondsUntilSlash, sha256Hex } from "./commit.ts";

describe("secondsUntilSlash", () => {
  it("is 40 with 60s timeout after 20s, 0 when eligible, null when open", () => {
    const open = openRound({
      id: 1,
      player: "alice",
      house: "housea",
      bond: 10n,
      timeoutSec: 60,
      nowTs: 1000,
    });
    assert.equal(secondsUntilSlash(open, 1000), null);
    const secret = "aabbccddeeff0011";
    const hash = sha256Hex(secret);
    const c = commit(open, hash);
    assert.equal(c.ok, true);
    if (!c.ok) return;
    assert.equal(secondsUntilSlash(c.round, 1020), 40);
    assert.equal(secondsUntilSlash(c.round, 1060), 0);
  });
});
