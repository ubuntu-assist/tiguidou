import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const VARIANTS: Readonly<Record<ButtonVariant, string>> = {
  // White on Rose profond is 4.9:1; never white on Rose aurore (docs/09).
  primary: "bg-rose-deep text-white",
  secondary: "border-2 border-indigo text-indigo",
  ghost: "text-indigo underline-offset-4 hover:underline",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
}

/** Touch target ≥ 44 px (min-h-11), Atkinson Bold 16 (docs/09). */
export function Button({ variant = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-pill px-6 font-text text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-50 ${VARIANTS[variant]} ${className}`.trim()}
      {...props}
    />
  );
}
