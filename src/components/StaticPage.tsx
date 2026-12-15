import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function StaticPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">{title}</h1>
        <div className="text-text-2 mt-6 grid gap-5 leading-relaxed">{children}</div>
      </main>
      <Footer />
    </>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="text-text mt-4 font-serif text-2xl font-semibold">{children}</h2>;
}

export function Shot({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`Skrinshot oʻrni: ${label}`}
      className="border-border-dashed bg-surface text-muted flex h-40 items-center justify-center rounded-xl border-2 border-dashed text-sm"
    >
      Skrinshot: {label}
    </div>
  );
}
