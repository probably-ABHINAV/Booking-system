import { picksFor, type Picks } from "../lib/booking.ts";

/** Shown on the guest receipt and in the owner's preview. Renders nothing when nothing applies. */
export function OwnersPicks({ picks, veg, nonVeg }: { picks: Picks; veg: boolean; nonVeg: boolean }) {
  const { vegItem, nonVegItem, message } = picksFor(picks, veg, nonVeg);
  if (!vegItem && !nonVegItem && !message) return null;
  return (
    <section className="picks">
      <h2>Owner’s picks</h2>
      {vegItem ? (
        <p>
          Veg: <strong>{vegItem}</strong>
        </p>
      ) : null}
      {nonVegItem ? (
        <p>
          Non-veg: <strong>{nonVegItem}</strong>
        </p>
      ) : null}
      {message ? <p>{message}</p> : null}
    </section>
  );
}
