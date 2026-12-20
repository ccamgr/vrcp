import { strict as assert } from "node:assert";
import { test } from "node:test";
import { resolveColorScheme } from "../src/lib/colorScheme";

test("uses the selected theme or follows the system setting", () => {
  assert.equal(resolveColorScheme("light", "dark"), "light");
  assert.equal(resolveColorScheme("dark", "light"), "dark");
  assert.equal(resolveColorScheme("system", "dark"), "dark");
  assert.equal(resolveColorScheme("system", "light"), "light");
  assert.equal(resolveColorScheme("system", null), "light");
});
