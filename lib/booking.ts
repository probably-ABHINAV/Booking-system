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
