import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  interactive?: boolean;
};

export function Card({ children, className = "", interactive = false, ...props }: CardProps) {
  return (
    <div className={`vrcp-card ${interactive ? "vrcp-card--interactive" : ""} ${className}`} {...props}>
      {children}
    </div>
  );
}
