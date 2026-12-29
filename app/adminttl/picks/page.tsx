import { indiaNow, type Picks } from "../../../lib/booking.ts";
import { requireStaff } from "../../../lib/server.ts";
import { PicksForm } from "./picks-form.tsx";

export default async function WebsitePicks() {
  const db = await requireStaff();
  const today = indiaNow(new Date()).date;
  const tables = (veg: boolean, nonVeg: boolean) =>
    db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .gte("visit_date", today)
      .neq("status", "cancelled")
      .eq("veg", veg)
      .eq("non_veg", nonVeg)
      .throwOnError();

  const [picks, vegOnly, nonVegOnly, mixed] = await Promise.all([
    db
      .from("website_picks")
      .select("vegItem:veg_item, nonVegItem:non_veg_item, message")
      .single<Picks>()
      .throwOnError(),
    tables(true, false),
    tables(false, true),
    tables(true, true),
  ]);

  return (
    <>
      <section className="evening">
        <h1>Website picks</h1>
        <p>Guests see these after they send a request, never on the booking form.</p>
      </section>
      <section className="counter">
        <PicksForm saved={picks.data} />
        <h2>What upcoming tables asked for</h2>
        <dl className="demand">
          <div>
            <dt className="tag veg">Veg only</dt>
            <dd>{vegOnly.count}</dd>
          </div>
          <div>
            <dt className="tag non-veg">Non-veg only</dt>
            <dd>{nonVegOnly.count}</dd>
          </div>
          <div>
            <dt>Mixed groups</dt>
            <dd>{mixed.count}</dd>
          </div>
        </dl>
        <p>Counts tables from today onwards, not people. Cancelled requests are left out.</p>
      </section>
    </>
  );
}
