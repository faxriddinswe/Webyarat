import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-border text-muted mt-8 border-t py-6 text-center text-sm">
      <nav aria-label="Maʼlumot" className="flex flex-wrap items-center justify-center gap-x-6">
        <Link href="/qanday-ishlaydi" className="inline-flex min-h-11 items-center hover:underline">
          Qanday ishlaydi
        </Link>
        <Link href="/maxfiylik" className="inline-flex min-h-11 items-center hover:underline">
          Maxfiylik
        </Link>
      </nav>
      <p className="mt-1">Yaratuvchi: Faxriddin Baxtiyorov</p>
    </footer>
  );
}
