-- ============================================================
-- FOODPANDA CLONE — SUPABASE SCHEMA
-- Run this entire file in Supabase SQL Editor (once, top to bottom)
-- Project: Varsity food delivery app
-- ============================================================

-- ============================================================
-- 1. EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";


-- ============================================================
-- 2. ENUMS
-- ============================================================
create type user_role as enum (
  'customer',
  'restaurant_owner',
  'rider',
  'admin'
);

create type order_status as enum (
  'pending_payment',
  'paid',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled'
);

create type payment_status as enum (
  'held',
  'released',
  'refunded'
);

create type report_reason as enum (
  'wrong_items',
  'food_quality',
  'overcharging',
  'fake_listing',
  'late_delivery',
  'rude_behaviour',
  'food_tampered',
  'no_show',
  'fake_order',
  'cod_refused',
  'other'
);

create type report_status as enum (
  'pending',
  'reviewed',
  'dismissed',
  'actioned'
);

create type target_type as enum (
  'restaurant',
  'rider',
  'customer'
);

create type reporter_type as enum (
  'customer',
  'restaurant'
);

create type payout_recipient_type as enum (
  'restaurant',
  'rider'
);


-- ============================================================
-- 3. CORE TABLES
-- ============================================================

-- Profiles (extends Supabase auth.users 1-to-1)
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  role          user_role not null,
  full_name     text not null,
  phone         text,
  avatar_url    text,
  is_active     boolean not null default true,
  is_suspended  boolean not null default false,
  is_approved   boolean not null default false,  -- for owners & riders only
  created_at    timestamptz not null default now()
);

-- Restaurants
create table restaurants (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references profiles(id) on delete cascade,
  name            text not null,
  description     text,
  cuisine_type    text[],
  address         text not null,
  lat             double precision not null,
  lng             double precision not null,
  cover_image_url text,
  opening_time    time not null default '09:00',
  closing_time    time not null default '22:00',
  is_open         boolean not null default true,
  is_approved     boolean not null default false,  -- admin approves
  avg_rating      numeric(2,1) not null default 0,
  total_reviews   int not null default 0,
  created_at      timestamptz not null default now()
);

-- Menu items
create table menu_items (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name          text not null,
  description   text,
  price         numeric(10,2) not null check (price > 0),
  image_url     text,
  category      text,
  is_available  boolean not null default true,
  created_at    timestamptz not null default now()
);

-- Saved delivery addresses (per customer)
create table addresses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles(id) on delete cascade,
  label         text,                      -- 'Home', 'Office', etc.
  address_line  text not null,
  lat           double precision not null,
  lng           double precision not null,
  is_default    boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Orders
create table orders (
  id                   uuid primary key default gen_random_uuid(),
  customer_id          uuid not null references profiles(id),
  restaurant_id        uuid not null references restaurants(id),
  rider_id             uuid references profiles(id),  -- null until assigned
  delivery_address_id  uuid references addresses(id),
  delivery_lat         double precision,
  delivery_lng         double precision,
  delivery_address_text text,                         -- snapshot of address
  status               order_status not null default 'pending_payment',
  subtotal             numeric(10,2) not null check (subtotal >= 100),
  delivery_fee         numeric(10,2) not null default 40,
  total_amount         numeric(10,2) not null,        -- subtotal + delivery_fee
  special_instructions text,
  created_at           timestamptz not null default now(),
  accepted_at          timestamptz,
  delivered_at         timestamptz
);

-- Order items (price snapshot at time of order)
create table order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id) on delete cascade,
  menu_item_id  uuid not null references menu_items(id),
  name          text not null,             -- snapshot — menu can change later
  price         numeric(10,2) not null,    -- snapshot
  quantity      int not null check (quantity > 0)
);


-- ============================================================
-- 4. PAYMENT TABLES
-- ============================================================

-- Mock wallet (one row per user, created on signup)
create table wallets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references profiles(id) on delete cascade,
  balance       numeric(10,2) not null default 0 check (balance >= 0),
  last_updated  timestamptz not null default now()
);

-- Wallet top-up log (dummy card)
create table wallet_topups (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id),
  amount      numeric(10,2) not null check (amount >= 100),
  card_last4  text not null,
  created_at  timestamptz not null default now()
);

-- One transaction per order — holds full amount while in-flight
create table transactions (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null unique references orders(id),
  amount          numeric(10,2) not null,  -- total_amount paid by customer
  status          payment_status not null default 'held',
  payment_method  text not null default 'wallet',
  created_at      timestamptz not null default now(),
  released_at     timestamptz
);

-- Disbursements to restaurant and rider (created when order = delivered)
create table payouts (
  id              uuid primary key default gen_random_uuid(),
  transaction_id  uuid not null references transactions(id),
  recipient_id    uuid not null references profiles(id),
  recipient_type  payout_recipient_type not null,
  gross_amount    numeric(10,2) not null,
  platform_cut    numeric(10,2) not null,
  net_amount      numeric(10,2) not null,
  released_at     timestamptz not null default now()
);

-- Platform's own earnings log
create table platform_earnings (
  id                   uuid primary key default gen_random_uuid(),
  transaction_id       uuid not null references transactions(id),
  order_commission     numeric(10,2) not null,   -- 15% of subtotal
  delivery_commission  numeric(10,2) not null,   -- 10% of delivery_fee
  total                numeric(10,2) not null,
  created_at           timestamptz not null default now()
);


-- ============================================================
-- 5. REPORTS & REVIEWS
-- ============================================================

create table reports (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references orders(id),
  reporter_id    uuid not null references profiles(id),
  reporter_type  reporter_type not null,
  target_id      uuid not null references profiles(id),
  target_type    target_type not null,
  reason         report_reason not null,
  description    text check (char_length(description) <= 500),
  status         report_status not null default 'pending',
  admin_note     text,
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz,
  -- one report per order per reporter
  unique(order_id, reporter_id)
);

create table reviews (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null unique references orders(id),
  customer_id   uuid not null references profiles(id),
  restaurant_id uuid not null references restaurants(id),
  rating        int not null check (rating between 1 and 5),
  comment       text check (char_length(comment) <= 300),
  created_at    timestamptz not null default now()
);

-- Rider live location (one row per rider, updated in-place every ~5s)
create table rider_locations (
  rider_id    uuid primary key references profiles(id) on delete cascade,
  lat         double precision not null,
  lng         double precision not null,
  is_active   boolean not null default false,
  updated_at  timestamptz not null default now()
);


-- ============================================================
-- 6. INDEXES (performance for common queries)
-- ============================================================
create index on orders (customer_id);
create index on orders (restaurant_id);
create index on orders (rider_id);
create index on orders (status);
create index on menu_items (restaurant_id);
create index on menu_items (is_available);
create index on restaurants (is_approved, is_open);
create index on restaurants (lat, lng);
create index on reports (target_id);
create index on reports (status);
create index on wallet_topups (user_id);
create index on payouts (recipient_id);


-- ============================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- ============================================================
-- Enable RLS on every table
alter table profiles          enable row level security;
alter table restaurants       enable row level security;
alter table menu_items        enable row level security;
alter table addresses         enable row level security;
alter table orders            enable row level security;
alter table order_items       enable row level security;
alter table wallets           enable row level security;
alter table wallet_topups     enable row level security;
alter table transactions      enable row level security;
alter table payouts           enable row level security;
alter table platform_earnings enable row level security;
alter table reports           enable row level security;
alter table reviews           enable row level security;
alter table rider_locations   enable row level security;

-- ---- PROFILES ----
create policy "Users read own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on profiles for update
  using (auth.uid() = id);

-- Public: customers need to see restaurant owner names, etc.
create policy "Profiles are publicly readable"
  on profiles for select
  using (true);

-- ---- RESTAURANTS ----
create policy "Anyone can view approved restaurants"
  on restaurants for select
  using (is_approved = true);

create policy "Owner manages own restaurant"
  on restaurants for all
  using (owner_id = auth.uid());

-- ---- MENU ITEMS ----
create policy "Anyone can view available menu items"
  on menu_items for select
  using (is_available = true);

create policy "Owner manages own menu"
  on menu_items for all
  using (
    restaurant_id in (
      select id from restaurants where owner_id = auth.uid()
    )
  );

-- ---- ADDRESSES ----
create policy "Users manage own addresses"
  on addresses for all
  using (user_id = auth.uid());

-- ---- ORDERS ----
create policy "Customer sees own orders"
  on orders for select
  using (customer_id = auth.uid());

create policy "Customer creates orders"
  on orders for insert
  with check (customer_id = auth.uid());

create policy "Vendor sees own restaurant orders"
  on orders for select
  using (
    restaurant_id in (
      select id from restaurants where owner_id = auth.uid()
    )
  );

create policy "Vendor updates order status"
  on orders for update
  using (
    restaurant_id in (
      select id from restaurants where owner_id = auth.uid()
    )
  );

create policy "Rider sees assigned or available orders"
  on orders for select
  using (
    rider_id = auth.uid()
    or (rider_id is null and status = 'ready_for_pickup')
  );

create policy "Rider updates own assigned order"
  on orders for update
  using (rider_id = auth.uid());

-- ---- ORDER ITEMS ----
create policy "Order items visible with order"
  on order_items for select
  using (
    order_id in (
      select id from orders
      where customer_id = auth.uid()
         or restaurant_id in (select id from restaurants where owner_id = auth.uid())
         or rider_id = auth.uid()
    )
  );

create policy "Customer inserts order items"
  on order_items for insert
  with check (
    order_id in (
      select id from orders where customer_id = auth.uid()
    )
  );

-- ---- WALLETS ----
create policy "User sees own wallet"
  on wallets for select
  using (user_id = auth.uid());

create policy "User updates own wallet"
  on wallets for update
  using (user_id = auth.uid());

-- ---- WALLET TOPUPS ----
create policy "User sees own topups"
  on wallet_topups for select
  using (user_id = auth.uid());

create policy "User creates topup"
  on wallet_topups for insert
  with check (user_id = auth.uid());

-- ---- TRANSACTIONS ----
create policy "Customer sees own transaction"
  on transactions for select
  using (
    order_id in (select id from orders where customer_id = auth.uid())
  );

-- ---- PAYOUTS ----
create policy "Recipient sees own payout"
  on payouts for select
  using (recipient_id = auth.uid());

-- ---- REPORTS ----
create policy "Reporter sees own reports"
  on reports for select
  using (reporter_id = auth.uid());

create policy "Reporter creates report"
  on reports for insert
  with check (reporter_id = auth.uid());

-- ---- REVIEWS ----
create policy "Reviews are public"
  on reviews for select
  using (true);

create policy "Customer creates review"
  on reviews for insert
  with check (customer_id = auth.uid());

-- ---- RIDER LOCATIONS ----
create policy "Rider manages own location"
  on rider_locations for all
  using (rider_id = auth.uid());

create policy "Anyone can read rider locations"
  on rider_locations for select
  using (true);


-- ============================================================
-- 8. FUNCTIONS & TRIGGERS
-- ============================================================

-- 8a. Auto-create profile + wallet on signup
create or replace function handle_new_user()
returns trigger as $$
declare
  v_role user_role;
begin
  -- role is passed in raw_user_meta_data during signup
  v_role := (new.raw_user_meta_data->>'role')::user_role;

  insert into profiles (id, role, full_name, phone, is_approved)
  values (
    new.id,
    coalesce(v_role, 'customer'),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    -- customers are auto-approved, owners/riders wait for admin
    case when coalesce(v_role, 'customer') = 'customer' then true else false end
  );

  -- create wallet for every user
  insert into wallets (user_id, balance)
  values (new.id, 0);

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();


-- 8b. Auto-suspend when report threshold is hit (5 reports in 7 days)
create or replace function check_report_threshold()
returns trigger as $$
declare
  v_count int;
begin
  select count(*) into v_count
  from reports
  where target_id = new.target_id
    and created_at > now() - interval '7 days'
    and status != 'dismissed';

  if v_count >= 5 then
    update profiles
    set is_suspended = true
    where id = new.target_id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

create trigger auto_suspend_on_reports
  after insert on reports
  for each row execute function check_report_threshold();


-- 8c. Update restaurant avg_rating when a review is added
create or replace function update_restaurant_rating()
returns trigger as $$
begin
  update restaurants
  set
    avg_rating    = (
      select round(avg(rating)::numeric, 1)
      from reviews
      where restaurant_id = new.restaurant_id
    ),
    total_reviews = (
      select count(*)
      from reviews
      where restaurant_id = new.restaurant_id
    )
  where id = new.restaurant_id;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_review_created
  after insert on reviews
  for each row execute function update_restaurant_rating();


-- 8d. Prevent double-booking: rider cannot be assigned to 2 active orders
create or replace function check_rider_availability()
returns trigger as $$
begin
  if new.rider_id is not null then
    if exists (
      select 1 from orders
      where rider_id = new.rider_id
        and status in ('accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery')
        and id != new.id
    ) then
      raise exception 'Rider already has an active delivery';
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger check_rider_on_assign
  before update on orders
  for each row execute function check_rider_availability();


-- 8e. Keep wallet.last_updated fresh on balance change
create or replace function touch_wallet_timestamp()
returns trigger as $$
begin
  new.last_updated = now();
  return new;
end;
$$ language plpgsql;

create trigger wallet_updated
  before update on wallets
  for each row execute function touch_wallet_timestamp();


-- ============================================================
-- 9. PAYOUT EDGE FUNCTION HELPER VIEW
-- (Edge Function calls this view to get payout amounts)
-- ============================================================
create or replace view payout_summary as
select
  o.id                                              as order_id,
  o.restaurant_id,
  o.rider_id,
  o.subtotal,
  o.delivery_fee,
  o.total_amount,
  round(o.subtotal * 0.15, 2)                       as order_commission,     -- platform 15%
  round(o.delivery_fee * 0.10, 2)                   as delivery_commission,  -- platform 10%
  round(o.subtotal - (o.subtotal * 0.15), 2)        as restaurant_payout,
  round(o.delivery_fee - (o.delivery_fee * 0.10), 2) as rider_payout,
  round((o.subtotal * 0.15) + (o.delivery_fee * 0.10), 2) as platform_total
from orders o
where o.status = 'delivered';


-- ============================================================
-- 10. SEED — Admin account
-- After running this schema, create an admin manually:
--
--   1. Go to Supabase Dashboard → Authentication → Users → Add User
--   2. Set email + password
--   3. Copy the new user's UUID
--   4. Run:
--        update profiles set role = 'admin', is_approved = true
--        where id = '<paste-uuid-here>';
--
-- OR use the Supabase CLI:
--   supabase db seed
-- ============================================================


-- ============================================================
-- DONE.
-- Tables:  profiles, restaurants, menu_items, addresses,
--          orders, order_items, wallets, wallet_topups,
--          transactions, payouts, platform_earnings,
--          reports, reviews, rider_locations
-- Enums:   user_role, order_status, payment_status,
--          report_reason, report_status, target_type,
--          reporter_type, payout_recipient_type
-- Triggers: handle_new_user, check_report_threshold,
--           update_restaurant_rating, check_rider_availability,
--           touch_wallet_timestamp
-- ============================================================
