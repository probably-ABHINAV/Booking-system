import type { Metadata, Viewport } from "next";
import { Wordmark } from "../brand.tsx";
import { brandFonts } from "../fonts.ts";
import { Tabs } from "./tabs.tsx";
import "../brand.css";
import "./admin.css";

export const metadata: Metadata = { title: "Owner dashboard | Kaffe 20.21", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#011a12", viewportFit: "cover" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dash ${brandFonts}`}>
      <header className="bar">
        <div>
          <p className="wordmark" translate="no">
            <Wordmark />
          </p>
          <div className="bar-links">
            <a href="/book" target="_blank">
              Booking form
            </a>
            {/* A plain link, so the browser itself handles the sign-out response. */}
            <a href="/adminttl/sign-out">Sign out</a>
          </div>
          <Tabs />
        </div>
      </header>
      <main className="staff">{children}</main>
    </div>
  );
}
