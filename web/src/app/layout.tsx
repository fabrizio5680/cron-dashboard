import { Archivo, Source_Serif_4 } from "next/font/google";
import "./globals.css";

export const metadata = { title: "Cron Dashboard" };

// Self-hosted at build. CSS variables only, so /admin (FireCMS) keeps its own type.
const grotesk = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-grotesk" });
const text = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-text" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
