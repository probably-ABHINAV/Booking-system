"use client";
import { useRef, useState, useTransition } from "react";
import { PICK_LIMITS, picksFor, type Picks } from "../../../lib/booking.ts";
import { Wordmark } from "../../brand.tsx";
import { OwnersPicks } from "../../owners-picks.tsx";
import { savePicks } from "../actions.ts";

const FIELDS: { key: keyof Picks; label: string }[] = [
  { key: "vegItem", label: "Veg item" },
  { key: "nonVegItem", label: "Non-veg item" },
  { key: "message", label: "Message for everyone (optional)" },
];

const GUESTS = [
  { label: "Veg", veg: true, nonVeg: false },
  { label: "Non-veg", veg: false, nonVeg: true },
  { label: "Both", veg: true, nonVeg: true },
];

export function PicksForm({ saved }: { saved: Picks }) {
  const [picks, setPicks] = useState(saved);
  const [result, setResult] = useState<"" | "saved" | "failed">("");
  const [guest, setGuest] = useState(2);
  const [saving, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const change = (key: keyof Picks, value: string) => {
    setPicks((current) => ({ ...current, [key]: value }));
    setResult("");
  };
  const { veg, nonVeg } = GUESTS[guest];
  const trimmed = { vegItem: picks.vegItem.trim(), nonVegItem: picks.nonVegItem.trim(), message: picks.message.trim() };
  const shown = picksFor(trimmed, veg, nonVeg);

  return (
    <div className="pick-columns">
      <form
        className="ticket"
        ref={form}
        onSubmit={(event) => {
          event.preventDefault();
          if (saving) return;
          start(async () => {
            const done = await savePicks(picks).catch(() => null);
            setResult(done ? "saved" : "failed");
          });
        }}
      >
        {FIELDS.map(({ key, label }) => (
          <div key={key} className="pick">
            <label htmlFor={key}>{label}</label>
            <div>
              <input
                id={key}
                name={key}
                autoComplete="off"
                maxLength={PICK_LIMITS[key]}
                value={picks[key]}
                readOnly={saving}
                onChange={(event) => change(key, event.target.value)}
              />
              <button
                type="button"
                className="button"
                aria-label={`Clear ${label}`}
                onClick={() => {
                  if (saving) return;
                  change(key, "");
                  form.current?.querySelector<HTMLInputElement>(`#${key}`)?.focus();
                }}
              >
                Clear
              </button>
            </div>
          </div>
        ))}
        <button className="button strong wide" aria-disabled={saving}>
          {saving ? "Saving…" : "Save picks"}
        </button>
        <p role="status">{result === "saved" ? "Saved. New receipts will show these picks." : ""}</p>
        <p role="alert" className="error">
          {result === "failed" ? "Not saved. Your changes are still here, so try again." : ""}
        </p>
      </form>

      <section className="preview" aria-labelledby="preview-title">
        <h2 id="preview-title">Receipt preview</h2>
        <fieldset>
          <legend>Guest chose</legend>
          <div className="chips">
            {GUESTS.map(({ label }, index) => (
              <label key={label} className="choice">
                <input type="radio" name="guest" checked={guest === index} onChange={() => setGuest(index)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="receipt">
          <Wordmark />
          {shown.vegItem || shown.nonVegItem || shown.message ? (
            <OwnersPicks picks={trimmed} veg={veg} nonVeg={nonVeg} />
          ) : (
            <p>Nothing extra will show on this receipt.</p>
          )}
        </div>
      </section>
    </div>
  );
}
