import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";

export default function NotFound() {
  return (
    <StaticPage title="Sahifa topilmadi">
      <p>Bunday sahifa yoʻq yoki koʻchirilgan.</p>
      <Link href="/" className="text-accent inline-flex min-h-11 items-center underline">
        Bosh sahifaga qaytish
      </Link>
    </StaticPage>
  );
}
