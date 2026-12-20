import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createSettingsWriter } from "../src/lib/settingsWriter";

test("preserves rapid changes and writes them in order", async () => {
  const writes: string[] = [];
  let releaseFirst!: () => void;
  const firstWrite = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  const writer = createSettingsWriter(
    { theme: "light", groups: { a: true, b: true } },
    async (patch) => {
      if (patch.theme) await firstWrite;
      writes.push(JSON.stringify(patch));
    },
  );
  const first = writer.update({ theme: "dark" });
  const second = writer.update((previous) => ({
    groups: { ...previous.groups, a: false },
  }));
  const third = writer.update((previous) => ({
    groups: { ...previous.groups, b: false },
  }));
  assert.deepEqual(third.value, {
    theme: "dark",
    groups: { a: false, b: false },
  });
  releaseFirst();
  await Promise.all([first.persisted, second.persisted, third.persisted]);
  assert.deepEqual(writes, [
    '{"theme":"dark"}',
    '{"groups":{"a":false,"b":true}}',
    '{"groups":{"a":false,"b":false}}',
  ]);
});

test("a failed write does not prevent later changes from being saved", async () => {
  const writes: number[] = [];
  const writer = createSettingsWriter({ n: 0 }, async ({ n }) => {
    if (n === 1) throw new Error("storage failed");
    if (n !== undefined) writes.push(n);
  });
  const first = writer.update({ n: 1 });
  const second = writer.update({ n: 2 });
  await assert.rejects(first.persisted);
  await second.persisted;
  assert.deepEqual(writes, [2]);
});
