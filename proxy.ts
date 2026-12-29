import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { STAFF_COOKIES, fetchWithTimeout, isStaff, rateLimited } from "./lib/server.ts";

const SIGNED_OUT = "kaffe-signed-out";

// Guards /adminttl. There is no sign-in page: the browser asks for a staff email and
// password itself, and they are checked against the staff accounts in Supabase.
export async function proxy(request: NextRequest) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return page(503, "Staff access isn’t set up yet.");

  const changes: { name: string; value: string; options: object }[] = [];
  const db = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: STAFF_COOKIES,
    global: { fetch: fetchWithTimeout },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        for (const cookie of all) {
          request.cookies.set(cookie.name, cookie.value);
          changes.push(cookie);
        }
      },
    },
  });
  const finish = (response: NextResponse) => {
    for (const { name, value, options } of changes) response.cookies.set(name, value, options);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };

  const signingOut = request.nextUrl.pathname === "/adminttl/sign-out";
  try {
    if (signingOut && !request.cookies.has(SIGNED_OUT)) {
      await db.auth.signOut({ scope: "local" });
      // Refusing the remembered password makes the browser forget it.
      const response = finish(ask("You’re signed out."));
      response.cookies.set(SIGNED_OUT, "1", { ...STAFF_COOKIES, path: "/adminttl", maxAge: 600 });
      return response;
    }

    let staff = !signingOut && (await isStaff(db));
    const login = credentials(request.headers.get("authorization"));
    if (!staff && login) {
      if (rateLimited(request.headers, "sign-in", 10)) return page(429, "Too many tries. Wait a few minutes, then refresh.");
      const { error } = await db.auth.signInWithPassword(login);
      if (error?.name === "AuthRetryableFetchError") throw error;
      staff = !error && (await isStaff(db));
    }
    if (!staff) return ask("This page is for café staff.");
  } catch {
    if (signingOut) return page(503, "The booking system can’t be reached. Check the connection, then try again.");
    // Every page repeats the check and fails closed, showing the dashboard's own connection error.
    return finish(NextResponse.next({ request }));
  }

  // Coming back after signing out.
  if (signingOut) {
    const response = finish(NextResponse.redirect(new URL("/adminttl", request.url)));
    response.cookies.set(SIGNED_OUT, "", { ...STAFF_COOKIES, path: "/adminttl", maxAge: 0 });
    return response;
  }
  return finish(NextResponse.next({ request }));
}

function credentials(header: string | null) {
  if (!header?.startsWith("Basic ")) return null;
  const text = Buffer.from(header.slice(6), "base64").toString("utf8");
  const colon = text.indexOf(":");
  return colon < 1 ? null : { email: text.slice(0, colon), password: text.slice(colon + 1) };
}

function page(status: number, message: string) {
  return new NextResponse(
    `<!doctype html><html lang="en-IN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Kaffe 20.21</title><body style="margin:0;padding:20px;background:#E9E3D3;color:#043B29;font:1rem/1.5 system-ui,sans-serif"><h1 style="font:1.5rem Georgia,serif">Kaffe 20.21</h1><p>${message}</p><p><a style="color:inherit" href="/adminttl">Open the dashboard</a></p>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } },
  );
}

function ask(message: string) {
  const response = page(401, message);
  response.headers.set("WWW-Authenticate", 'Basic realm="Kaffe 20.21 staff", charset="UTF-8"');
  return response;
}

export const config = { matcher: "/adminttl/:path*" };
