import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isSlashed, openRound } from "./commit.ts";

describe("isSlashed", () => {
  it("is false on a fresh open round", () => {
    const round = openRound({
      id: 1,
      player: "alice",
      house: "house",
      bond: 100n,
      timeoutSec: 60,
      nowTs: 1000,
    });
    assert.equal(isSlashed(round), false);
  });
});
