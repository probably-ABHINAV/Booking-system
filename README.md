# Kaffe 20.21 website bookings and owner dashboard

| Page | Who can open it | What it does |
| --- | --- | --- |
| `/book` (also `/`) | Anyone, no account | Request a table and get a receipt |
| `/adminttl` | Café staff | Today and upcoming reservations, confirm or cancel |
| `/adminttl/customers` | Café staff | One entry per mobile number, across all dates |
| `/adminttl/picks` | Café staff | Recommendations shown on guest receipts |

Every request is stored in the café's own database. Staff call the guest to confirm. No messages are sent automatically.

Built with Next.js, TypeScript, plain CSS and Supabase (Postgres and Auth).

**Live requests are on.** See [Before launch](#before-launch) for what is left to do.

## Run it locally

You need Node 22.18 or later, and Docker for the local database.

```sh
npm install
npx supabase start          # starts Postgres and Auth, and applies the migrations
cp .env.example .env.local  # paste in the URL and keys that the last command printed
npm run dev                 # http://localhost:3000/book
```

### Staff access

There are no sign-in or sign-up pages. Opening `/adminttl` makes the browser ask for a staff email and password, which the server checks against accounts in Supabase. The server checks again on every page and every change, and the database has its own rules behind that. Until Supabase is configured, `/adminttl` stays closed.

To add someone:

1. In Supabase Studio, open Authentication, then Users, and add them with a strong password.
2. In the SQL editor, give that account the staff role:

   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "staff"}'
   where email = 'person@example.com';
   ```

To remove access, run the same query with `raw_app_meta_data - 'role'`. The dashboard refuses them from their next click.

### Checks

```sh
npm run typecheck
npm test           # date, time, phone, search, totals and picks rules
npm run build
npm run test:api   # needs the app and local Supabase running, and refuses any other host
```

`test:api` adds fictional bookings and accounts. `npx supabase db reset` clears them.

## Change booking rules

Everything is in `lib/config.ts`, used by both the form and the server: weekly hours, last request time, interval, days ahead, group size, closed or full dates, and special hours. Redeploy after a change.

## Change the landing page

The hours, address, phone, tagline and cuisines shown around the form are in `app/cafe-info.ts`. The New Year's Eve offer is there too, as `EVENT`, and leaves the page by itself at 1 AM on 1 January, together with the countdown, the fireworks over the café, the dancers and the practice Tambola round. `/book#new-year` opens the form with 31 December chosen. They are text only and don't change booking rules, so update both files when the hours change. The styles are in `app/landing.css`, with everything that moves in `app/alive.css`, and apply only to the guest page. The dashboard's are in `app/adminttl/admin.css`. Both share the colours in `app/brand.css` and the typefaces in `app/fonts.ts`.

## Before launch

Confirmed by the café on 30 December 2026:

- Open 10 AM to 10 PM every day, and until 1 AM on the nights of 31 December and 1 January.
- Last request at 9 PM, or 11:30 PM on 31 December and 1 January.
- Up to 20 guests per request, 30-minute slots, and 14 days ahead including today.
- New Year's Eve offer, 5 PM to 1 AM: unlimited veg at ₹299 (10 food items, 3 soft drinks) or non-veg at ₹499 (14 food items, 3 soft drinks), per person. Live music, Tambola and more games. No alcohol served.
- Phone: +91 85100 39809, the number in the Instagram bio. Google, the current website, Zomato and Magicpin still show +91 70116 48461, and the website still says 11:30 PM closing. The café should update them.

The café needs to decide or confirm:

| Decision | Current setting | Why it's open |
| --- | --- | --- |
| Logo and photo | Typeset name, no photo | No approved files were supplied. |
| How long to keep guest details | Kept until deleted | Needs a café policy. |

Then:

1. Create a hosted Supabase project, turn off sign-ups in its Auth settings, and apply the migrations with `npx supabase db push`.
2. Run `./vercel.sh` to deploy to Vercel. It saves the three `SUPABASE_` values there, from `.env.local` or by asking for them. On another host, set them yourself and leave `BOOKING_PREVIEW` unset.
3. Live requests are on (`rulesConfirmed: true` in `lib/config.ts`). Set it to `false` to stop taking them.
4. Add the staff accounts.
5. Open `/book` in a signed-out browser and check that nothing asks for an account. Some hosts protect new deployments with their own login, which must be off for guests.
6. Point the Instagram bio link and the current website's Reserve button at `/book`. Both lead to WhatsApp today, and the website's code isn't in this repository.

Rate limits are 30 tries per address every 10 minutes and 5 saved requests per phone number an hour. Staff sign-in allows 10 tries per address every 10 minutes. The address limits are held in memory by each server instance and trust the host's `X-Forwarded-For` header, so run this behind a host that sets it, such as Vercel.

## Later options

Not built: birthday and anniversary reservations, live availability (needs seating capacity and turnover rules), a digital menu of bestsellers, feedback with a verified Google review link, loyalty rewards, and automatic confirmation messages after staff approval.

## Source findings

Checked 30 December 2026, public pages only. Nothing was submitted or sent.

| Source | Access | Evidence | Decision |
| --- | --- | --- | --- |
| [Google Maps listing](https://www.google.com/maps?cid=6307961818129410394) | Open, limited signed-out view | Plot 48, near Lloyd College, 201310. 070116 48461. 10 AM–10 PM every day. Links to Instagram. No reservation link or special hours seen. Owner update from 23 Nov 2026 promotes combos. | Pin used for directions. Hours match the café's own. |
| [Instagram @kaffe20.21](https://www.instagram.com/kaffe20.21/) | Profile and 12 post thumbnails. Highlights and full posts not opened. | "Fine-dine feel, student prices". Deep green and cream, a gold "K." badge, serif and bold condensed type, "we brew you a smile" on an apron. Recent red is Christmas only. Bio links to the map and to WhatsApp on +91 85100 39809. | Confirms the palette, the type pairing and the footer line. The café has since confirmed this number. |
| [Current website](https://kaffe20-21.vercel.app/) | Open | Same address, pin and 70116 48461. 10 AM–11:30 PM. Reserve asks for 1–20 people, date and time, then hands over to WhatsApp. Its brown and gold theme differs from Instagram. | Kept the 1–20 range. Replaced the WhatsApp step with a saved request. |
| [Zomato](https://www.zomato.com/ncr/kaffe-20-21-omega-2-greater-noida) | Open | Same phone. Listed under Omega 2. Opens 12:15 PM. | Matches by phone. Hours may be for delivery, so not used. |
| [Magicpin](https://magicpin.in/Greater-Noida/Knowledge-Park/Restaurant/Kaffe-20.21/store/1738857) | Open | Same phone. 12:15–10 PM. | Secondary check only. |
| [Justdial](https://www.justdial.com/Greater-Noida/Kaffe-2021-Near-Lloyd-College-Knowledge-Park-2-Greater-Noida/011PXX11-XX11-250212220400-P2X8_BZDET) | Open, number hidden | Plot 48. Opens 12:15 PM. Unclaimed listing. | Secondary check only. |
| Facebook | Not verified | Web searches found no page for the café, and none is linked from its other profiles. | Not used. |
| Swiggy, Dineout, TripAdvisor, YouTube, link-in-bio | Not verified | Web searches returned no matching profile. Sites not searched directly. | Not used. |
| Google Search | Blocked by a CAPTCHA | None | Used other search engines. |
