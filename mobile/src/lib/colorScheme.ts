export function resolveColorScheme(
  preference: "light" | "dark" | "system",
  system: "light" | "dark" | null | undefined,
): "light" | "dark" {
  return preference === "system"
    ? system === "dark"
      ? "dark"
      : "light"
    : preference;
}
