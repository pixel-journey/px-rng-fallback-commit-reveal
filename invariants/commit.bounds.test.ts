import assert from "node:assert/strict";
import test from "node:test";
import { coinFromSecret, openRound } from "./commit.ts";

const base = {
  id: 1,
  player: "alice",
  house: "houseacct",
  bond: 1n,
  nowTs: 1000,
};

test("59 seconds is refused and 60 is the shortest timeout", () => {
  assert.throws(() => openRound({ ...base, timeoutSec: 59 }), /bad timeout/);
  assert.equal(openRound({ ...base, timeoutSec: 60 }).timeoutSec, 60);
  assert.equal(openRound({ ...base, timeoutSec: 604800 }).timeoutSec, 604800);
  assert.throws(() => openRound({ ...base, timeoutSec: 604801 }), /bad timeout/);
  assert.equal(604800, 86400 * 7);
});

test("the second byte does not choose the side", () => {
  assert.equal(coinFromSecret("00" + "ff".repeat(31)), "player");
  assert.equal(coinFromSecret("01" + "00".repeat(31)), "house");
});
