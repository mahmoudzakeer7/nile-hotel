-- Nile Pavilion Cairo — Supabase PostgreSQL Schema & Row-Level Security
-- Run this migration in your Supabase SQL Editor when connecting your project.

create extension if not exists "pgcrypto";

-- 1. User Profiles & Personalized Concierge Preferences
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  email text unique not null,
  full_name text not null,
  role text not null default 'guest' check (role in ('guest', 'admin')),
  vip_tier text not null default 'Standard' check (vip_tier in ('Standard', 'Nile Gold', 'Patron')),
  password_hash text,
  phone text default '',
  preferred_language text default 'en',
  custom_welcome_title text default '',
  custom_welcome_note text default '',
  concierge_services text[] default '{}',
  featured_offer_ids text[] default '{}',
  dietary_notes text default '',
  room_preferences text default '',
  last_active_at timestamptz default now(),
  created_at timestamptz default now()
);

-- 2. Bookable Products & Inventory (Suites, Dining, Experiences, Offers)
create table if not exists public.products (
  id text primary key,
  slug text unique not null,
  category text not null check (category in ('suite', 'dining', 'experience', 'offer')),
  name text not null,
  subtitle text not null default '',
  summary text not null,
  description text not null,
  image text not null,
  image_alt text not null,
  price_usd numeric(10, 2) not null default 0,
  price_unit text not null default 'night',
  total_inventory integer not null default 5,
  available_inventory integer not null default 5,
  max_guests integer not null default 2,
  specs text[] default '{}',
  highlights text[] default '{}',
  policies text default '',
  active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Reservations
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  booking_ref text unique not null,
  user_id uuid references public.user_profiles(id) on delete cascade not null,
  guest_name text not null,
  guest_email text not null,
  product_id text references public.products(id) on delete restrict not null,
  product_name text not null,
  product_category text not null,
  check_in date not null,
  check_out date not null,
  time_slot text default '',
  guests_count integer not null default 2,
  units integer not null default 1,
  promo_code text default '',
  special_requests text default '',
  subtotal_usd numeric(10, 2) not null,
  tax_usd numeric(10, 2) not null,
  total_usd numeric(10, 2) not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'checked_in', 'completed', 'cancelled')),
  client_email_status text not null default 'sent',
  admin_email_status text not null default 'sent',
  created_at timestamptz default now()
);

-- 4. Verified Guest Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text references public.products(id) on delete cascade not null,
  user_id uuid references public.user_profiles(id) on delete cascade not null,
  author_name text not null,
  author_location text default 'Guest',
  rating integer not null check (rating >= 1 and rating <= 5),
  title text not null,
  comment text not null,
  stay_month text not null,
  verified_stay boolean not null default false,
  created_at timestamptz default now()
);

-- 5. Email Dispatches & Real-Time Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role text not null,
  action_type text not null,
  target_type text not null,
  target_id text not null,
  summary text not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.email_dispatches (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  recipient_role text not null check (recipient_role in ('client', 'admin')),
  subject text not null,
  body_preview text not null,
  booking_ref text not null,
  provider text not null,
  status text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.user_profiles enable row level security;
alter table public.products enable row level security;
alter table public.reservations enable row level security;
alter table public.reviews enable row level security;
alter table public.activity_logs enable row level security;
alter table public.email_dispatches enable row level security;

-- Public read access for active products and reviews (idempotent for re-runs)
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products
  for select using (active = true);

drop policy if exists "Public can read reviews" on public.reviews;
create policy "Public can read reviews" on public.reviews
  for select using (true);

-- Seed primary administrator account (password stored as salted scrypt hash)
insert into public.user_profiles (
  id,
  email,
  full_name,
  role,
  vip_tier,
  password_hash,
  custom_welcome_title,
  custom_welcome_note
)
values (
  'a7b4f910-1122-4c33-8d44-000000000000',
  'mahmoud@admin.com',
  'Mahmoud',
  'admin',
  'Patron',
  'c59b6715e0508490b1b9074b78679fdc:59dcea3ae5717c40adb3ab13ca83cf9d52872a238737288af207ff75b249e8ed3c2f4cc5a57434e65cb00754d29602037cc9587c8014bcd1a0781fd7533f8d65',
  'Executive Property Console',
  'Full administrative access to client operations, inventory, and live alerts.'
)
on conflict (email) do update
set
  role = excluded.role,
  vip_tier = excluded.vip_tier,
  password_hash = excluded.password_hash;
