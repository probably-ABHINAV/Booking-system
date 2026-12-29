import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDate,
  formatGuests,
  formatPhone,
  formatTime,
  formatTimestamp,
  statusLabel,
  type StaffBooking,
} from "../../../../lib/booking.ts";
import { UUID, requireStaff } from "../../../../lib/server.ts";
import { FoodTags, StatusTag } from "../../booking-table.tsx";
import { StatusButtons } from "../../status-buttons.tsx";

type Event = { id: number; status: string; changed_by: string | null; created_at: string };

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const db = await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { data } = await db
    .from("bookings")
    .select(
      "id, reference, name, phone, guest_count, visit_date, visit_time, veg, non_veg, status, created_at, booking_events(id, status, changed_by, created_at)",
    )
    .eq("id", id)
    .order("id", { referencedTable: "booking_events" })
    .maybeSingle<StaffBooking & { booking_events: Event[] }>()
    .throwOnError();
  if (!data) notFound();

  return (
    <>
      <section className="evening">
        <Link href={`/adminttl?when=${data.visit_date}`} className="back">
          All requests for {formatDate(data.visit_date)}
        </Link>
        <h1 dir="auto">{data.name}</h1>
        <p>
          <a href={`tel:${data.phone}`} className="number">
            {formatPhone(data.phone)}
          </a>
        </p>
      </section>
      <section className="counter one-booking">
        <div className="ticket">
          <dl className="detail">
            <div>
              <dt>Status</dt>
              <dd>
                <StatusTag status={data.status} />
              </dd>
            </div>
            <div>
              <dt>Visit</dt>
              <dd>
                {formatDate(data.visit_date)}, {formatTime(data.visit_time)}
              </dd>
            </div>
            <div>
              <dt>Party size</dt>
              <dd>{formatGuests(data.guest_count)}</dd>
            </div>
            <div>
              <dt>Food preference</dt>
              <dd>
                <FoodTags veg={data.veg} nonVeg={data.non_veg} />
              </dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd translate="no">{data.reference}</dd>
            </div>
          </dl>
          <StatusButtons booking={data} />
        </div>
        <div>
          <h2>History</h2>
          <ol className="history">
            {data.booking_events.map((event, index) => (
              <li key={event.id}>
                <strong>{index === 0 ? "Request received" : statusLabel(event.status)}</strong>
                {event.changed_by ? ` by ${event.changed_by}` : ""}, {formatTimestamp(event.created_at)}
              </li>
            ))}
          </ol>
          <Link href={`/adminttl/customers/${data.id}`} className="back">
            All bookings from this number
          </Link>
        </div>
      </section>
    </>
  );
}
