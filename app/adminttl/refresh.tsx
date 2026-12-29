"use client";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

/** Refreshes on tap, and every 30 seconds while the page is on screen so new requests appear. */
export function Refresh() {
  const router = useRouter();
  const [refreshing, start] = useTransition();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
    }, 30_000);
    return () => clearInterval(timer);
  }, [router]);
  return (
    <button type="button" className="button refresh" aria-disabled={refreshing} onClick={() => start(() => router.refresh())}>
      {refreshing ? "Refreshing…" : "Refresh"}
    </button>
  );
}
