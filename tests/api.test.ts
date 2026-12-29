// Runs against a local app and a local Supabase only. Uses fictional guests.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { addDays, indiaNow } from "../lib/booking.ts";

const APP = process.env.APP_URL ?? "http://localhost:3000";
const { SUPABASE_URL = "", SUPABASE_PUBLISHABLE_KEY = "", SUPABASE_SECRET_KEY = "" } = process.env;
for (const url of [APP, SUPABASE_URL])
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("These tests only run locally.");

const options = { auth: { persistSession: false } };
const service = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, options);
const newClient = () => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, options);

const tomorrow = addDays(indiaNow(new Date()).date, 1);
let phones = Math.floor(Math.random() * 1e8);
const guest = (change = {}) => ({
  name: "Test Guest",
  phone: `90${String(phones++).padStart(8, "0")}`,
  guests: 2,
  date: tomorrow,
  time: "18:30",
  veg: true,
  nonVeg: false,
  submissionKey: randomUUID(),
  ...change,
});

// Each call gets its own address, so only the rate limit test meets the limit.
const send = (body: unknown, headers = {}, ip: string = randomUUID()) =>
  fetch(`${APP}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip, ...headers },
    body: JSON.stringify(body),
  });
const rows = async (submissionKey: string) =>
  (await service.from("bookings").select("*").eq("submission_key", submissionKey).throwOnError()).data!;

test("each food choice is stored as sent, and starts pending", async () => {
  for (const [veg, nonVeg] of [[true, false], [false, true], [true, true]]) {
    const body = guest({ veg, nonVeg });
    const response = await send(body);
    assert.equal(response.status, 201);
    const reply = await response.json();
    assert.match(reply.reference, /^KF-[0-9A-F]{10}$/);
    assert.equal(JSON.stringify(reply).includes(body.phone), false);
    const [row] = await rows(body.submissionKey);
    assert.deepEqual([row.veg, row.non_veg, row.status, row.phone], [veg, nonVeg, "pending", `+91${body.phone}`]);
  }
});

test("bad requests are refused and nothing is stored", async () => {
  const cases: [object, number][] = [
    [{ veg: false, nonVeg: false }, 422],
    [{ phone: "12345" }, 422],
    [{ guests: 0 }, 422],
    [{ guests: 21 }, 422],
    [{ date: addDays(tomorrow, -2) }, 422],
    [{ date: addDays(tomorrow, 30) }, 422],
    [{ time: "03:00" }, 422],
    [{ time: "18:31" }, 422],
    [{ status: "confirmed" }, 400],
    [{ submissionKey: "nope" }, 400],
  ];
  for (const [change, status] of cases) {
    const body = guest(change);
    assert.equal((await send(body)).status, status, JSON.stringify(change));
    if (status === 422) assert.equal((await rows(body.submissionKey)).length, 0);
  }
  assert.equal((await send([1])).status, 400);
  assert.equal((await send(guest({ name: "x".repeat(9000) }))).status, 400);
  assert.equal((await send(guest(), { Origin: "https://example.com" })).status, 403);
});

test("group sizes of 1 and 20 are accepted", async () => {
  for (const guests of [1, 20]) assert.equal((await send(guest({ guests }))).status, 201);
});

test("simultaneous taps and later retries keep one row and one reference", async () => {
  const body = guest();
  const replies = await Promise.all(Array.from({ length: 8 }, () => send(body)));
  assert.ok(replies.every((r) => r.ok));
  const references = new Set(await Promise.all(replies.map(async (r) => (await r.json()).reference)));
  const retry = await send(body);
  assert.equal(retry.status, 200);
  references.add((await retry.json()).reference);
  assert.equal(references.size, 1);
  assert.equal((await rows(body.submissionKey)).length, 1);

  assert.equal((await send({ ...body, guests: 5 })).status, 409);
  assert.equal((await rows(body.submissionKey))[0].guest_count, 2);
});

test("one number can hold two bookings, but not flood the list", async () => {
  const { phone } = guest();
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await send(guest({ phone }))).status);
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
});

test("one address is limited", async () => {
  const statuses = await Promise.all(Array.from({ length: 31 }, () => send({}, {}, "one-address").then((r) => r.status)));
  assert.equal(statuses.filter((s) => s === 429).length, 1);
});

test("a form posted before the script loads keeps details out of the address", async () => {
  const response = await fetch(`${APP}/api/bookings`, {
    method: "POST",
    redirect: "manual",
    body: new URLSearchParams({ name: "Test Guest" }),
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/book");
});

let id = "";
const password = randomUUID();
const emails = { staff: `staff-${randomUUID()}@example.com`, visitor: `visitor-${randomUUID()}@example.com` };

before(async () => {
  for (const [role, email] of Object.entries(emails)) {
    const { error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: role === "staff" ? { role: "staff" } : {},
      user_metadata: { role: "staff" }, // self-editable, so it must grant nothing
    });
    assert.equal(error, null);
  }
  const body = guest();
  assert.equal((await send(body)).status, 201);
  id = (await rows(body.submissionKey))[0].id;
});

const read = (db: ReturnType<typeof newClient>) => db.from("bookings").select("id, phone").eq("id", id);
const confirm = (db: ReturnType<typeof newClient>) =>
  db.from("bookings").update({ status: "confirmed" }).eq("id", id).select("id");

test("anonymous visitors have no access, and can't sign up", async () => {
  const db = newClient();
  assert.equal((await read(db)).error?.code, "42501");
  assert.equal((await confirm(db)).error?.code, "42501");
  assert.ok((await db.from("bookings").insert({ name: "x" })).error);
  assert.ok((await db.auth.signUp({ email: `new-${randomUUID()}@example.com`, password })).error);
});

test("signed-in people without the staff role see and change nothing", async () => {
  const db = newClient();
  assert.equal((await db.auth.signInWithPassword({ email: emails.visitor, password })).error, null);
  await db.auth.updateUser({ data: { role: "staff" } });
  await db.auth.refreshSession();
  assert.deepEqual((await read(db)).data, []);
  assert.deepEqual((await confirm(db)).data, []);
});

test("staff can only confirm or cancel, and the change persists", async () => {
  const db = newClient();
  await db.auth.signInWithPassword({ email: emails.staff, password });
  assert.equal((await read(db)).data?.length, 1);
  assert.equal((await confirm(db)).data?.length, 1);
  assert.ok((await db.from("bookings").update({ status: "pending" }).eq("id", id)).error);
  assert.ok((await db.from("bookings").update({ phone: "+919000000000" }).eq("id", id)).error);
  assert.ok((await db.from("bookings").delete().eq("id", id)).error);
  await db.auth.signOut();

  const again = newClient();
  await again.auth.signInWithPassword({ email: emails.staff, password });
  const { data } = await again.from("bookings").select("status, created_at, updated_at").eq("id", id).single();
  assert.equal(data?.status, "confirmed");
  assert.ok(data!.updated_at > data!.created_at);
});

const PRIVATE = ["/adminttl", "/adminttl?when=upcoming", "/adminttl/customers", "/adminttl/picks", "/adminttl/anything"];
const open = (path: string, email?: string, headers = {}) =>
  fetch(`${APP}${path}`, {
    redirect: "manual",
    headers: {
      "X-Forwarded-For": randomUUID(),
      ...(email ? { Authorization: `Basic ${Buffer.from(`${email}:${password}`).toString("base64")}` } : {}),
      ...headers,
    },
  });

test("private pages refuse strangers and people without the staff role", async () => {
  for (const path of [...PRIVATE, `/adminttl/bookings/${id}`, `/adminttl/customers/${id}`])
    for (const email of [undefined, emails.visitor, "nobody@example.com"]) {
      const response = await open(path, email);
      assert.equal(response.status, 401, `${path} ${email}`);
      assert.match(response.headers.get("www-authenticate") ?? "", /^Basic/);
      assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
      assert.equal((await response.text()).includes("Test Guest"), false);
    }
  const action = await fetch(`${APP}/adminttl`, { method: "POST", headers: { "Next-Action": "0".repeat(42) }, body: "[]" });
  assert.equal(action.status, 401);
});

test("staff open every private page, and nothing private is cached", async () => {
  for (const path of ["/adminttl", "/adminttl/customers", "/adminttl/picks", `/adminttl/bookings/${id}`, `/adminttl/customers/${id}`]) {
    const response = await open(path, emails.staff);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("cache-control") ?? "", /private/);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.ok((response.headers.get("set-cookie") ?? "").includes("HttpOnly"));
  }
});

test("password guesses are limited", async () => {
  const statuses = [];
  for (let i = 0; i < 11; i++) statuses.push((await open("/adminttl", "nobody@example.com", { "X-Forwarded-For": "guesser" })).status);
  assert.deepEqual([statuses[9], statuses[10]], [401, 429]);
});

test("guest pages open signed out, with no way into the dashboard", async () => {
  for (const path of ["/", "/book"]) {
    const response = await fetch(`${APP}${path}`, { redirect: "manual" });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("www-authenticate"), null);
    const html = await response.text();
    assert.match(html, /Request a table/);
    assert.doesNotMatch(html, /admin|sign in|log in|reservations/i);
  }
});

test("status changes are kept as history that nobody can edit", async () => {
  const db = newClient();
  await db.auth.signInWithPassword({ email: emails.staff, password });
  const { data } = await db.from("booking_events").select("status, changed_by").eq("booking_id", id).order("id");
  assert.deepEqual(data, [
    { status: "pending", changed_by: null },
    { status: "confirmed", changed_by: emails.staff },
  ]);
  assert.ok((await db.from("booking_events").insert({ booking_id: id, status: "pending" })).error);
  assert.ok((await db.from("booking_events").delete().eq("booking_id", id)).error);
  assert.ok((await newClient().from("booking_events").select("*")).error);
});

test("two requests from one number make one directory entry with two bookings", async () => {
  const { phone } = guest();
  const first = guest({ phone, name: "Asha First" });
  const second = guest({ phone, name: "Ravi Second", veg: false, nonVeg: true });
  for (const body of [first, second]) assert.equal((await send(body)).status, 201);

  const find = (db: ReturnType<typeof newClient>, search: string, digits = "") =>
    db.rpc("customer_directory", { search, digits, max_rows: 100 });
  const staff = newClient();
  await staff.auth.signInWithPassword({ email: emails.staff, password });
  // The older name still finds the entry, which shows the newest details.
  for (const [search, digits] of [["asha first", ""], [phone, phone]]) {
    const { data } = await find(staff, search, digits);
    const entry = data.find((row: { phone: string }) => row.phone === `+91${phone}`);
    assert.deepEqual([entry.name, entry.bookings, entry.veg, entry.non_veg], ["Ravi Second", 2, false, true]);
  }
  assert.deepEqual((await find(staff, "100%_no-match")).data, []);

  const visitor = newClient();
  await visitor.auth.signInWithPassword({ email: emails.visitor, password });
  assert.deepEqual((await find(visitor, "")).data, []);
  assert.ok((await find(newClient(), "")).error);
});

test("only staff can edit picks, and guests get only the three texts", async () => {
  const picks = { veg_item: "Test pizza", non_veg_item: "", message: "Hello" };
  const change = (db: ReturnType<typeof newClient>, values = picks) =>
    db.from("website_picks").update(values).eq("id", true).select("id");

  assert.ok((await change(newClient())).error);
  const visitor = newClient();
  await visitor.auth.signInWithPassword({ email: emails.visitor, password });
  assert.deepEqual((await change(visitor)).data, []);

  const staff = newClient();
  await staff.auth.signInWithPassword({ email: emails.staff, password });
  assert.equal((await change(staff)).data?.length, 1);
  assert.ok((await change(staff, { ...picks, veg_item: "x".repeat(81) })).error);
  assert.deepEqual(await (await fetch(`${APP}/api/picks`)).json(), { vegItem: "Test pizza", nonVegItem: "", message: "Hello" });
  assert.equal((await fetch(`${APP}/api/picks`, { method: "POST", body: "{}" })).status, 405);
  await change(staff, { veg_item: "", non_veg_item: "", message: "" });
});
