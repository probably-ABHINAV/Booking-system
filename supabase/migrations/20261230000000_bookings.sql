create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  -- 40 random bits. Contains no guest details and can't be guessed in sequence.
  reference text not null unique
    default ('KF-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 10))),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  phone text not null check (phone ~ '^\+91[6-9][0-9]{9}$'),
  guest_count integer not null check (guest_count > 0),
  visit_date date not null, -- local date in Asia/Kolkata
  visit_time time(0) not null, -- local time in Asia/Kolkata
  veg boolean not null,
  non_veg boolean not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submission_key uuid not null unique,
  constraint bookings_food_chosen check (veg or non_veg)
);

create index bookings_visit_idx on public.bookings (visit_date, visit_time);
create index bookings_phone_created_idx on public.bookings (phone, created_at);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- Access. Guests never reach the database: the website's server inserts for them.
alter table public.bookings enable row level security;
revoke all on public.bookings from public, anon, authenticated, service_role;

grant select, insert on public.bookings to service_role;

grant select (id, reference, name, phone, guest_count, visit_date, visit_time,
              veg, non_veg, status, created_at, updated_at)
  on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;

-- app_metadata can only be set by an administrator, never by the account holder.
create policy "staff read bookings" on public.bookings
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

create policy "staff confirm or cancel bookings" on public.bookings
  for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff')
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    and status in ('confirmed', 'cancelled')
  );
