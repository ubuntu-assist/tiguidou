import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-lg border border-line bg-white p-6 text-slate ${className}`.trim()}
      {...props}
    />
  );
}
