import { CAFE } from "../lib/config.ts";
import { bookingOpen } from "../lib/server.ts";
import { BookingForm } from "./booking-form.tsx";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="slip">
      <header className="masthead">
        <p className="wordmark" translate="no">
          {CAFE.name}
        </p>
        <a href={CAFE.mapUrl} target="_blank" rel="noopener">
          {CAFE.area}
        </a>
      </header>
      <BookingForm serverNow={Date.now()} open={bookingOpen()} />
      <footer>we brew you a smile</footer>
    </main>
  );
}
