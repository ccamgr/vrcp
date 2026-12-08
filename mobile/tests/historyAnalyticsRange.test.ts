import { strict as assert } from "node:assert";
import { test } from "node:test";
import { historyAnalyticsStart } from "../src/lib/funcs/historyAnalyticsRange";

test("ranges use local calendar boundaries and all time has no date cutoff", () => {
  const now = new Date(2025, 2, 31, 14, 15, 30);
  assert.equal(historyAnalyticsStart("week", now), new Date(2025, 2, 24, 14, 15, 30).getTime());
  assert.equal(historyAnalyticsStart("month", now), new Date(2025, 1, 28, 14, 15, 30).getTime());
  assert.equal(historyAnalyticsStart("year", now), new Date(2024, 2, 31, 14, 15, 30).getTime());
  assert.equal(historyAnalyticsStart("all", now), Number.MIN_SAFE_INTEGER);
  assert.equal(now.getDate(), 31);
});

test("one year from leap day clamps to February 28", () => {
  const now = new Date(2024, 1, 29, 9, 30);
  assert.equal(historyAnalyticsStart("year", now), new Date(2023, 1, 28, 9, 30).getTime());
});
