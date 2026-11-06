import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import "./globals.css";

export const metadata = { title: "Cron Dashboard" };

// Self-hosted at build. CSS variables only, so /admin (FireCMS) keeps its own type.
const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const text = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-text" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
