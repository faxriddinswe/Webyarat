"use client";

import { Bookmark, Check, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useSyncExternalStore } from "react";

export const STEPS = ["Yuklash", "Tahlil", "Koʻrib chiqish", "Tayyor"] as const;

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      aria-label={dark ? "Yorugʻ mavzu" : "Qorongʻi mavzu"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="text-text-2 hover:bg-surface-2 flex size-11 items-center justify-center rounded-lg"
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

export function Header({ step }: { step?: number }) {
  return (
    <header className="border-border bg-bg/90 sticky top-0 z-20 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl font-semibold">
          <Bookmark size={20} className="text-accent" fill="currentColor" aria-hidden />
          Blogen
        </Link>
        {step !== undefined && (
          <nav aria-label="Qadamlar" className="hidden md:block">
            <ol className="flex items-center gap-2 text-sm">
              {STEPS.map((s, i) => {
                const done = i < step;
                const active = i === step;
                return (
                  <li
                    key={s}
                    className="flex items-center gap-2"
                    aria-current={active ? "step" : undefined}
                  >
                    <span
                      className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                        active || done ? "bg-accent text-on-accent" : "bg-surface-2 text-muted"
                      }`}
                    >
                      {done ? <Check size={14} /> : i + 1}
                    </span>
                    <span className={active ? "text-text font-medium" : "text-muted"}>{s}</span>
                    {i < STEPS.length - 1 && (
                      <span className="bg-border mx-1 h-px w-6" aria-hidden />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
        {step !== undefined && (
          <span className="text-muted text-sm md:hidden" aria-label={`${step + 1} / 4 qadam`}>
            {step + 1} / 4
          </span>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
