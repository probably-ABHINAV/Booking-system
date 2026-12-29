import type { Metadata } from "next";
import { CAFE } from "../../../lib/config.ts";
import { signIn } from "../actions.ts";

export const metadata: Metadata = { title: "Staff sign in | Kaffe 20.21", robots: { index: false } };

const ERRORS: Record<string, string> = {
  details: "That email or password isn’t right. Check both and try again.",
  staff: "This account doesn’t have staff access. Ask the administrator to add it.",
  wait: "Too many tries. Wait a few minutes, then sign in again.",
  offline: "Sign-in isn’t responding. Check the connection and try again.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="slip">
      <header className="masthead">
        <p className="wordmark" translate="no">
          {CAFE.name}
        </p>
      </header>
      <form action={signIn}>
        <h1>Staff sign in</h1>
        <p role="alert" className="error">
          {error ? (ERRORS[error] ?? ERRORS.offline) : null}
        </p>
        <div className="row">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="line" autoComplete="username" spellCheck={false} required />
        </div>
        <div className="row">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="line" autoComplete="current-password" required />
        </div>
        <button className="primary">Sign in</button>
      </form>
    </main>
  );
}
