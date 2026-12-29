"use server";
import { redirect } from "next/navigation";
import { isStaff, rateLimited, requireStaff, staffDb } from "../../lib/server.ts";

export async function signIn(form: FormData) {
  if (await rateLimited("sign-in", 10)) redirect("/admin/login?error=wait");

  const db = await staffDb();
  const { error } = await db.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  });
  if (error) redirect(`/admin/login?error=${error.status && error.status < 500 ? "details" : "offline"}`);
  if (!(await isStaff(db))) {
    await db.auth.signOut({ scope: "local" });
    redirect("/admin/login?error=staff");
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await staffDb();
  await db.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

export async function setStatus(form: FormData) {
  const db = await requireStaff();
  const id = String(form.get("id"));
  const from = String(form.get("from"));
  const status = String(form.get("status"));
  const back = new URLSearchParams(String(form.get("back") ?? ""));

  if (status !== "confirmed" && status !== "cancelled") throw new Error("Unexpected status");

  // Matching on the status shown stops two people overwriting each other.
  const { data, error } = await db
    .from("bookings")
    .update({ status })
    .eq("id", id)
    .eq("status", from)
    .select("reference")
    .maybeSingle();

  back.set("result", error ? "failed" : data ? status : "changed");
  back.delete("ref");
  if (data) back.set("ref", data.reference);
  redirect(`/admin?${back}`);
}
