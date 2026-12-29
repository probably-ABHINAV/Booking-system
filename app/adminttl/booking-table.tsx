import Link from "next/link";
import {
  foodLabels,
  formatDate,
  formatGuests,
  formatPhone,
  formatTime,
  statusLabel,
  type StaffBooking,
  type Status,
} from "../../lib/booking.ts";
import { StatusButtons } from "./status-buttons.tsx";

export const FoodTags = ({ veg, nonVeg }: { veg: boolean; nonVeg: boolean }) => (
  <span className="tags">
    {foodLabels(veg, nonVeg).map((food) => (
      <span key={food} className={food === "Veg" ? "tag veg" : "tag non-veg"}>
        {food}
      </span>
    ))}
  </span>
);

export const StatusTag = ({ status }: { status: Status }) => (
  <span className={`state ${status}`}>{statusLabel(status)}</span>
);

// Explicit roles keep this a table for screen readers when the phone layout stacks it.
export function BookingTable({ rows, caption }: { rows: StaffBooking[]; caption: string }) {
  return (
    <table role="table" className="stack slips">
      <caption>{caption}</caption>
      <thead role="rowgroup">
        <tr role="row">
          {["Visit", "Guest", "Mobile number", "Party", "Food", "Status", "Actions"].map((heading) => (
            <th key={heading} role="columnheader" scope="col">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row, i) => (
          <tr key={row.id} role="row" className={i > 0 && rows[i - 1].visit_date !== row.visit_date ? "new-day" : undefined}>
            <td role="cell" className="visit">
              <strong>{formatTime(row.visit_time)}</strong> {formatDate(row.visit_date)}
            </td>
            <td role="cell" className="name">
              <Link href={`/adminttl/bookings/${row.id}`} prefetch={false} dir="auto">
                {row.name}
              </Link>
            </td>
            <td role="cell" className="call">
              <a href={`tel:${row.phone}`} className="number">
                {formatPhone(row.phone)}
              </a>
            </td>
            <td role="cell" className="party">{formatGuests(row.guest_count)}</td>
            <td role="cell" className="food">
              <FoodTags veg={row.veg} nonVeg={row.non_veg} />
            </td>
            <td role="cell" className="status">
              <StatusTag status={row.status} />
            </td>
            <td role="cell" className="actions">
              <StatusButtons booking={row} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
