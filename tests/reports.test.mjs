import assert from "node:assert/strict";
import { test } from "node:test";
import { settledStatus } from "../src/lib/reports.ts";

test("dismissing a report is not the same as acting on it", () => {
  assert.equal(settledStatus("dismiss"), "dismissed");
  for (const action of ["warn", "suspend", "ban"]) assert.equal(settledStatus(action), "actioned");
});
