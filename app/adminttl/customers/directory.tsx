"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { formatDate, formatPhone } from "../../../lib/booking.ts";
import { findCustomers } from "../actions.ts";
import { FoodTags } from "../booking-table.tsx";

export type Customer = {
  latest_id: string;
  name: string;
  phone: string;
  bookings: number;
  latest_visit: string;
  veg: boolean;
  non_veg: boolean;
};

type Result = { rows: Customer[]; more: boolean };

export function Directory({ first }: { first: Result }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<(Result & { search: string }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [searching, start] = useTransition();
  const { rows, more } = found ?? first;

  const run = (search: string) =>
    start(async () => {
      const result = await findCustomers(search).catch(() => null);
      setFailed(!result);
      if (result) setFound({ ...result, search });
    });

  return (
    <>
      <form
        className="filters"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          run(text.trim());
        }}
      >
        <label className="grow">
          Name or mobile number
          <input type="search" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <button className="button strong">Search</button>
        {found?.search ? (
          <button
            type="button"
            className="button"
            onClick={() => {
              setText("");
              run("");
            }}
          >
            Clear search
          </button>
        ) : null}
      </form>
      <p role="status" className="count">
        {searching ? "Searching…" : found?.search ? `${rows.length} found for “${found.search}”` : ""}
      </p>
      {failed ? (
        <div role="alert" className="problem">
          <p>The search didn’t work. Check the connection.</p>
          <button type="button" className="button" onClick={() => run(text.trim())}>
            Retry
          </button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="empty">{found?.search ? "No customers match that search." : "No customers yet."}</p>
      ) : (
        <table role="table" className="stack people">
          <caption>Customers, newest request first</caption>
          <thead role="rowgroup">
            <tr role="row">
              {["Latest name", "Mobile number", "Bookings", "Latest booking date", "Latest food preference"].map((heading) => (
                <th key={heading} role="columnheader" scope="col">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((row) => (
              <tr key={row.phone} role="row">
                <td role="cell" className="visit name">
                  <Link href={`/adminttl/customers/${row.latest_id}`} prefetch={false} dir="auto">
                    {row.name}
                  </Link>
                </td>
                <td role="cell" className="call">
                  <a href={`tel:${row.phone}`} className="number">
                    {formatPhone(row.phone)}
                  </a>
                </td>
                <td role="cell" className="party">
                  {row.bookings} {row.bookings === 1 ? "booking" : "bookings"}
                </td>
                <td role="cell" className="last">{formatDate(row.latest_visit)}</td>
                <td role="cell" className="food">
                  <FoodTags veg={row.veg} nonVeg={row.non_veg} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {more ? <p>Showing the newest {rows.length}. Search to find others.</p> : null}
    </>
  );
}
