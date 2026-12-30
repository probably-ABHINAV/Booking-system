import { BOOKING } from "../lib/config.ts";

/** The guest's own table from above. Seats are pulled up as the party grows. Decorative. */
export function LaidTable({ guests, veg, nonVeg, party }: { guests: number; veg: boolean; nonVeg: boolean; party: boolean }) {
  const top = Math.ceil(guests / 2);
  const dish = (i: number) => (veg && nonVeg ? (i % 2 ? "nonveg" : "veg") : veg ? "veg" : nonVeg ? "nonveg" : undefined);
  const side = (count: number, first: number) => (
    <div className="seats">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="seat">
          <i className="chair" />
          <i className="plate" data-dish={dish(i + first)} />
        </span>
      ))}
    </div>
  );
  return (
    <div
      className="laid-table"
      data-party={party || undefined}
      style={{ "--across": top, "--most": Math.ceil(BOOKING.maxGuests / 2) } as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="board" />
      {side(top, 0)}
      {side(guests - top, 1)}
    </div>
  );
}
