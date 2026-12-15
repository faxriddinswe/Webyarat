"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="font-serif text-3xl font-semibold">Nimadir xato ketdi</h1>
      <p className="text-text-2 mt-3">
        Sahifani qayta yuklab koʻring. Ishingiz brauzerda saqlangan.
      </p>
      <Button className="mt-6" onClick={reset}>
        Qayta urinish
      </Button>
    </main>
  );
}
