import { requireStaff } from "../../../lib/server.ts";
import { findCustomers } from "../actions.ts";
import { Directory } from "./directory.tsx";

export default async function Customers() {
  await requireStaff();
  const first = await findCustomers("");
  if (!first) throw new Error("Customers couldn't be loaded.");
  return (
    <>
      <section className="evening">
        <h1>Customers</h1>
        <p>One entry for each mobile number, across all dates. A shared number may cover several guests.</p>
      </section>
      <section className="counter">
        <Directory first={first} />
      </section>
    </>
  );
}
