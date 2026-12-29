import { checkSlot, parseBooking, type Booking } from "../../../lib/booking.ts";
import { bookingOpen, guestDb, rateLimited } from "../../../lib/server.ts";

const COLUMNS = "reference, name, phone, guest_count, visit_date, visit_time, veg, non_veg";
const UUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

type Row = {
  reference: string;
  name: string;
  phone: string;
  guest_count: number;
  visit_date: string;
  visit_time: string;
  veg: boolean;
  non_veg: boolean;
};

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const matches = (row: Row, b: Booking) =>
  row.name === b.name &&
  row.phone === b.phone &&
  row.guest_count === b.guests &&
  row.visit_date === b.date &&
  row.visit_time.slice(0, 5) === b.time &&
  row.veg === b.veg &&
  row.non_veg === b.nonVeg;

// The reply repeats what was stored, without the name or number.
const saved = (status: number, row: Row) =>
  reply(status, {
    reference: row.reference,
    guests: row.guest_count,
    date: row.visit_date,
    time: row.visit_time.slice(0, 5),
    veg: row.veg,
    nonVeg: row.non_veg,
  });

const existing = (row: Row, booking: Booking) =>
  matches(row, booking) ? saved(200, row) : reply(409, { error: "This request was already saved with different details." });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !origin.endsWith(`://${request.headers.get("host")}`)) return reply(403, { error: "Not allowed." });

  // A tap before the page's script has loaded posts the plain form. Send it back to the page.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 303, headers: { Location: "/" } });

  // Generous, because a whole campus can share one address.
  if (await rateLimited("book", 30))
    return reply(429, { error: "Too many tries from this connection. Wait a few minutes, then try again." });

  const text = Number(request.headers.get("content-length")) > 4096 ? "" : await request.text();
  let body: unknown;
  try {
    body = JSON.parse(text.slice(0, 4096));
  } catch {
    body = null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return reply(400, { error: "Invalid request." });

  const { submissionKey, ...fields } = body as Record<string, unknown>;
  const parsed = parseBooking(fields);
  if (!parsed || typeof submissionKey !== "string" || !UUID.test(submissionKey))
    return reply(400, { error: "Invalid request." });
  if (parsed.errors) return reply(422, { errors: parsed.errors });
  const booking = parsed.value;

  try {
    const db = guestDb();
    const byKey = () =>
      db.from("bookings").select(COLUMNS).eq("submission_key", submissionKey).maybeSingle<Row>().throwOnError();

    // Look for an earlier save first, so a retry still gets its reference after the time has passed.
    const earlier = await byKey();
    if (earlier.data) return existing(earlier.data, booking);

    if (!bookingOpen()) return reply(422, { errors: { date: "No booking times available right now." } });
    const errors = checkSlot(booking.date, booking.time, new Date());
    if (Object.keys(errors).length > 0) return reply(422, { errors });

    const recent = await db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("phone", booking.phone)
      .gte("created_at", new Date(Date.now() - 3_600_000).toISOString())
      .throwOnError();
    if ((recent.count ?? 0) >= 5)
      return reply(429, { error: "This number has made several requests already. Try again in an hour." });

    const { data, error } = await db
      .from("bookings")
      .insert({
        name: booking.name,
        phone: booking.phone,
        guest_count: booking.guests,
        visit_date: booking.date,
        visit_time: booking.time,
        veg: booking.veg,
        non_veg: booking.nonVeg,
        submission_key: submissionKey,
      })
      .select(COLUMNS)
      .single<Row>();
    if (data) return saved(201, data);

    // The same key arrived twice at once and the other request won.
    if (error.code === "23505") {
      const winner = await byKey();
      if (winner.data) return existing(winner.data, booking);
    }
    throw error;
  } catch (error) {
    // Database messages can quote guest details, so only the code is logged.
    console.error("Booking not saved:", (error as { code?: string }).code || (error as Error).name || "unknown");
    return reply(503, { error: "We couldn’t confirm your request was saved. Your details are still here, so please try again. You won’t be booked twice." });
  }
}
