"use client";
import { useRef, useState } from "react";
import { call, fullRow, makeBag, makeTicket, type Ticket } from "../lib/tambola.ts";
import { EVENT } from "./cafe-info.ts";
import { celebrate } from "./fireworks.ts";

const OTHERS = 9;
// The same first ticket on the server and in the browser. New rounds deal a random one.
const FIRST: Ticket = [
  [4, 0, 23, 0, 41, 0, 62, 0, 85],
  [0, 12, 0, 34, 0, 53, 0, 71, 88],
  [8, 17, 0, 39, 0, 58, 0, 76, 0],
];
const COLOURS = ["#c2442f", "#d3a862", "#2b7a62", "#d9803a", "#8aa85a"];

export function Tambola() {
  const [ticket, setTicket] = useState(FIRST);
  const [bag, setBag] = useState<number[]>([]);
  const [count, setCount] = useState(0);

  const wonAt = useRef(0);

  const drawn = bag.slice(0, count);
  const latest = drawn.at(-1);
  const won = fullRow(ticket, drawn);
  const hit = latest !== undefined && ticket.flat().includes(latest);

  function draw() {
    const balls = count === 0 ? makeBag(ticket, OTHERS) : bag;
    setBag(balls);
    setCount(count + 1);
    if (fullRow(ticket, balls.slice(0, count + 1)) >= 0) {
      wonAt.current = performance.now();
      celebrate();
    }
  }

  function again() {
    // Someone tapping quickly shouldn't skip past their own win.
    if (performance.now() - wonAt.current < 900) return;
    setTicket(makeTicket());
    setBag([]);
    setCount(0);
  }

  return (
    <section className="tambola" aria-labelledby="tambola-title">
      <div className="tambola-words">
        <h2 id="tambola-title">Warm up for Tambola</h2>
        <p>Draw balls until one row of your ticket is full. This round is just for fun. The real one is on the 31st.</p>
      </div>

      <div className="tambola-game">
        <div className="caller">
          <div className="ball-slot">
            {latest === undefined ? (
              <span className="ball ball-waiting" aria-hidden="true">
                ?
              </span>
            ) : (
              <span key={count} className="ball" style={{ "--ball": COLOURS[latest % 5] } as React.CSSProperties} aria-hidden="true">
                <b>{latest}</b>
              </span>
            )}
          </div>
          <p className="caller-line" aria-live="polite">
            {won >= 0 ? (
              <strong>Row complete in {count} balls!</strong>
            ) : latest === undefined ? (
              "Your ticket is ready."
            ) : (
              <>
                <strong>{call(latest)}.</strong> {hit ? `${latest} is on your ticket.` : `No ${latest} on your ticket.`}
              </>
            )}
          </p>
        </div>

        <table className="tambola-ticket">
          <caption className="visually-hidden">Your Tambola ticket</caption>
          <tbody>
            {ticket.map((row, r) => (
              <tr key={r} data-won={won === r || undefined}>
                {row.map((n, c) => (
                  <td key={c} data-marked={(n > 0 && drawn.includes(n)) || undefined}>
                    {n || null}
                    {n > 0 && drawn.includes(n) ? <span className="visually-hidden"> marked</span> : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="tambola-actions">
          {/* One button throughout, so keyboard focus stays put when the round ends. */}
          <button type="button" className={won >= 0 ? "plain-button" : "gold-button"} onClick={won >= 0 ? again : draw}>
            {won >= 0 ? "Play again" : "Draw a ball"}
          </button>
          {won >= 0 ? (
            <a className="gold-button" href={EVENT.hash} data-book>
              {EVENT.book}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
