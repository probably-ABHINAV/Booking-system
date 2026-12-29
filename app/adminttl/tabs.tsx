"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Icons follow the ringed line icons on the café's Instagram highlights.
const TABS = [
  {
    href: "/adminttl",
    label: "Reservations",
    also: "/adminttl/bookings",
    icon: "M16 11.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9M7.5 9v5M9.5 9v5M8.5 9v14M24 9c-1.8 1.5-1.8 5.5 0 7M24 9v14",
  },
  {
    href: "/adminttl/customers",
    label: "Customers",
    also: "/adminttl/customers/",
    icon: "M13 9.5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M7.5 22c0-6 11-6 11 0M19.5 10a2.7 2.7 0 0 1 0 5.2M21 17.5c2.5.5 3.8 2.2 3.8 4.5",
  },
  {
    href: "/adminttl/picks",
    label: "Website picks",
    also: "/adminttl/picks/",
    icon: "M16 8.5l2.3 4.9l5.2.7l-3.8 3.7l.9 5.3L16 20.6l-4.6 2.5l.9-5.3l-3.8-3.7l5.2-.7z",
  },
];

export function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Dashboard">
      {TABS.map(({ href, label, also, icon }) => (
        <Link key={href} href={href} aria-current={path === href || path.startsWith(also) ? "page" : undefined}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="15" />
            <path d={icon} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
