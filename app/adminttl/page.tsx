import Link from "next/link";
import { Suspense } from "react";
import { addDays, formatDate, indiaNow, isDate, totals, type StaffBooking } from "../../lib/booking.ts";
import { requireStaff } from "../../lib/server.ts";
import { Refresh } from "./refresh.tsx";
import { Reservations } from "./reservations.tsx";

const LIMIT = 1000;

export default async function Admin({ searchParams }: { searchParams: Promise<{ when?: string }> }) {
  const db = await requireStaff();
  const { when: asked = "" } = await searchParams;

  const today = indiaNow(new Date()).date;
  const upcoming = asked === "upcoming";
  const day = isDate(asked) ? asked : today;
  const period = upcoming ? "all upcoming dates" : day === today ? `today, ${formatDate(day)}` : formatDate(day);
  const link = (date: string) => (date === today ? "/adminttl" : `/adminttl?when=${date}`);

  return (
    <>
      <h1>Reservations</h1>
      <nav className="period" aria-label="Choose dates">
        <Link href={link(addDays(day, -1))} className="button" prefetch={false}>
          Previous day
        </Link>
        <Link href={link(today)} className="button" aria-current={!upcoming && day === today ? "true" : undefined}>
          Today
        </Link>
        <Link href={link(addDays(day, 1))} className="button" prefetch={false}>
          Next day
        </Link>
        <Link href="/adminttl?when=upcoming" className="button" aria-current={upcoming ? "true" : undefined}>
          Upcoming
        </Link>
        <form action="/adminttl">
          <input key={asked} type="date" name="when" aria-label="Date" defaultValue={upcoming ? "" : day} required />
          <button className="button">Show date</button>
        </form>
        <Refresh />
      </nav>
      <h2 className="showing">Showing {period}</h2>
      <Suspense key={asked} fallback={<p role="status">Loading requests…</p>}>
        <List db={db} from={upcoming ? today : day} upcoming={upcoming} period={period} />
      </Suspense>
    </>
  );
}

type ListProps = {
  db: Awaited<ReturnType<typeof requireStaff>>;
  from: string;
  upcoming: boolean;
  period: string;
};

async function List({ db, from, upcoming, period }: ListProps) {
  const query = db
    .from("bookings")
    .select("id, reference, name, phone, guest_count, visit_date, visit_time, veg, non_veg, status, created_at");
  const { data } = await (upcoming ? query.gte("visit_date", from) : query.eq("visit_date", from))
    .order("visit_date")
    .order("visit_time")
    .order("created_at")
    .limit(LIMIT)
    .returns<StaffBooking[]>()
    .throwOnError();
  const rows = data as StaffBooking[];
  const total = totals(rows);

  return (
    <>
      <dl className="totals">
        <div>
          <dt>Reservations</dt>
          <dd>{total.reservations}</dd>
        </div>
        <div>
          <dt>Expected guests</dt>
          <dd>{total.guests}</dd>
        </div>
        <div>
          <dt>Pending</dt>
          <dd>{total.pending}</dd>
        </div>
        <div>
          <dt>Confirmed</dt>
          <dd>{total.confirmed}</dd>
        </div>
      </dl>
      {rows.length === LIMIT ? (
        <p>Only the first {LIMIT} requests are shown and counted. Choose a single date for exact totals.</p>
      ) : null}
      <Reservations rows={rows} period={period} />
    </>
  );
}
