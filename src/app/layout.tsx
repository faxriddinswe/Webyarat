import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blogen — Telegram kanalingizni chiroyli saytga aylantiring",
  description:
    "Telegram kanalingizni tez va chiroyli maqolalar saytiga aylantiring. Fayl kompyuteringizda qayta ishlanadi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body className="bg-bg text-text antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
