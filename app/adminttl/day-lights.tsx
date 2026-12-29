import type { CSSProperties } from "react";
import Link from "next/link";
import { addDays, formatDate, formatGuests, formatTime, slotsFor, type StaffBooking } from "../../lib/booking.ts";
import { BOOKING } from "../../lib/config.ts";

type Bulb = { key: string; tick: string; name: string; guests: number; href?: string };

const MIN_SCALE = 8; // so one table of two doesn't look like a full house

/** String lights as a chart: a bulb for each hour (or each upcoming date), hung higher for more guests. */
export function DayLights({ rows, date, upcoming }: { rows: StaffBooking[]; date: string; upcoming: boolean }) {
  // The same people "Expected guests" counts.
  const expected = rows.filter((row) => row.status !== "cancelled");
  const guestsAt = (match: (row: StaffBooking) => boolean) =>
    expected.reduce((sum, row) => sum + (match(row) ? row.guest_count : 0), 0);
  const unique = (values: string[]) => [...new Set(values)].sort();

  let bulbs: Bulb[];
  if (upcoming) {
    const window = Array.from({ length: BOOKING.daysAhead }, (_, i) => addDays(date, i));
    bulbs = unique([...window, ...expected.map((row) => row.visit_date)]).map((day) => ({
      key: day,
      tick: String(Number(day.slice(8))),
      name: formatDate(day),
      guests: guestsAt((row) => row.visit_date === day),
      href: `/adminttl?when=${day}`,
    }));
  } else {
    // Asked as of that midnight, slotsFor gives the café's whole day, for past dates too.
    const slots = slotsFor(date, new Date(`${date}T00:00:00+05:30`));
    const hours = unique([...slots, ...expected.map((row) => row.visit_time)].map((time) => time.slice(0, 2)));
    bulbs = hours.map((hour) => ({
      key: hour,
      tick: String(Number(hour) % 12 || 12),
      name: formatTime(`${hour}:00`),
      guests: guestsAt((row) => row.visit_time.startsWith(hour)),
    }));
  }
  if (bulbs.length < 2) return null;

  const scale = Math.max(MIN_SCALE, ...bulbs.map((bulb) => bulb.guests));
  const round = (value: number) => Math.round(value * 100) / 100;
  const points = bulbs.map(({ guests }, i) => ({ x: round(((i + 0.5) / bulbs.length) * 100), y: round((guests / scale) * 100) }));
  // Flat at every bulb, so the wire never dips below or rises above the numbers it joins.
  const wire = points
    .map(({ x, y }, i) => {
      if (i === 0) return `M0 ${100 - y}H${x}`;
      const middle = round((points[i - 1].x + x) / 2);
      return `C${middle} ${round(100 - points[i - 1].y)} ${middle} ${round(100 - y)} ${x} ${round(100 - y)}`;
    })
    .join("");

  return (
    <figure className="lights">
      <figcaption>
        {upcoming
          ? "Guests expected each day. Tap a day to open it."
          : `Guests expected each hour, ${bulbs[0].name} to ${bulbs[bulbs.length - 1].name}`}
      </figcaption>
      <div className="lights-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={`${wire}H100`} />
        </svg>
        <ol>
          {bulbs.map(({ key, tick, name, guests, href }, i) => {
            const inside = (
              <>
                <span className="visually-hidden">
                  {name}: {guests ? formatGuests(guests) : "no guests"}
                </span>
                <span className={guests ? "light on" : "light"} style={{ "--y": points[i].y / 100 } as CSSProperties} aria-hidden="true">
                  {guests || ""}
                </span>
                <span className="tick" aria-hidden="true">
                  {tick}
                </span>
              </>
            );
            return (
              <li key={key}>
                {href ? (
                  <Link href={href} prefetch={false}>
                    {inside}
                  </Link>
                ) : (
                  inside
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
