# Kaffe 20.21 table requests

A one-page form where guests request a table, and a private list at `/admin` where staff confirm or cancel. Every request is stored in the café's own database. Staff call the guest to confirm. No messages are sent automatically.

Built with Next.js, TypeScript, plain CSS and Supabase (Postgres and Auth).

**Live requests are off.** Production shows "No booking times available right now." and refuses submissions until the café settles the [launch decisions](#before-launch).

## Run it locally

You need Node 22.18 or later, and Docker for the local database.

```sh
npm install
npx supabase start          # starts Postgres and Auth, and applies the migration
cp .env.example .env.local  # paste in the URL and keys that the last command printed
npm run dev                 # http://localhost:3000
```

### Add a staff member

There is no public sign-up. For each person:

1. In Supabase Studio, open Authentication, then Users, and add them with a password.
2. In the SQL editor, give that account the staff role:

   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "staff"}'
   where email = 'person@example.com';
   ```

They can then sign in at `/admin`. To remove access, run the same query with `raw_app_meta_data - 'role'`.

### Checks

```sh
npm run typecheck
npm test           # date, time, phone and field rules
npm run build
npm run test:api   # needs the app and local Supabase running, and refuses any other host
```

`test:api` adds fictional bookings and accounts. `npx supabase db reset` clears them.

## Change booking rules

Everything is in `lib/config.ts`, used by both the form and the server: weekly hours, last request time, interval, days ahead, group size, closed or full dates, and special hours. Redeploy after a change.

## Before launch

The café needs to decide or confirm:

| Decision | Preview setting | Why it's open |
| --- | --- | --- |
| Opening hours | 10 AM to 10 PM | Google says 10 AM–10 PM. The website says 10 AM–11:30 PM. Zomato and Magicpin say 12:15–10 PM. |
| Last seating | Last request at 9 PM | No source states one. |
| Phone number | None shown on the page | Google, the website, Zomato and Magicpin use +91 70116 48461. The Instagram bio's "Book a table on WhatsApp" link uses +91 85100 39809. |
| Largest group | 20 | Taken from the current website's form. It isn't a seating figure. |
| Interval, days ahead | 30 minutes, 14 days | Assumptions. |
| Logo and photo | Typeset name, no photo | No approved files were supplied. |
| How long to keep guest details | Kept until deleted | Needs a café policy. |

Then:

1. Create a hosted Supabase project, turn off sign-ups in its Auth settings, and apply the migration with `npx supabase db push`.
2. Set the three `SUPABASE_` variables from `.env.example` on the host. Leave `BOOKING_PREVIEW` unset.
3. Put the agreed rules in `lib/config.ts` and set `rulesConfirmed: true`.
4. Point the Instagram bio link and the current website's Reserve button at this page. Both lead to WhatsApp today, and the website's code isn't in this repository.

Rate limits are 30 tries per address every 10 minutes and 5 saved requests per phone number an hour. The address limit is held in memory by each server instance and trusts the host's `X-Forwarded-For` header, so run this behind a host that sets it, such as Vercel.

## Source findings

Checked 30 December 2026, public pages only. Nothing was submitted or sent.

| Source | Access | Evidence | Decision |
| --- | --- | --- | --- |
| [Google Maps listing](https://www.google.com/maps?cid=6307961818129410394) | Open, limited signed-out view | Plot 48, near Lloyd College, 201310. 070116 48461. 10 AM–10 PM every day. Links to Instagram. No reservation link or special hours seen. Owner update from 23 Nov 2026 promotes combos. | Pin used for directions. Hours used for preview. |
| [Instagram @kaffe20.21](https://www.instagram.com/kaffe20.21/) | Profile and 12 post thumbnails. Highlights and full posts not opened. | "Fine-dine feel, student prices". Deep green and cream, a gold "K." badge, serif and bold condensed type, "we brew you a smile" on an apron. Recent red is Christmas only. Bio links to the map and to WhatsApp on +91 85100 39809. | Confirms the palette, the type pairing and the footer line. Number conflict raised above. |
| [Current website](https://kaffe20-21.vercel.app/) | Open | Same address, pin and 70116 48461. 10 AM–11:30 PM. Reserve asks for 1–20 people, date and time, then hands over to WhatsApp. Its brown and gold theme differs from Instagram. | Kept the 1–20 range. Replaced the WhatsApp step with a saved request. |
| [Zomato](https://www.zomato.com/ncr/kaffe-20-21-omega-2-greater-noida) | Open | Same phone. Listed under Omega 2. Opens 12:15 PM. | Matches by phone. Hours may be for delivery, so not used. |
| [Magicpin](https://magicpin.in/Greater-Noida/Knowledge-Park/Restaurant/Kaffe-20.21/store/1738857) | Open | Same phone. 12:15–10 PM. | Secondary check only. |
| [Justdial](https://www.justdial.com/Greater-Noida/Kaffe-2021-Near-Lloyd-College-Knowledge-Park-2-Greater-Noida/011PXX11-XX11-250212220400-P2X8_BZDET) | Open, number hidden | Plot 48. Opens 12:15 PM. Unclaimed listing. | Secondary check only. |
| Facebook | Not verified | Web searches found no page for the café, and none is linked from its other profiles. | Not used. |
| Swiggy, Dineout, TripAdvisor, YouTube, link-in-bio | Not verified | Web searches returned no matching profile. Sites not searched directly. | Not used. |
| Google Search | Blocked by a CAPTCHA | None | Used other search engines. |
