import assert from "node:assert/strict";
import { test } from "node:test";
import { isCardExpired } from "../src/lib/card.ts";

test("a card works through the last day of its month", () => {
  // Regression: a card was refused from the 1st of the month printed on it.
  assert.equal(isCardExpired("12/26", new Date(2026, 11, 1)), false);
  assert.equal(isCardExpired("12/26", new Date(2026, 11, 31, 23, 59)), false);
  assert.equal(isCardExpired("12/26", new Date(2027, 0, 1)), true);
});

test("past and future months", () => {
  const now = new Date(2026, 11, 22);
  assert.equal(isCardExpired("11/26", now), true);
  assert.equal(isCardExpired("01/27", now), false);
  assert.equal(isCardExpired("12/25", now), true);
});
