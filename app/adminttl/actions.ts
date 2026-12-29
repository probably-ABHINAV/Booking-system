"use server";
import { refresh } from "next/cache";
import { parsePicks, searchDigits, type Picks, type Status } from "../../lib/booking.ts";
import { requireStaff } from "../../lib/server.ts";
import type { Customer } from "./customers/directory.tsx";

export type SaveResult = "saved" | "changed" | "failed";

export async function setStatus(id: string, from: Status, to: Status): Promise<SaveResult> {
  const db = await requireStaff();
  if (to !== "confirmed" && to !== "cancelled") return "failed";

  // Matching on the status shown stops two people overwriting each other.
  const { data, error } = await db
    .from("bookings")
    .update({ status: to })
    .eq("id", String(id))
    .eq("status", String(from))
    .select("id")
    .maybeSingle();
  if (error) return "failed";
  refresh();
  return data ? "saved" : "changed";
}

export async function savePicks(input: Picks): Promise<Picks | null> {
  const db = await requireStaff();
  const picks = parsePicks(input);
  if (!picks) return null;
  const { data } = await db
    .from("website_picks")
    .update({ veg_item: picks.vegItem, non_veg_item: picks.nonVegItem, message: picks.message })
    .eq("id", true)
    .select("id")
    .maybeSingle();
  return data ? picks : null;
}

const CUSTOMER_LIMIT = 100;

/** An action rather than a link, so names and numbers never appear in the address bar. */
export async function findCustomers(search: string): Promise<{ rows: Customer[]; more: boolean } | null> {
  const db = await requireStaff();
  const text = String(search).trim().slice(0, 80);
  const { data, error } = await db.rpc("customer_directory", {
    search: text,
    digits: searchDigits(text),
    max_rows: CUSTOMER_LIMIT + 1,
  });
  if (error) return null;
  const rows = data as Customer[];
  return { rows: rows.slice(0, CUSTOMER_LIMIT), more: rows.length > CUSTOMER_LIMIT };
}
