import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getEmojiSpritesheetColumns } from "../src/lib/emojiSpritesheet";

test("chooses the spritesheet grid for supported frame counts", () => {
  assert.equal(getEmojiSpritesheetColumns(4), 2);
  assert.equal(getEmojiSpritesheetColumns(5), 4);
  assert.equal(getEmojiSpritesheetColumns(16), 4);
  assert.equal(getEmojiSpritesheetColumns(17), 8);
  assert.equal(getEmojiSpritesheetColumns(64), 8);
  assert.equal(getEmojiSpritesheetColumns(undefined), undefined);
  assert.equal(getEmojiSpritesheetColumns(0), undefined);
  assert.equal(getEmojiSpritesheetColumns(65), undefined);
});
