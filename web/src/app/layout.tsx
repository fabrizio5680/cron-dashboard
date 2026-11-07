import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { Pwa } from "./pwa";

export const metadata = {
  title: "Hermes Dashboard",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Hermes", statusBarStyle: "black-translucent" },
};
export const viewport = { themeColor: "#0b1020" };

// Self-hosted at build. CSS variables only, so /admin (FireCMS) keeps its own type.
const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const text = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--font-text" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${text.variable}`}>
      <body>
        {children}
        <Pwa />
      </body>
    </html>
  );
}
