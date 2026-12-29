"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/adminttl", label: "Reservations", also: "/adminttl/bookings" },
  { href: "/adminttl/customers", label: "Customers", also: "/adminttl/customers/" },
  { href: "/adminttl/picks", label: "Website picks", also: "/adminttl/picks/" },
];

export function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Dashboard">
      {TABS.map(({ href, label, also }) => (
        <Link key={href} href={href} aria-current={path === href || path.startsWith(also) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
