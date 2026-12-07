import type { Metadata } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Ashish Agarwal | Software Engineer", template: "%s | Ashish Agarwal" },
  description: "Full-stack web apps and practical machine learning, drawn as a notebook. Plus THE HOUSE, a walkable 3D casino.",
  openGraph: { siteName: "Ashish Agarwal", title: "Ashish Agarwal | Software Engineer", description: "Full-stack web apps and practical machine learning. Eight projects, four of them running live in the browser.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
