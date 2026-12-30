import { ApiError } from "../lib/session.js";
import { translate, type Locale } from "@hasib/shared";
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

export function Empty({ locale }: { locale: Locale }) {
  return <p className="empty">{translate(locale, "empty")}</p>;
}

export function RequestError({ locale, retry, error }: { error?: unknown; locale: Locale; retry: () => void }) {
  return <div role="alert">
    <p>{translate(locale, "failed")}</p>
    {error instanceof ApiError && error.requestId && <p><bdi dir="ltr">{error.code} · {error.requestId}</bdi></p>}
    <Button onClick={retry}>{translate(locale, "refresh")}</Button>
  </div>;
}
