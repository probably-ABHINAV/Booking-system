import type { Metadata } from "next";
import { CAFE } from "../../lib/config.ts";
import { Tabs } from "./tabs.tsx";
import "./admin.css";

export const metadata: Metadata = { title: "Owner dashboard | Kaffe 20.21", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bar">
        <div>
          <p className="wordmark" translate="no">
            {CAFE.name}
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
    </>
  );
}
