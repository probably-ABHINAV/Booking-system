import type { Metadata } from "next";
import Link from "next/link";
import { foodLabels, formatDate, formatGuests, formatTime, indiaNow, isDate } from "../../lib/booking.ts";
import { CAFE } from "../../lib/config.ts";
import { requireStaff } from "../../lib/server.ts";
import { setStatus, signOut } from "./actions.ts";

export const metadata: Metadata = { title: "Table requests | Kaffe 20.21", robots: { index: false } };

const LIMIT = 200;
const STATUSES = ["pending", "confirmed", "cancelled", "all"] as const;
const label = (status: string) => status[0].toUpperCase() + status.slice(1);

type Row = {
  id: string;
  reference: string;
  name: string;
  phone: string;
  guest_count: number;
  visit_date: string;
  visit_time: string;
  veg: boolean;
  non_veg: boolean;
  status: string;
  created_at: string;
};

type Search = { when?: string; status?: string; result?: string; ref?: string };

export default async function Admin({ searchParams }: { searchParams: Promise<Search> }) {
  const db = await requireStaff();
  const search = await searchParams;

  const today = indiaNow(new Date()).date;
  const when = search.when === "today" || isDate(search.when ?? "") ? search.when! : "upcoming";
  const status = STATUSES.find((s) => s === search.status) ?? "pending";
  const link = (next: { when?: string; status?: string }) => `/admin?${new URLSearchParams({ when, status, ...next })}`;

  let query = db
    .from("bookings")
    .select("id, reference, name, phone, guest_count, visit_date, visit_time, veg, non_veg, status, created_at");
  query =
    when === "upcoming" ? query.gte("visit_date", today) : query.eq("visit_date", when === "today" ? today : when);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query
    .order("visit_date")
    .order("visit_time")
    .order("created_at")
    .limit(LIMIT)
    .returns<Row[]>();

  const notice = {
    confirmed: `${search.ref} is confirmed.`,
    cancelled: `${search.ref} is cancelled.`,
    changed: "Someone else already updated that request. This list is up to date.",
    failed: "That change wasn’t saved. Try again.",
  }[search.result ?? ""];

  return (
    <main className="staff">
      <header className="staff-bar">
        <p className="wordmark" translate="no">
          {CAFE.name}
        </p>
        <form action={signOut}>
          <button className="text-button">Sign out</button>
        </form>
      </header>
      <h1>Table requests</h1>

      <nav aria-label="Filter requests">
        <div className="filters">
          {[
            ["Today", "today"],
            ["Upcoming", "upcoming"],
          ].map(([text, value]) => (
            <Link key={value} href={link({ when: value })} aria-current={when === value ? "true" : undefined}>
              {text}
            </Link>
          ))}
          <form action="/admin" className="date-filter">
            <input type="hidden" name="status" value={status} />
            <input key={when} type="date" name="when" aria-label="Visit date" defaultValue={isDate(when) ? when : ""} required />
            <button>Show date</button>
          </form>
        </div>
        <div className="filters">
          {STATUSES.map((value) => (
            <Link key={value} href={link({ status: value })} aria-current={status === value ? "true" : undefined}>
              {label(value)}
            </Link>
          ))}
        </div>
      </nav>

      <p role="status" className="notice">
        {notice}
      </p>

      {error ? (
        <p role="alert" className="error">
          Requests couldn’t be loaded. Refresh to try again.
        </p>
      ) : data.length === 0 ? (
        <p>No {status === "all" ? "" : `${status} `}requests for these dates.</p>
      ) : (
        <ul className="requests">
          {data.map((row) => (
            <li key={row.id}>
              <h2>
                {formatTime(row.visit_time)}, {formatDate(row.visit_date)}
              </h2>
              <p className="party">
                {formatGuests(row.guest_count)}
                {foodLabels(row.veg, row.non_veg).map((food) => (
                  <span key={food} className="tag">
                    {food}
                  </span>
                ))}
              </p>
              <p className="guest">
                <span dir="auto">{row.name}</span>
                <a href={`tel:${row.phone}`}>
                  {row.phone.replace(/^(\+91)(\d{5})/, "$1 $2 ")}
                </a>
              </p>
              <p className="meta">
                <span translate="no">{row.reference}</span>
                <span>{label(row.status)}</span>
                <span>Sent {sentAt(row.created_at)}</span>
              </p>
              <form action={setStatus} className="decide">
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="from" value={row.status} />
                <input type="hidden" name="back" value={new URLSearchParams({ when, status }).toString()} />
                {row.status !== "confirmed" ? (
                  <button name="status" value="confirmed" className="confirm" aria-label={`Confirm ${row.reference}`}>
                    Confirm
                  </button>
                ) : null}
                {row.status !== "cancelled" ? (
                  <button name="status" value="cancelled" aria-label={`Cancel ${row.reference}`}>
                    Cancel
                  </button>
                ) : null}
              </form>
            </li>
          ))}
        </ul>
      )}
      {data?.length === LIMIT ? <p>Showing the first {LIMIT}. Pick a date to see the rest.</p> : null}
    </main>
  );
}

function sentAt(timestamp: string) {
  const { date, time } = indiaNow(new Date(timestamp));
  return `${formatDate(date)}, ${formatTime(time)}`;
}
