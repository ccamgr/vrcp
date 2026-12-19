import type { PublicProfile } from "@/generated/vrcapi";

export function getProfileColor(color?: string): string | undefined {
  return color && /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : undefined;
}

export function getProfileGradient(
  profile?: PublicProfile,
): [string, string] | undefined {
  const top = getProfileColor(profile?.backgroundGradientTop);
  const bottom = getProfileColor(profile?.backgroundGradientBottom);
  return top && bottom ? [top, bottom] : undefined;
}
