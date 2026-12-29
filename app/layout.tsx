import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import "./globals.css";

const display = Barlow_Condensed({ weight: "700", subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Book a table | Kaffe 20.21",
  description: "Request a table at Kaffe 20.21, near Lloyd College, Knowledge Park II, Greater Noida.",
};

export const viewport: Viewport = { themeColor: "#E9E3D3", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={display.variable}>
      <body>{children}</body>
    </html>
  );
}
