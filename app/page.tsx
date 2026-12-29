import type { Viewport } from "next";
import { indiaNow } from "../lib/booking.ts";
import { CAFE } from "../lib/config.ts";
import { bookingOpen } from "../lib/server.ts";
import { BookingForm } from "./booking-form.tsx";
import { Badge, Wordmark } from "./brand.tsx";
import { StringLights, UpperFloor } from "./cafe-front.tsx";
import { CUISINES, INFO } from "./cafe-info.ts";
import { brandFonts } from "./fonts.ts";
import "./brand.css";
import "./landing.css";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#01231a", viewportFit: "cover" };

export default function Page() {
  const now = Date.now();
  const lateNights = indiaNow(new Date(now)).date <= INFO.lateNights.until ? INFO.lateNights.text : "";

  return (
    <div className={`landing ${brandFonts}`}>
      <main>
        <div className="evening">
          <StringLights />

          <section className="welcome">
            <p className="tagline">
              <span>{INFO.tagline[0]}</span> <span>{INFO.tagline[1]}</span>
            </p>
            <a className="book-link" href="#book">
              Book a table
            </a>
            <p className="welcome-note">
              Open {INFO.hours}.{lateNights ? ` ${lateNights}.` : ""}
            </p>
          </section>

          <div className="building">
            <div className="sign">
              <Wordmark className="sign-name" />
              <p>{INFO.signOff}</p>
            </div>
            <UpperFloor />
            <div className="doorway" id="book">
              <Badge className="door-badge" />
              <BookingForm serverNow={now} open={bookingOpen()} />
            </div>
          </div>
        </div>

        <section className="table-talk">
          <div>
            <h2>Four cuisines, one table</h2>
            <p>Veg and non-veg, so nobody has to win the argument about where to eat.</p>
          </div>
          <ul className="tiles">
            {CUISINES.map(({ name, rows }) => (
              <li key={name}>
                <span className="visually-hidden">{name}</span>
                {rows.map(({ letters, offset }) => (
                  <span key={letters} className="tile-row" data-offset={offset} aria-hidden="true">
                    {[...letters].map((letter, i) => (
                      <span key={i}>{letter}</span>
                    ))}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="find-us">
        <h2>Find us near Lloyd College</h2>
        <dl>
          <div>
            <dt>Address</dt>
            <dd>
              {INFO.address[0]}
              <br />
              {INFO.address[1]}
              <a href={CAFE.mapUrl} target="_blank" rel="noopener">
                Get directions
              </a>
            </dd>
          </div>
          <div>
            <dt>Hours</dt>
            <dd>
              {INFO.hours}
              {lateNights ? (
                <>
                  <br />
                  {lateNights}
                </>
              ) : null}
            </dd>
          </div>
          <div>
            <dt>Talk to us</dt>
            <dd>
              <a href={INFO.phone.href}>{INFO.phone.label}</a>
              <a href={INFO.instagram.href} target="_blank" rel="noopener">
                {INFO.instagram.label}
              </a>
            </dd>
          </div>
        </dl>
        <p className="sign-off">
          <Badge /> {INFO.signOff}
        </p>
      </footer>
    </div>
  );
}
