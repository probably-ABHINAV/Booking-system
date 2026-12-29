// Everything the café decides lives here. The guest form and the server both read it.

export type RequestWindow = { open: string; lastRequest: string };

const EVERY_DAY: RequestWindow = { open: "10:00", lastRequest: "21:00" };

export const CAFE = {
  name: "Kaffe 20.21",
  area: "Near Lloyd College · Greater Noida",
  // The café's Google Maps listing, checked 30 Dec 2026.
  mapUrl: "https://www.google.com/maps?cid=6307961818129410394",
};

export const BOOKING = {
  // PREVIEW ASSUMPTIONS. Production refuses requests until the café confirms
  // the rules below and this is set to true.
  rulesConfirmed: false,

  daysAhead: 14, // including today
  intervalMinutes: 30,
  minGuests: 1,
  maxGuests: 20, // largest request accepted, not a seating guarantee

  // Sunday first. lastRequest is the last selectable time. Use null for a weekly day off.
  weekly: [EVERY_DAY, EVERY_DAY, EVERY_DAY, EVERY_DAY, EVERY_DAY, EVERY_DAY, EVERY_DAY] as (RequestWindow | null)[],

  // One-off dates. null means closed or full, a window means special hours:
  //   "2027-01-26": null,
  //   "2027-02-14": { open: "12:00", lastRequest: "20:00" },
  overrides: {} as Record<string, RequestWindow | null>,
};

export type BookingRules = typeof BOOKING;
