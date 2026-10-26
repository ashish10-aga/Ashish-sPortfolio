import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CODE / COSMOS — Ashish",
  description: "A spatial portfolio for software engineering and AI/ML work.",
  openGraph: { title: "CODE / COSMOS", description: "I build worlds with code.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
