"use client";
// Everything that belongs to New Year's Eve. The page stops rendering it when the night is over.
import { useEffect, useRef, useState } from "react";
import { EVENT } from "./cafe-info.ts";
import { calm, createShow } from "./fireworks.ts";

const STARTS = Date.parse(`${EVENT.date}T${EVENT.from}:00+05:30`);

/** Opens with a short salvo, then waits for a tap on the sky. */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const scene = canvas?.parentElement;
    if (!canvas || !scene || calm()) return;
    const show = createShow(canvas);
    const timers = [
      [0.78, 120, 700],
      [0.24, 170, 1250],
      [0.6, 90, 1700],
      [0.88, 260, 2300],
    ].map(([x, y, wait]) => setTimeout(() => show.launch(canvas.clientWidth * x, y), wait));
    const tap = (event: MouseEvent) => {
      if ((event.target as Element).closest("a, button, .ticket, .building")) return;
      const box = canvas.getBoundingClientRect();
      show.launch(event.clientX - box.left, event.clientY - box.top);
    };
    scene.addEventListener("click", tap);
    return () => {
      timers.forEach(clearTimeout);
      scene.removeEventListener("click", tap);
      show.stop();
    };
  }, []);
  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}

function Countdown({ serverNow }: { serverNow: number }) {
  // Start from the server's clock, so a wrong time on the phone doesn't matter.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const offset = serverNow - Date.now();
    const tick = () => setNow(Date.now() + offset);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [serverNow]);

  const left = Math.max(0, Math.floor((STARTS - now) / 1000));
  if (left === 0) return <p className="on-now">On now, until 1{"\u00a0"}AM</p>;
  const parts = [
    { unit: "days", value: Math.floor(left / 86_400) },
    { unit: "hr", value: Math.floor(left / 3600) % 24 },
    { unit: "min", value: Math.floor(left / 60) % 60 },
    { unit: "sec", value: left % 60 },
  ].filter(({ unit, value }) => unit !== "days" || value > 0);
  return (
    <div className="countdown" role="timer" aria-label="Time until the party starts">
      <span className="countdown-label">Starts in</span>
      {parts.map(({ unit, value }) => (
        <span key={unit} className="countdown-part">
          {/* A new key makes the changed number roll in. */}
          <b key={value}>{String(value).padStart(2, "0")}</b>
          {unit === "days" && value === 1 ? "day" : unit}
        </span>
      ))}
    </div>
  );
}

export function Ticket({ serverNow }: { serverNow: number }) {
  const [torn, setTorn] = useState(false);
  useEffect(() => {
    if (!torn) return;
    const timer = setTimeout(() => setTorn(false), 1600);
    return () => clearTimeout(timer);
  }, [torn]);

  return (
    <section className="ticket" data-torn={torn || undefined} aria-labelledby="ticket-title">
      <div className="ticket-main">
        <h2 id="ticket-title">{EVENT.title}</h2>
        <p className="ticket-when">{EVENT.when}</p>
        <Countdown serverNow={serverNow} />
        <dl>
          {EVENT.offers.map(({ name, price, includes }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <strong>{price}</strong> per person
                <span>{includes}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="ticket-stub">
        <p>
          {EVENT.fun} <strong>{EVENT.alcohol}</strong>
        </p>
        <a className="ticket-link" href={EVENT.hash} data-book onClick={() => setTorn(true)}>
          {EVENT.book}
        </a>
      </div>
    </section>
  );
}
