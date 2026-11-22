import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "quiet" | "outline" | "destructive";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: ReactNode;
};

export function Button({
  children,
  className = "",
  icon,
  type = "button",
  variant = "quiet",
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`vrcp-button vrcp-button--${variant} ${className}`} {...props}>
      {icon}
      {children}
    </button>
  );
}

type IconButtonProps = Omit<ButtonProps, "children" | "icon"> & {
  "aria-label": string;
  children: ReactNode;
};

export function IconButton({ children, className = "", ...props }: IconButtonProps) {
  return (
    <Button className={`vrcp-button--icon ${className}`} {...props}>
      {children}
    </Button>
  );
}
