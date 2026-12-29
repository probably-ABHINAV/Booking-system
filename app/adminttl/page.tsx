import Link from "next/link";
import { Suspense } from "react";
import { addDays, formatDate, indiaNow, isDate, totals, type StaffBooking } from "../../lib/booking.ts";
import { requireStaff } from "../../lib/server.ts";
import { DayLights } from "./day-lights.tsx";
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
      <section className="evening">
        <h1 className="quiet-title">Reservations</h1>
        <nav className="period" aria-label="Choose dates">
          <h2 className="showing">
            <span className="visually-hidden">Showing {day === today && !upcoming ? "today, " : ""}</span>
            {upcoming ? "Upcoming dates" : formatDate(day)}
          </h2>
          <Link href={link(addDays(day, -1))} className="button round previous" prefetch={false}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7l7 7" />
            </svg>
            <span className="visually-hidden">Previous day</span>
          </Link>
          <Link href={link(addDays(day, 1))} className="button round next" prefetch={false}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7l-7 7" />
            </svg>
            <span className="visually-hidden">Next day</span>
          </Link>
          <div className="switch">
            <Link href={link(today)} aria-current={!upcoming && day === today ? "true" : undefined}>
              Today
            </Link>
            <Link href="/adminttl?when=upcoming" aria-current={upcoming ? "true" : undefined}>
              Upcoming
            </Link>
          </div>
          <form action="/adminttl">
            <input key={asked} type="date" name="when" aria-label="Date" defaultValue={upcoming ? "" : day} required />
            <button className="button">Show date</button>
          </form>
          <Refresh />
        </nav>
      </section>
      <Suspense
        key={asked}
        fallback={
          <section className="evening waiting">
            <p role="status">Loading requests…</p>
          </section>
        }
      >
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
      <section className="evening tonight">
        <dl className="totals">
          <div>
            <dt>Reservations</dt>
            <dd>{total.reservations}</dd>
          </div>
          <div>
            <dt>Expected guests</dt>
            <dd>{total.guests}</dd>
          </div>
          <div className={total.pending ? "waiting-on-us" : undefined}>
            <dt>Pending</dt>
            <dd>{total.pending}</dd>
          </div>
          <div>
            <dt>Confirmed</dt>
            <dd>{total.confirmed}</dd>
          </div>
        </dl>
        <DayLights rows={rows} date={from} upcoming={upcoming} />
      </section>
      <section className="counter">
        {rows.length === LIMIT ? (
          <p>Only the first {LIMIT} requests are shown and counted. Choose a single date for exact totals.</p>
        ) : null}
        <Reservations rows={rows} period={period} />
      </section>
    </>
  );
}
