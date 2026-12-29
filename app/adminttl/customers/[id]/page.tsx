import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDate,
  formatGuests,
  formatPhone,
  formatTime,
  type StaffBooking,
} from "../../../../lib/booking.ts";
import { UUID, requireStaff } from "../../../../lib/server.ts";
import { FoodTags, StatusTag } from "../../booking-table.tsx";

/** Addressed by one of the customer's booking IDs, which keeps the number out of the link. */
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const db = await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { data: booking } = await db
    .from("bookings")
    .select("phone")
    .eq("id", id)
    .maybeSingle<{ phone: string }>()
    .throwOnError();
  if (!booking) notFound();

  const { data } = await db
    .from("bookings")
    .select("id, reference, name, phone, guest_count, visit_date, visit_time, veg, non_veg, status, created_at")
    .eq("phone", booking.phone)
    .order("created_at", { ascending: false })
    .returns<StaffBooking[]>()
    .throwOnError();
  const rows = data as StaffBooking[];

  return (
    <>
      <section className="evening">
        <Link href="/adminttl/customers" className="back">
          All customers
        </Link>
        <h1 dir="auto">{rows[0].name}</h1>
        <p>
          <a href={`tel:${booking.phone}`} className="number">
            {formatPhone(booking.phone)}
          </a>
        </p>
      </section>
      <section className="counter">
        <table role="table" className="stack slips past">
          <caption>
            {rows.length} {rows.length === 1 ? "booking" : "bookings"} from this number, newest request first
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              {["Visit", "Name given", "Reference", "Party", "Food", "Status"].map((heading) => (
                <th key={heading} role="columnheader" scope="col">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((row) => (
              <tr key={row.id} role="row">
                <td role="cell" className="visit">
                  <strong>{formatTime(row.visit_time)}</strong> {formatDate(row.visit_date)}
                </td>
                <td role="cell" className="name" dir="auto">
                  {row.name}
                </td>
                <td role="cell" className="call">
                  <Link href={`/adminttl/bookings/${row.id}`} prefetch={false} translate="no">
                    {row.reference}
                  </Link>
                </td>
                <td role="cell" className="party">{formatGuests(row.guest_count)}</td>
                <td role="cell" className="food">
                  <FoodTags veg={row.veg} nonVeg={row.non_veg} />
                </td>
                <td role="cell" className="status">
                  <StatusTag status={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
