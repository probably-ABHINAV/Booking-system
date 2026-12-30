// Guest-facing facts shown around the booking form. Booking rules stay in lib/config.ts.
// Hours, late nights and phone: confirmed by the café on 30 Dec 2026 (README, "Before launch").
// Address: the café's Google Maps listing (README, "Source findings") and its own Instagram map post.
// Tagline and cuisines: the bio of @kaffe20.21, read 30 Dec 2026. Not yet confirmed by the café.

export const INFO = {
  tagline: ["Fine-dine feel,", "student prices."],
  signOff: "we brew you a smile",
  address: ["Plot 48, near Lloyd College", "Knowledge Park II, Greater Noida 201310"],
  hours: "10\u00a0AM to 10\u00a0PM, every day",
  // Shown until the last date has passed, then dropped by itself.
  lateNights: { text: "Open till 1\u00a0AM on the nights of 31\u00a0December and 1\u00a0January", until: "2027-01-01" },
  phone: { label: "+91 85100 39809", href: "tel:+918510039809" },
  instagram: { label: "@kaffe20.21", href: "https://www.instagram.com/kaffe20.21/" },
};

// The New Year's Eve offer, from the café's printed pamphlet (30 Dec 2026). Text only: the times
// guests can request come from lib/config.ts. It leaves the page by itself once the night is over.
export const EVENT = {
  date: "2026-12-31",
  from: "17:00", // the first party time, so the form can show these first
  ends: "2027-01-01 01:00", // in Asia/Kolkata
  hash: "#new-year", // /book#new-year opens the form with the date already chosen
  title: "New Year’s Eve, unlimited food",
  when: "31\u00a0December, 5\u00a0PM to 1\u00a0AM",
  offers: [
    { name: "Veg", price: "₹299", includes: "10\u00a0food\u00a0items, 3\u00a0soft\u00a0drinks" },
    { name: "Non-veg", price: "₹499", includes: "14\u00a0food\u00a0items, 3\u00a0soft\u00a0drinks" },
  ],
  fun: "Live music, Tambola and more games.",
  alcohol: "No alcohol served.",
  book: "Book for 31 December",
};

export const eventIsOn = ({ date, time }: { date: string; time: string }) => `${date} ${time}` < EVENT.ends;

/** Set as letter tiles. Each row is one line of tiles, and offset is how far it is pushed in. */
export const CUISINES = [
  { name: "Italian", rows: [{ letters: "ITALIAN", offset: 0 }] },
  { name: "Chinese", rows: [{ letters: "CHINESE", offset: 1 }] },
  { name: "Mexican", rows: [{ letters: "MEXICAN", offset: 0 }] },
  {
    name: "North Indian",
    rows: [
      { letters: "NORTH", offset: 2 },
      { letters: "INDIAN", offset: 1 },
    ],
  },
];
