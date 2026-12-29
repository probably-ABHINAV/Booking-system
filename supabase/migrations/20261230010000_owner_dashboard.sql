-- Status history. Written only by the trigger, so staff can't edit it.
create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  status text not null check (status in ('pending', 'confirmed', 'cancelled')),
  changed_by text, -- staff email, or null when the guest sent the request
  created_at timestamptz not null default now()
);

create index booking_events_booking_idx on public.booking_events (booking_id, id);

-- Give bookings that already exist a history.
insert into public.booking_events (booking_id, status, created_at)
  select id, 'pending', created_at from public.bookings;
insert into public.booking_events (booking_id, status, created_at)
  select id, status, updated_at from public.bookings where status <> 'pending';

create function public.log_booking_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.booking_events (booking_id, status, changed_by)
  values (new.id, new.status, auth.jwt() ->> 'email');
  return null;
end $$;

create trigger bookings_log_created after insert on public.bookings
  for each row execute function public.log_booking_status();
create trigger bookings_log_status after update of status on public.bookings
  for each row when (old.status is distinct from new.status)
  execute function public.log_booking_status();

alter table public.booking_events enable row level security;
revoke all on public.booking_events from public, anon, authenticated, service_role;
grant select on public.booking_events to authenticated;

create policy "staff read history" on public.booking_events
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

-- Website picks: a single row, kept apart from customer records.
create table public.website_picks (
  id boolean primary key default true check (id),
  veg_item text not null default '' check (char_length(veg_item) <= 80),
  non_veg_item text not null default '' check (char_length(non_veg_item) <= 80),
  message text not null default '' check (char_length(message) <= 200),
  updated_at timestamptz not null default now()
);

insert into public.website_picks default values;

create trigger website_picks_touch before update on public.website_picks
  for each row execute function public.touch_updated_at();

alter table public.website_picks enable row level security;
revoke all on public.website_picks from public, anon, authenticated, service_role;
grant select on public.website_picks to service_role, authenticated;
grant update (veg_item, non_veg_item, message) on public.website_picks to authenticated;

create policy "staff read picks" on public.website_picks
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');
create policy "staff edit picks" on public.website_picks
  for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

-- One entry per phone number, with the details from its newest request.
-- Runs as the caller, so the bookings policies above still decide who sees anything.
create function public.customer_directory(search text, digits text, max_rows integer)
returns table (
  latest_id uuid, name text, phone text, bookings bigint,
  latest_visit date, veg boolean, non_veg boolean
)
language sql stable security invoker set search_path = '' as $$
  with grouped as (
    select b.phone,
           count(*) as bookings,
           max(b.visit_date) as latest_visit,
           max(b.created_at) as last_created,
           (array_agg(b.id order by b.created_at desc, b.id))[1] as latest_id
    from public.bookings b
    group by b.phone
    having search = ''
        or bool_or(position(lower(search) in lower(b.name)) > 0)
        or (digits <> '' and position(digits in b.phone) > 0)
  )
  select l.id, l.name, l.phone, g.bookings, g.latest_visit, l.veg, l.non_veg
  from grouped g join public.bookings l on l.id = g.latest_id
  order by g.last_created desc
  limit max_rows
$$;

revoke execute on function public.customer_directory(text, text, integer) from public, anon, service_role;
grant execute on function public.customer_directory(text, text, integer) to authenticated;
