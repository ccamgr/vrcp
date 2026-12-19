export function getEmojiSpritesheetColumns(
  frames: number | undefined,
): number | undefined {
  if (!Number.isInteger(frames) || !frames || frames < 1 || frames > 64)
    return undefined;
  return frames > 16 ? 8 : frames > 4 ? 4 : 2;
}
