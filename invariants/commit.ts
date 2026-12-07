/** True when the house was slashed for withholding the reveal. */
export function isSlashed(round: Round): boolean {
  return round.phase === "slashed";
}

/** True while waiting for house reveal (committed phase). */
export function isCommitted(round: Round): boolean {
  return round.phase === "committed";
}

/** True after settleReveal pays the house. */
export function isPaid(round: Round): boolean {
  return round.phase === "paid";
}
