"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import {
  FIELDS,
  addDays,
  checkSlot,
  foodLabels,
  formatDate,
  formatGuests,
  formatTime,
  indiaNow,
  openDates,
  parseBooking,
  slotsFor,
  type Booking,
  type Errors,
  type Field,
  type Picks,
} from "../lib/booking.ts";
import { BOOKING, CAFE } from "../lib/config.ts";
import { EVENT } from "./cafe-info.ts";
import { celebrate } from "./fireworks.ts";
import { LaidTable } from "./laid-table.tsx";
import { OwnersPicks } from "./owners-picks.tsx";

type Saved = Omit<Booking, "name" | "phone"> & { reference: string };

const UNCERTAIN =
  "We couldn’t check whether that saved. Your details are still here. Tap Request a table again and we’ll make sure you’re only booked once.";

// crypto.randomUUID is missing on plain http, which is how a phone opens a local preview.
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export function BookingForm({ serverNow, open }: { serverNow: number; open: boolean }) {
  // Start from the server's clock, so a wrong date on the phone doesn't matter.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const offset = serverNow - Date.now();
    const timer = setInterval(() => setNow(Date.now() + offset), 15_000);
    return () => clearInterval(timer);
  }, [serverNow]);

  // The New Year ticket links here. It chooses the date, and the guest chooses the rest.
  useEffect(() => {
    const chooseEvent = () => {
      if (location.hash !== EVENT.hash || !openDates(new Date(serverNow)).includes(EVENT.date)) return;
      setPicking(false);
      setChosenDate(EVENT.date);
      setChosenTime("");
      setErrors({});
    };
    // A second tap on the same link doesn't change the hash, so listen for the tap as well.
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest?.(`a[href="${EVENT.hash}"]`)) setTimeout(chooseEvent);
    };
    chooseEvent();
    addEventListener("hashchange", chooseEvent);
    document.addEventListener("click", onClick);
    return () => {
      removeEventListener("hashchange", chooseEvent);
      document.removeEventListener("click", onClick);
    };
  }, [serverNow]);

  const clock = new Date(now);
  const today = indiaNow(clock).date;
  const tomorrow = addDays(today, 1);
  const dates = open ? openDates(clock) : [];

  const [guests, setGuests] = useState(2);
  const [chosenDate, setChosenDate] = useState(dates[0] ?? "");
  const [picking, setPicking] = useState(false);
  const [chosenTime, setChosenTime] = useState("");
  const [allTimes, setAllTimes] = useState(false);
  const [veg, setVeg] = useState(false);
  const [nonVeg, setNonVeg] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);

  const form = useRef<HTMLFormElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const key = useRef("");
  const uncertain = useRef(""); // what was sent when we never heard back

  if (saved) return <Received saved={saved} />;
  if (dates.length === 0)
    return (
      <section className="closed">
        <h1>Book a table</h1>
        <p>No booking times available right now.</p>
      </section>
    );

  // If the chosen day ends while the page is open, move to the next open one.
  const date = picking || dates.includes(chosenDate) ? chosenDate : dates[0];
  const showDateInput = picking || (date !== today && date !== tomorrow);
  const slots = slotsFor(date, clock);
  // A time only counts for the day it was chosen on.
  const time = date === chosenDate && slots.includes(chosenTime) ? chosenTime : "";
  // On New Year's Eve the party times come first. Earlier ones are under More times.
  const party = date === EVENT.date;
  const first = (party ? slots.filter((slot) => slot >= EVENT.from) : slots).slice(0, 6);
  const visible = allTimes || (time && !first.includes(time)) ? slots : first;
  const nextOpen = dates.find((d) => d > date) ?? dates[0];
  const timeError =
    errors.time ?? (chosenTime && !time ? `${formatTime(chosenTime)} is no longer available. Choose another time.` : "");

  const clear = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));

  function changeDate(next: string) {
    setChosenDate(next);
    const lost = chosenTime && !slotsFor(next, clock).includes(chosenTime);
    if (lost) setChosenTime("");
    setErrors((current) => ({
      ...current,
      date: undefined,
      time:
        lost && slotsFor(next, clock).length > 0
          ? `${formatTime(chosenTime)} isn’t available on ${formatDate(next)}. Choose another time.`
          : undefined,
    }));
  }

  function pickDate() {
    flushSync(() => {
      setPicking(true);
      setChosenDate(date);
    });
    dateInput.current?.focus();
    try {
      dateInput.current?.showPicker();
    } catch {
      // Older browsers open the picker when the field itself is tapped.
    }
  }

  function showErrors(next: Errors) {
    setErrors(next);
    const first = FIELDS.find((field) => next[field]);
    if (first)
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;

    const data = new FormData(event.currentTarget);
    const build = (visitDate: string, visitTime: string) => ({
      name: String(data.get("name")),
      phone: String(data.get("phone")),
      guests,
      date: visitDate,
      time: visitTime,
      veg,
      nonVeg,
    });

    // An unchanged retry goes out exactly as before, even if its time has since passed.
    let body = build(chosenDate, chosenTime);
    if (JSON.stringify(body) !== uncertain.current) {
      body = build(date, time);
      const found: Errors = { ...parseBooking(body)?.errors };
      const slot = checkSlot(date, time, clock);
      if (!found.date && slot.date) found.date = slot.date;
      if (found.date) delete found.time;
      if (Object.keys(found).length > 0) {
        setMessage("");
        return showErrors(found);
      }
    }

    busy.current = true;
    key.current ||= newKey();
    setSaving(true);
    setMessage("");
    setErrors({});

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, submissionKey: key.current }),
        signal: AbortSignal.timeout(20_000),
      });
      const result = await response.json();

      if (response.ok && result.reference) {
        setSaved(result);
      } else if (response.status === 422) {
        uncertain.current = "";
        showErrors(result.errors);
      } else if (response.status === 409) {
        // The earlier try did save, and the form has changed since.
        key.current = "";
        uncertain.current = "";
        setMessage(
          "Your earlier request did go through, without these changes. Tap Request a table again to send this as a second request.",
        );
      } else {
        if (response.status >= 500) uncertain.current = JSON.stringify(body);
        setMessage(result.error ?? UNCERTAIN);
      }
    } catch {
      uncertain.current = JSON.stringify(body);
      setMessage(UNCERTAIN);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const summary = [
    formatGuests(guests),
    slots.length > 0 ? formatDate(date) : "",
    time ? formatTime(time) : "",
    foodLabels(veg, nonVeg).join(", "),
  ].filter(Boolean);

  return (
    <>
      <div className="invitation">
        <h1>Book a table</h1>
        <p>Finally getting the group chat together?</p>
      </div>
      <noscript>
        <p>This form needs JavaScript. Please turn it on in your browser to request a table.</p>
      </noscript>

      {/* POST, so an early tap can never put a guest's details in the address bar. */}
      <form ref={form} method="post" action="/api/bookings" onSubmit={submit} noValidate>
        <fieldset className="row guests">
          <legend>Guests</legend>
          <FieldError field="guests" text={errors.guests} />
          <div className="stepper">
            <button
              type="button"
              data-field="guests"
              aria-label="Remove a guest"
              aria-disabled={guests <= BOOKING.minGuests}
              onClick={() => setGuests((n) => Math.max(BOOKING.minGuests, n - 1))}
            >
              −
            </button>
            <output aria-live="polite">{formatGuests(guests)}</output>
            <button
              type="button"
              aria-label="Add a guest"
              aria-disabled={guests >= BOOKING.maxGuests}
              onClick={() => setGuests((n) => Math.min(BOOKING.maxGuests, n + 1))}
            >
              +
            </button>
          </div>
          <LaidTable guests={guests} veg={veg} nonVeg={nonVeg} party={party} />
        </fieldset>

        <fieldset className="row" aria-describedby="date-error">
          <legend>Date</legend>
          <FieldError field="date" text={errors.date} />
          <div className="dates">
            {[
              { label: "Today", value: today },
              { label: "Tomorrow", value: tomorrow },
            ].map(({ label, value }) => (
              <button
                key={label}
                type="button"
                className="choice"
                data-field={!showDateInput && date === value ? "date" : undefined}
                aria-pressed={!showDateInput && date === value}
                disabled={!dates.includes(value)}
                onClick={() => {
                  setPicking(false);
                  changeDate(value);
                }}
              >
                {label}
              </button>
            ))}
            <button type="button" className="choice" aria-pressed={showDateInput} onClick={pickDate}>
              Pick a date
            </button>
          </div>
          {showDateInput ? (
            <input
              ref={dateInput}
              type="date"
              className="line"
              data-field="date"
              aria-label="Visit date"
              min={dates[0]}
              max={dates[dates.length - 1]}
              value={date}
              onChange={(event) => {
                setPicking(true);
                changeDate(event.target.value);
              }}
            />
          ) : null}
          <p className="resolved" aria-live="polite">
            {slots.length > 0 ? formatDate(date) : "No times on that date."}
          </p>
          {slots.length === 0 ? (
            <button type="button" className="text-button" onClick={() => changeDate(nextOpen)}>
              Use {formatDate(nextOpen)} instead
            </button>
          ) : null}
        </fieldset>

        {slots.length > 0 ? (
          <fieldset className="row" aria-describedby="time-error">
            <legend>Preferred time</legend>
            <FieldError field="time" text={timeError} />
            <div className="times">
              {visible.map((slot, index) => (
                <label key={slot} className="choice">
                  <input
                    type="radio"
                    name="time"
                    value={slot}
                    data-field={index === 0 ? "time" : undefined}
                    checked={time === slot}
                    onChange={() => {
                      setChosenDate(date);
                      setChosenTime(slot);
                      clear("time");
                    }}
                  />
                  {formatTime(slot)}
                </label>
              ))}
            </div>
            {slots.length > visible.length ? (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  // Carry keyboard focus on to the first time that was hidden.
                  const hidden = slots.find((slot) => !visible.includes(slot));
                  flushSync(() => setAllTimes(true));
                  form.current?.querySelector<HTMLElement>(`input[name="time"][value="${hidden}"]`)?.focus();
                }}
              >
                More times
              </button>
            ) : null}
            {party ? <p className="party-note">The New Year offer starts at {formatTime(EVENT.from)}.</p> : null}
          </fieldset>
        ) : null}

        <fieldset className="row" aria-describedby="food-error food-help">
          <legend>Food preference</legend>
          <FieldError field="food" text={errors.food} />
          <div className="foods">
            <label className="choice">
              <input
                type="checkbox"
                name="veg"
                data-field="food"
                aria-invalid={Boolean(errors.food)}
                checked={veg}
                onChange={(event) => {
                  setVeg(event.target.checked);
                  clear("food");
                }}
              />
              Veg
            </label>
            <label className="choice">
              <input
                type="checkbox"
                name="nonVeg"
                aria-invalid={Boolean(errors.food)}
                checked={nonVeg}
                onChange={(event) => {
                  setNonVeg(event.target.checked);
                  clear("food");
                }}
              />
              Non-veg
            </label>
          </div>
          <p id="food-help">
            Select both for a mixed group.
            {party
              ? ` New Year offer: ${EVENT.offers.map(({ name, price }) => `${name} ${price}`).join(", ")} per person.`
              : ""}
          </p>
        </fieldset>

        <div className="row">
          <label htmlFor="name">Your name</label>
          <FieldError field="name" text={errors.name} />
          <input
            id="name"
            name="name"
            className="line"
            data-field="name"
            autoComplete="name"
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby="name-error"
            onInput={() => errors.name && clear("name")}
          />
        </div>

        <div className="row">
          <label htmlFor="phone">Mobile number</label>
          <FieldError field="phone" text={errors.phone} />
          <div className="phone line">
            <span aria-hidden="true">+91</span>
            <input
              id="phone"
              name="phone"
              type="tel"
              data-field="phone"
              autoComplete="tel"
              aria-required="true"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby="phone-error"
              onInput={() => errors.phone && clear("phone")}
            />
          </div>
        </div>

        <div className="stub">
          <p className="summary">{summary.join(" · ")}</p>
          <p>We’ll use your details to manage this booking and call you to confirm.</p>
          <p role="alert" className="error">
            {message}
          </p>
          <button type="submit" className="primary" aria-disabled={saving}>
            {saving ? "Saving…" : "Request a table"}
          </button>
        </div>
      </form>
    </>
  );
}

function FieldError({ field, text }: { field: Field; text?: string }) {
  return (
    <p id={`${field}-error`} className="error" aria-live="polite">
      {text}
    </p>
  );
}

function Received({ saved }: { saved: Saved }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [picks, setPicks] = useState<Picks | null>(null);
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
    celebrate();
    // The booking is already saved. If picks can't load, the receipt simply leaves them out.
    fetch("/api/picks", { signal: AbortSignal.timeout(8000) })
      .then((response) => (response.ok ? response.json() : null))
      .then(setPicks)
      .catch(() => {});
  }, []);

  return (
    <section className="received">
      <h1 ref={heading} tabIndex={-1}>
        Request received
      </h1>
      <p>{CAFE.name} will call you to confirm your table.</p>
      <dl>
        <div>
          <dt>Booking reference</dt>
          <dd translate="no">{saved.reference}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{formatDate(saved.date)}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{formatTime(saved.time)}</dd>
        </div>
        <div>
          <dt>Party size</dt>
          <dd>{formatGuests(saved.guests)}</dd>
        </div>
        <div>
          <dt>Food preference</dt>
          <dd>{foodLabels(saved.veg, saved.nonVeg).join(", ")}</dd>
        </div>
      </dl>
      <a className="directions" href={CAFE.mapUrl} target="_blank" rel="noopener">
        Get directions
      </a>
      {picks ? <OwnersPicks picks={picks} veg={saved.veg} nonVeg={saved.nonVeg} /> : null}
    </section>
  );
}
