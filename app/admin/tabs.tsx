"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Reservations", also: "/admin/bookings" },
  { href: "/admin/customers", label: "Customers", also: "/admin/customers/" },
  { href: "/admin/picks", label: "Website picks", also: "/admin/picks/" },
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
