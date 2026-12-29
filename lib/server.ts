import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { BOOKING } from "./config.ts";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const UUID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

/** Live requests stay off in production until the café confirms its rules. */
export const bookingOpen = () =>
  BOOKING.rulesConfirmed || process.env.NODE_ENV !== "production" || process.env.BOOKING_PREVIEW === "true";

export const fetchWithTimeout: typeof fetch = (url, init) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(8000) });

/** Privileged client used only for guest requests and picks. It can read and insert, never update. */
export const guestDb = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });

export const STAFF_COOKIES = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;

/** Acts as the signed-in staff member, so row level security applies to every query. */
export async function staffDb() {
  const jar = await cookies();
  return createServerClient(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    cookieOptions: STAFF_COOKIES,
    global: { fetch: fetchWithTimeout },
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

type Session = Pick<Awaited<ReturnType<typeof staffDb>>, "auth">;

/**
 * Asks the auth server, so removing someone's role takes effect on their next click.
 * Throws when the auth server can't be reached, which never grants access.
 */
export async function isStaff(db: Session) {
  const { data, error } = await db.auth.getUser();
  if (error?.name === "AuthRetryableFetchError") throw new Error("Staff access can't be checked right now.");
  return data.user?.app_metadata.role === "staff";
}

/** Every private page and action starts here, even though proxy.ts has already checked. */
export async function requireStaff() {
  const db = await staffDb();
  if (!(await isStaff(db))) notFound();
  return db;
}

// ponytail: counts live in this process, so each server instance has its own limit.
// Move to a shared store or the host's firewall if abuse shows up.
const hits = new Map<string, { count: number; until: number }>();

export function rateLimited(headers: Headers, action: string, max: number, windowMs = 600_000) {
  const now = Date.now();
  if (hits.size > 5000) for (const [key, hit] of hits) if (hit.until < now) hits.delete(key);

  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = `${action}:${ip}`;
  const hit = hits.get(key);
  if (!hit || hit.until < now) {
    hits.set(key, { count: 1, until: now + windowMs });
    return false;
  }
  return ++hit.count > max;
}
