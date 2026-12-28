import type { PublicProfile } from "@/generated/vrcapi";

export type ProfileAppearance = {
  gradient?: [string, string];
  buttonColor?: string;
  iconColor?: string;
  subtextColor?: string;
};

export function getProfileColor(color?: string): string | undefined {
  return color && /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : undefined;
}

export function getProfileGradient(
  profile?: PublicProfile,
): [string, string] | undefined {
  if (profile?.backgroundType && profile.backgroundType !== "gradient")
    return undefined;
  const top = getProfileColor(profile?.backgroundGradientTop);
  const bottom = getProfileColor(profile?.backgroundGradientBottom);
  return top && bottom ? [top, bottom] : undefined;
}

export function getProfileAppearance(
  profile: PublicProfile | undefined,
  enabled: boolean,
): ProfileAppearance | undefined {
  if (!enabled || !profile) return undefined;
  return {
    gradient: getProfileGradient(profile),
    buttonColor: getProfileColor(profile.themeButtonColor),
    iconColor: getProfileColor(profile.themeIconColor),
    subtextColor: getProfileColor(profile.themeSubtextColor),
  };
}
