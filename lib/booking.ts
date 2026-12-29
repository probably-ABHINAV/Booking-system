// Pure booking rules, shared by the guest form and the server.
import { BOOKING, type BookingRules } from "./config.ts";

export type Booking = {
  name: string;
  phone: string;
  guests: number;
  date: string; // YYYY-MM-DD in Asia/Kolkata
  time: string; // HH:MM, 24-hour, in Asia/Kolkata
  veg: boolean;
  nonVeg: boolean;
};

export const FIELDS = ["guests", "date", "time", "food", "name", "phone"] as const;
export type Field = (typeof FIELDS)[number];
export type Errors = Partial<Record<Field, string>>;

const DAY = 86_400_000;
// India has a single fixed offset and no daylight saving.
const IST_OFFSET = 330 * 60_000;

/** Current date and time in India, whatever timezone the device or server uses. */
export function indiaNow(now: Date) {
  const iso = new Date(now.getTime() + IST_OFFSET).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Times a guest can request on a date. Empty when it is past, closed or out of range. */
export function slotsFor(date: string, now: Date, rules: BookingRules = BOOKING): string[] {
  const { date: today, time: current } = indiaNow(now);
  if (!isDate(date) || date < today || date >= addDays(today, rules.daysAhead)) return [];

  const hours =
    date in rules.overrides ? rules.overrides[date] : rules.weekly[new Date(`${date}T00:00:00Z`).getUTCDay()];
  if (!hours) return [];

  const slots: string[] = [];
  for (let m = toMinutes(hours.open); m <= toMinutes(hours.lastRequest); m += rules.intervalMinutes) {
    const slot = toTime(m);
    if (date > today || slot > current) slots.push(slot);
  }
  return slots;
}

export function openDates(now: Date, rules: BookingRules = BOOKING): string[] {
  const { date: today } = indiaNow(now);
  return Array.from({ length: rules.daysAhead }, (_, i) => addDays(today, i)).filter(
    (date) => slotsFor(date, now, rules).length > 0,
  );
}

/** Returns +91 and ten digits, or null if this isn't an Indian mobile number. */
export function normalisePhone(raw: string): string | null {
  // Numbers pasted from contacts often carry spaces, dashes and invisible direction marks.
  const compact = raw.replace(/[\s().\-\u2010-\u2015\p{Cf}]/gu, "");
  const match = /^(?:(?:\+|00)?91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? `+91${match[1]}` : null;
}

const KEYS = ["name", "phone", "guests", "date", "time", "veg", "nonVeg"];

/** Checks and normalises every field, apart from whether the time is still open. */
export function parseBooking(
  input: Record<string, unknown>,
  rules: BookingRules = BOOKING,
): { value: Booking; errors?: undefined } | { value?: undefined; errors: Errors } | null {
  // Anything the form never sends, such as a status, makes the whole request invalid.
  if (Object.keys(input).some((key) => !KEYS.includes(key))) return null;

  const errors: Errors = {};
  const { guests, date, time, veg, nonVeg } = input;
  const name = typeof input.name === "string" ? input.name.normalize("NFC").trim() : "";
  const phone = typeof input.phone === "string" ? normalisePhone(input.phone) : null;

  if (!Number.isInteger(guests) || (guests as number) < rules.minGuests || (guests as number) > rules.maxGuests)
    errors.guests = `Choose between ${rules.minGuests} and ${rules.maxGuests} guests.`;
  if (typeof date !== "string" || !isDate(date)) errors.date = "Choose a date.";
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = "Choose a time.";
  if (typeof veg !== "boolean" || typeof nonVeg !== "boolean" || !(veg || nonVeg))
    errors.food = "Choose Veg, Non-veg or both.";
  if (!/\p{L}/u.test(name) || /\p{Cc}/u.test(name)) errors.name = "Enter your name.";
  else if ([...name].length > 80) errors.name = "Use 80 characters or fewer.";
  if (!phone) errors.phone = "Enter a 10-digit Indian mobile number.";

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name, phone, guests, date, time, veg, nonVeg } as Booking };
}

/** Checks the date and time against the café's request window right now. */
export function checkSlot(date: string, time: string, now: Date, rules: BookingRules = BOOKING): Errors {
  const slots = slotsFor(date, now, rules);
  if (slots.length === 0) return { date: "That date isn’t open for requests. Choose another date." };
  if (!slots.includes(time)) return { time: "That time is no longer available. Choose another time." };
  return {};
}

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** "Fri, 8 Jan". Built from parts so the server and every browser agree. */
export function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return `${weekday.format(d)}, ${d.getUTCDate()} ${month.format(d)}`;
}

/** "6:30 PM" */
export function formatTime(time: string) {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3, 5)} ${hour < 12 ? "AM" : "PM"}`;
}

export const formatGuests = (count: number) => `${count} ${count === 1 ? "guest" : "guests"}`;

export const foodLabels = (veg: boolean, nonVeg: boolean) =>
  [veg ? "Veg" : "", nonVeg ? "Non-veg" : ""].filter(Boolean);

// Owner dashboard

export const STATUSES = ["pending", "confirmed", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export const statusLabel = (status: string) => status[0].toUpperCase() + status.slice(1);

export type StaffBooking = {
  id: string;
  reference: string;
  name: string;
  phone: string;
  guest_count: number;
  visit_date: string;
  visit_time: string;
  veg: boolean;
  non_veg: boolean;
  status: Status;
  created_at: string;
};

/** "+91 90000 00001" */
export const formatPhone = (phone: string) => phone.replace(/^(\+91)(\d{5})/, "$1 $2 ");

/** A server timestamp in Indian time. */
export function formatTimestamp(timestamp: string) {
  const { date, time } = indiaNow(new Date(timestamp));
  return `${formatDate(date)}, ${formatTime(time)}`;
}

/** The digits to look for in a stored number, or "" when the search is a name. */
export const searchDigits = (search: string) =>
  /\p{L}/u.test(search) ? "" : search.replace(/\D/g, "").replace(/^0+/, "");

export function matchesSearch(row: { name: string; phone: string }, search: string) {
  const text = search.trim().toLowerCase();
  const digits = searchDigits(text);
  return !text || row.name.toLowerCase().includes(text) || (digits !== "" && row.phone.includes(digits));
}

export function totals(rows: Pick<StaffBooking, "status" | "guest_count">[]) {
  const count = (status: Status) => rows.filter((row) => row.status === status).length;
  return {
    reservations: rows.length,
    guests: rows.reduce((sum, row) => sum + (row.status === "cancelled" ? 0 : row.guest_count), 0),
    pending: count("pending"),
    confirmed: count("confirmed"),
  };
}

export type Picks = { vegItem: string; nonVegItem: string; message: string };
export const PICK_LIMITS: Record<keyof Picks, number> = { vegItem: 80, nonVegItem: 80, message: 200 };

/** Trims the three texts. Returns null for anything the picks form can't send. */
export function parsePicks(input: unknown): Picks | null {
  if (typeof input !== "object" || input === null) return null;
  const fields = Object.keys(PICK_LIMITS) as (keyof Picks)[];
  if (Object.keys(input).some((key) => !fields.includes(key as keyof Picks))) return null;
  const picks = {} as Picks;
  for (const field of fields) {
    const text = (input as Record<string, unknown>)[field];
    if (typeof text !== "string" || /\p{Cc}/u.test(text)) return null;
    picks[field] = text.trim();
    if ([...picks[field]].length > PICK_LIMITS[field]) return null;
  }
  return picks;
}

/** What one guest should see, given their food preference. */
export const picksFor = (picks: Picks, veg: boolean, nonVeg: boolean): Picks => ({
  vegItem: veg ? picks.vegItem : "",
  nonVegItem: nonVeg ? picks.nonVegItem : "",
  message: picks.message,
});
