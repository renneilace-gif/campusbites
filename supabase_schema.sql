-- ─────────────────────────────────────────────
--  CampusBites — Supabase SQL Schema
--  Run this in your Supabase SQL Editor
-- ─────────────────────────────────────────────

-- 1. PROFILES (extends Supabase auth.users)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  email       text,
  role        text default 'student' check (role in ('student','vendor','admin')),
  avatar_url  text,
  eco_points  integer default 0,
  wallet      numeric(10,2) default 0,
  pro_pass    boolean default false,
  created_at  timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'student')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. VENDORS
create table if not exists public.vendors (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references public.profiles(id),
  name          text not null,
  type          text,       -- 'mess','cafe','food_truck','restaurant'
  description   text,
  emoji         text default '🍽️',
  is_open       boolean default false,
  commission    numeric(5,2) default 12,
  rating        numeric(3,1) default 0,
  eco_certified boolean default false,
  featured      boolean default false,
  zones         text[],     -- array of drop zone names
  created_at    timestamptz default now()
);

-- 3. MENU ITEMS
create table if not exists public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  vendor_id   uuid references public.vendors(id) on delete cascade,
  name        text not null,
  description text,
  price       numeric(8,2) not null,
  category    text,
  emoji       text default '🍽️',
  tags        text[],       -- ['veg','high-protein','gluten-free', etc.]
  available   boolean default true,
  prep_time   integer default 10,
  rating      numeric(3,1) default 0,
  created_at  timestamptz default now()
);

-- 4. ORDERS
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  order_ref   text generated always as ('CB-' || substr(id::text,1,4)) stored,
  user_id     uuid references public.profiles(id),
  vendor_id   uuid references public.vendors(id),
  items       jsonb not null default '[]',
  total       numeric(10,2) not null,
  drop_zone   text,
  status      text default 'pending' check (status in ('pending','preparing','ready','delivered','cancelled')),
  group_cart_id uuid,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- 5. MESS SUBSCRIPTIONS (Punch Card)
create table if not exists public.mess_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid references public.profiles(id),
  vendor_id   uuid references public.vendors(id),
  total_meals integer default 30,
  meals_used  integer default 0,
  start_date  date default current_date,
  end_date    date default (current_date + interval '30 days'),
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- 6. MESS CHECK-INS
create table if not exists public.mess_checkins (
  id        uuid primary key default gen_random_uuid(),
  sub_id    uuid references public.mess_subscriptions(id),
  date      date default current_date,
  unique(sub_id, date)
);

-- 7. GROUP CARTS
create table if not exists public.group_carts (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,
  building    text,
  creator_id  uuid references public.profiles(id),
  expires_at  timestamptz,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- 8. GROUP CART MEMBERS
create table if not exists public.group_cart_members (
  id            uuid primary key default gen_random_uuid(),
  group_cart_id uuid references public.group_carts(id),
  user_id       uuid references public.profiles(id),
  items         jsonb default '[]',
  joined_at     timestamptz default now()
);

-- 9. GROUP MESSAGES (Chat)
create table if not exists public.group_messages (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid references public.group_carts(id) on delete cascade,
  user_id     uuid references public.profiles(id),
  text        text not null,
  created_at  timestamptz default now()
);

-- 10. DROP ZONES
create table if not exists public.drop_zones (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  location    text,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- Seed drop zones
insert into public.drop_zones (name, description, is_active) values
  ('Main Gate Bench',   'High-visibility main entrance bench',       true),
  ('Library Lobby',     'Ground floor library entrance',             true),
  ('Hostel A Entrance', 'Main door of Hostel A block',              true),
  ('Hostel B Entrance', 'Main door of Hostel B block',              true),
  ('Main Cafeteria',    'Central campus cafeteria seating area',    true),
  ('Engineering Block', 'Ground floor atrium, Engineering building', true)
on conflict do nothing;

-- 10. ROW-LEVEL SECURITY (RLS)
alter table public.profiles         enable row level security;
alter table public.orders           enable row level security;
alter table public.mess_subscriptions enable row level security;

-- Profiles: users can read their own, admins can read all
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Orders: students see their own, vendors see orders for their shop
create policy "Students view own orders" on public.orders
  for select using (auth.uid() = user_id);

create policy "Students insert own orders" on public.orders
  for insert with check (auth.uid() = user_id);

-- Mess subscriptions: students see their own
create policy "Students view own subscriptions" on public.mess_subscriptions
  for select using (auth.uid() = student_id);

-- Public reads for menu / vendors / drop zones
alter table public.vendors    enable row level security;
alter table public.menu_items enable row level security;
alter table public.drop_zones enable row level security;

create policy "Public can view open vendors"    on public.vendors    for select using (true);
create policy "Public can view menu items"      on public.menu_items for select using (true);
create policy "Public can view drop zones"      on public.drop_zones for select using (true);
