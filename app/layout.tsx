import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Unbounded } from "next/font/google";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://abhinav-portfolio-drab.vercel.app"),
  title: "Abhinav Singh — Backend & Systems Engineer",
  description:
    "Abhinav Singh builds backend and systems software where correctness under failure matters. TitanServer, TaxSaathi, RailCache, BankingTransactionSystem.",
  openGraph: {
    title: "Abhinav Singh — Backend & Systems Engineer",
    description:
      "Backend, systems, and product engineering work by Abhinav Singh.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Abhinav Singh — Backend & Systems Engineer",
    description:
      "Backend, systems, and product engineering work by Abhinav Singh.",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070a",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
