import type { ComponentProps, ReactNode } from "react";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={"rounded-3xl shadow-sm " + className} {...props} />;
}

export function Button({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" className={"rounded-full px-4 py-2 " + className} {...props} />;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-xs font-bold uppercase">{children}</p>;
}

export function Badge({ tone, children }: { tone: "gold" | "sage"; children: ReactNode }) {
  return <span className={tone === "gold" ? "bg-gold/20" : "bg-sage/20"}>{children}</span>;
}

export function Progress({ value }: { value: number }) {
  return <progress className="w-full" max={100} value={value} aria-label={value + "%"} />;
}
