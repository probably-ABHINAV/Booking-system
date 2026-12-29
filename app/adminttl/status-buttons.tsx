"use client";
import { useState, useTransition } from "react";
import type { StaffBooking } from "../../lib/booking.ts";
import { setStatus } from "./actions.ts";

type Target = "confirmed" | "cancelled";

export function StatusButtons({ booking }: { booking: Pick<StaffBooking, "id" | "status" | "reference"> }) {
  const [saving, start] = useTransition();
  const [failed, setFailed] = useState<Target | null>(null);
  const [notice, setNotice] = useState("");

  const save = (to: Target) => {
    if (saving) return;
    start(async () => {
      setFailed(null);
      setNotice("");
      const result = await setStatus(booking.id, booking.status, to).catch(() => "failed" as const);
      if (result === "failed") setFailed(to);
      if (result === "changed") setNotice("Someone else already updated this. It’s now up to date.");
    });
  };

  return (
    <div className="decide">
      {booking.status !== "confirmed" ? (
        <button
          type="button"
          className="button strong"
          aria-label={`Confirm ${booking.reference}`}
          aria-disabled={saving}
          onClick={() => save("confirmed")}
        >
          Confirm
        </button>
      ) : null}
      {booking.status !== "cancelled" ? (
        <button
          type="button"
          className="button quiet"
          aria-label={`Cancel ${booking.reference}`}
          aria-disabled={saving}
          onClick={() => save("cancelled")}
        >
          Cancel
        </button>
      ) : null}
      <p role="status">{saving ? "Saving…" : notice}</p>
      {failed ? (
        <div role="alert" className="problem">
          <p>Not saved. The status hasn’t changed.</p>
          <button type="button" className="button" onClick={() => save(failed)}>
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
