"use client";
import { useState } from "react";
import { STATUSES, matchesSearch, statusLabel, type StaffBooking } from "../../lib/booking.ts";
import { BookingTable } from "./booking-table.tsx";

/** Filters stay in the page, so a guest's name or number never reaches the address bar. */
export function Reservations({ rows, period }: { rows: StaffBooking[]; period: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [food, setFood] = useState("");

  const filtering = search.trim() !== "" || status !== "" || food !== "";
  const shown = rows.filter(
    (row) =>
      matchesSearch(row, search) &&
      (!status || row.status === status) &&
      (!food || (food === "veg" ? row.veg : row.non_veg)),
  );

  if (rows.length === 0) return <p className="empty">No requests for {period} yet.</p>;

  return (
    <>
      <div className="filters" role="search" aria-label="Filter reservations">
        <label className="grow">
          Name or mobile number
          <input type="search" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <fieldset>
          <legend>Status</legend>
          <div className="chips">
            {["", ...STATUSES].map((value) => (
              <label key={value} className="choice">
                <input type="radio" name="status" checked={status === value} onChange={() => setStatus(value)} />
                {value ? statusLabel(value) : "All"}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="food-filter">
          Food
          <select value={food} onChange={(event) => setFood(event.target.value)}>
            <option value="">All</option>
            <option value="veg">Veg</option>
            <option value="nonVeg">Non-veg</option>
          </select>
        </label>
        {filtering ? (
          <button
            type="button"
            className="button"
            onClick={() => {
              setSearch("");
              setStatus("");
              setFood("");
            }}
          >
            Clear filters
          </button>
        ) : null}
      </div>
      <p role="status" className="count">
        {filtering ? `Showing ${shown.length} of ${rows.length}` : ""}
      </p>
      {shown.length === 0 ? (
        <p className="empty">No requests match these filters.</p>
      ) : (
        <BookingTable rows={shown} caption={`Requests for ${period}`} />
      )}
    </>
  );
}
