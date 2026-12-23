import type { ComponentProps, ReactNode } from "react";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`card ${className}`} {...props} />;
}

export function Button(props: ComponentProps<"button">) {
  return <button type="button" {...props} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

export function Badge({ tone, children }: { tone: "gold" | "sage"; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Progress({ value }: { value: number }) {
  return <progress max={100} value={value} aria-label={value + "%"} />;
}
