import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  const styles = {
    primary: "bg-accent text-on-accent hover:opacity-90 disabled:opacity-40",
    secondary: "border border-border bg-surface text-text hover:bg-surface-2 disabled:opacity-40",
    ghost: "text-text-2 hover:bg-surface-2",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition disabled:cursor-not-allowed ${styles} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`border-border bg-surface rounded-xl border p-5 ${className}`}>
      {children}
    </section>
  );
}

export function Pill({ children, warn = false }: { children: ReactNode; warn?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        warn ? "bg-warn-bg text-warn-text" : "bg-accent-soft text-accent-soft-text"
      }`}
    >
      {children}
    </span>
  );
}

export function StickyAction({ children }: { children: ReactNode }) {
  return (
    <div className="border-border bg-bg/95 fixed inset-x-0 bottom-0 z-10 border-t p-3 md:static md:border-0 md:bg-transparent md:p-0">
      {children}
    </div>
  );
}
