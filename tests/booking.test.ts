import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkSlot,
  formatDate,
  formatGuests,
  formatTime,
  indiaNow,
  isDate,
  matchesSearch,
  normalisePhone,
  openDates,
  parseBooking,
  parsePicks,
  picksFor,
  slotsFor,
  totals,
} from "../lib/booking.ts";
import { EVENT, eventIsOn } from "../app/cafe-info.ts";
import { BOOKING } from "../lib/config.ts";
import { fullRow, makeBag, makeTicket } from "../lib/tambola.ts";

const DAY_RULE = { open: "10:00", lastRequest: "21:00" };
const rules = { ...BOOKING, weekly: Array(7).fill(DAY_RULE), overrides: {} };
const ist = (local: string) => new Date(`${local}:00+05:30`);
const valid = { name: "Asha", phone: "9000000001", guests: 2, date: "2027-01-08", time: "18:30", veg: true, nonVeg: false };

test("India time ignores the device timezone and rolls over at local midnight", () => {
  assert.deepEqual(indiaNow(ist("2026-12-31T23:59")), { date: "2026-12-31", time: "23:59" });
  assert.deepEqual(indiaNow(ist("2027-01-01T00:00")), { date: "2027-01-01", time: "00:00" });
});

test("the request window crosses the year end and is 14 days including today", () => {
  const dates = openDates(ist("2026-12-30T09:00"), rules);
  assert.equal(dates.length, 14);
  assert.equal(dates[0], "2026-12-30");
  assert.equal(dates[2], "2027-01-01");
  assert.equal(dates[13], "2027-01-12");
  assert.deepEqual(slotsFor("2027-01-13", ist("2026-12-30T09:00"), rules), []);
});

test("past times go, the last request is included, and a finished day moves on", () => {
  assert.equal(slotsFor("2026-12-30", ist("2026-12-30T00:00"), rules)[0], "10:00");
  assert.equal(slotsFor("2026-12-30", ist("2026-12-30T18:29"), rules)[0], "18:30");
  assert.equal(slotsFor("2026-12-30", ist("2026-12-30T18:30"), rules)[0], "19:00");
  assert.equal(slotsFor("2026-12-30", ist("2026-12-30T20:59"), rules).at(-1), "21:00");
  assert.equal(openDates(ist("2026-12-30T21:00"), rules)[0], "2026-12-31");
  assert.deepEqual(slotsFor("2026-12-29", ist("2026-12-30T09:00"), rules), []);
});

test("closed weekdays, closed dates and special hours", () => {
  const custom = {
    ...rules,
    weekly: [null, ...Array(6).fill(DAY_RULE)], // closed on Sundays
    overrides: { "2026-12-30": null, "2026-12-31": { open: "12:00", lastRequest: "13:00" } },
  };
  const now = ist("2026-12-30T09:00");
  assert.equal(openDates(now, custom)[0], "2026-12-31");
  assert.deepEqual(slotsFor("2026-12-31", now, custom), ["12:00", "12:30", "13:00"]);
  assert.deepEqual(slotsFor("2027-01-03", now, custom), []);
  assert.ok(checkSlot("2027-01-03", "18:30", now, custom).date);
  assert.ok(checkSlot("2026-12-31", "18:30", now, custom).time);
  assert.deepEqual(checkSlot("2026-12-31", "12:30", now, custom), {});
  assert.deepEqual(openDates(now, { ...rules, weekly: Array(7).fill(null) }), []);
});

test("phone numbers", () => {
  for (const ok of ["9000000001", "+91 90000 00001", "91-9000000001", "09000000001", "0091 9000000001", "\u202a+91 90000 00001\u202c", " 90000\u00a000001 "])
    assert.equal(normalisePhone(ok), "+919000000001", ok);
  assert.equal(normalisePhone("9198765432"), "+919198765432");
  for (const bad of ["", "12345", "5000000001", "90000000012", "+1 9000000001", "phone9000000001"])
    assert.equal(normalisePhone(bad), null, bad);
});

test("every field is checked", () => {
  assert.equal(parseBooking(valid, rules)?.value?.phone, "+919000000001");
  const errors = (change: object) => Object.keys(parseBooking({ ...valid, ...change }, rules)?.errors ?? {});
  assert.deepEqual(errors({ veg: false, nonVeg: false }), ["food"]);
  assert.deepEqual(errors({ veg: "true" }), ["food"]);
  for (const guests of [0, 21, 1.5, "2", null]) assert.deepEqual(errors({ guests }), ["guests"]);
  for (const guests of [1, 20]) assert.deepEqual(errors({ guests }), []);
  for (const name of ["", "   ", "12", "a\nb", "x".repeat(81)]) assert.deepEqual(errors({ name }), ["name"]);
  for (const name of ["Asha", "Zoë O’Neill-Rao", "आशा शर्मा", "ക്രിസ്\u200dറ്റി", "李"]) assert.deepEqual(errors({ name }), []);
  assert.equal(parseBooking({ ...valid, name: "  Asha  " }, rules)?.value?.name, "Asha");
  assert.deepEqual(errors({ date: "2027-02-30" }), ["date"]);
  assert.deepEqual(errors({ time: "24:00" }), ["time"]);
  assert.equal(parseBooking({ ...valid, status: "confirmed" }, rules), null);
});

test("labels", () => {
  assert.equal(formatDate("2027-01-08"), "Fri, 8 Jan");
  assert.equal(formatTime("00:00"), "12:00 AM");
  assert.equal(formatTime("12:30"), "12:30 PM");
  assert.equal(formatGuests(1), "1 guest");
  assert.equal(isDate("2028-02-29"), true);
});

test("totals leave cancelled parties out of expected guests", () => {
  const rows = [
    { status: "pending", guest_count: 2 },
    { status: "confirmed", guest_count: 5 },
    { status: "cancelled", guest_count: 9 },
  ] as const;
  assert.deepEqual(totals([...rows]), { reservations: 3, guests: 7, pending: 1, confirmed: 1 });
});

test("search finds names and any way of writing a number", () => {
  const row = { name: "Zoë Rao", phone: "+919000012345" };
  for (const hit of ["", "zoë", "RAO", "90000 12345", "+91 90000", "090000", "12345"]) assert.ok(matchesSearch(row, hit), hit);
  for (const miss of ["asha", "99999", "rao 12345"]) assert.ok(!matchesSearch(row, miss), miss);
});

test("picks", () => {
  const picks = { vegItem: "Pizza", nonVegItem: "Burger", message: "Hi" };
  assert.deepEqual(parsePicks({ ...picks, vegItem: " Pizza " }), picks);
  for (const bad of [null, "x", { ...picks, extra: "" }, { vegItem: "a" }, { ...picks, message: "x".repeat(201) }])
    assert.equal(parsePicks(bad), null);
  assert.deepEqual(picksFor(picks, true, false), { vegItem: "Pizza", nonVegItem: "", message: "Hi" });
  assert.deepEqual(picksFor(picks, false, true), { vegItem: "", nonVegItem: "Burger", message: "Hi" });
  assert.deepEqual(picksFor(picks, true, true), picks);
});

test("the New Year offer can be booked from its start, and ends at 1 AM", () => {
  const now = ist("2026-12-30T09:00");
  const slots = slotsFor(EVENT.date, now);
  assert.ok(slots.includes(EVENT.from));
  assert.equal(slots.at(-1), "23:30");
  assert.ok(eventIsOn(indiaNow(now)));
  assert.ok(eventIsOn(indiaNow(ist("2027-01-01T00:59"))));
  assert.ok(!eventIsOn(indiaNow(ist("2027-01-01T01:00"))));
});

test("Tambola tickets follow the rules and every round can be finished", () => {
  for (let i = 0; i < 300; i++) {
    const ticket = makeTicket();
    for (const row of ticket) assert.equal(row.filter(Boolean).length, 5);
    for (let c = 0; c < 9; c++) {
      const column = ticket.map((row) => row[c]).filter(Boolean);
      assert.ok(column.length > 0);
      assert.deepEqual(column, [...column].sort((a, b) => a - b));
      for (const n of column) assert.ok(n >= (c === 0 ? 1 : c * 10) && n <= (c === 8 ? 90 : c * 10 + 9));
    }
    const bag = makeBag(ticket, 9);
    assert.equal(new Set(bag).size, 24);
    assert.equal(fullRow(ticket, []), -1);
    assert.ok(fullRow(ticket, bag) >= 0);
  }
});
