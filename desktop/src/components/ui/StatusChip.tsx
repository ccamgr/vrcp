import type { ReactNode } from "react";

type ChipTone = "neutral" | "primary" | "success" | "warning" | "danger";

export function StatusChip({
  children,
  className = "",
  tone = "neutral",
}: {
  children: ReactNode;
  className?: string;
  tone?: ChipTone;
}) {
  return <span className={`vrcp-chip vrcp-chip--${tone} ${className}`}>{children}</span>;
}
