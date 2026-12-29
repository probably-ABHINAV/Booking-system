import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { BOOKING } from "./config.ts";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

/** Live requests stay off in production until the café confirms its rules. */
export const bookingOpen = () =>
  BOOKING.rulesConfirmed || process.env.NODE_ENV !== "production" || process.env.BOOKING_PREVIEW === "true";

/** Privileged client used only to save guest requests. It can read and insert, never update. */
export const guestDb = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(8000) }) },
  });

/** Acts as the signed-in staff member, so row level security applies to every query. */
export async function staffDb() {
  const jar = await cookies();
  return createServerClient(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) jar.set(name, value, options);
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session for them.
        }
      },
    },
  });
}

type StaffDb = Awaited<ReturnType<typeof staffDb>>;

/** Asks the auth server, so removing someone's role takes effect on their next click. */
export async function isStaff(db: StaffDb) {
  const { data } = await db.auth.getUser();
  return data.user?.app_metadata.role === "staff";
}

export async function requireStaff() {
  const db = await staffDb();
  if (!(await isStaff(db))) redirect("/admin/login");
  return db;
}

// ponytail: counts live in this process, so each server instance has its own limit.
// Move to a shared store or the host's firewall if abuse shows up.
const hits = new Map<string, { count: number; until: number }>();

export async function rateLimited(action: string, max: number, windowMs = 600_000) {
  const now = Date.now();
  if (hits.size > 5000) for (const [key, hit] of hits) if (hit.until < now) hits.delete(key);

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = `${action}:${ip}`;
  const hit = hits.get(key);
  if (!hit || hit.until < now) {
    hits.set(key, { count: 1, until: now + windowMs });
    return false;
  }
  return ++hit.count > max;
}
