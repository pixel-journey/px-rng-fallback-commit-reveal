import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  commit,
  isOpen,
  isTerminal,
  openRound,
  reveal,
  settleReveal,
  sha256Hex,
  slashTimeout,
} from "./commit.ts";

const SECRET = "aabbccddeeff0011";

describe("isTerminal", () => {
  it("is true after paid or slashed", () => {
    let round = openRound({
      id: 1,
      player: "alice",
      house: "house",
      bond: 100n,
      timeoutSec: 60,
      nowTs: 1000,
    });
    assert.equal(isOpen(round), true);
    assert.equal(isTerminal(round), false);

    const c = commit(round, sha256Hex(SECRET));
    assert.equal(c.ok, true);
    if (!c.ok) return;
    const r = reveal(c.round, SECRET);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    const paid = settleReveal(r.round);
    assert.equal(paid.ok, true);
    if (!paid.ok) return;
    assert.equal(isTerminal(paid.round), true);

    const c2 = commit(round, sha256Hex(SECRET));
    assert.equal(c2.ok, true);
    if (!c2.ok) return;
    const slashed = slashTimeout(c2.round, 1000 + 60);
    assert.equal(slashed.ok, true);
    if (!slashed.ok) return;
    assert.equal(isTerminal(slashed.round), true);
  });
});
