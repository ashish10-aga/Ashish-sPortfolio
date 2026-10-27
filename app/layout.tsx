import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "THE HOUSE — Ashish Agarwal",
  description: "A casino-inspired developer portfolio for software engineering and AI/ML work.",
  openGraph: { title: "THE HOUSE — Ashish Agarwal", description: "Four projects. A mind for systems.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
