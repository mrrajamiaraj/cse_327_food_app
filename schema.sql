-- ============================================================
-- FOOD LAGBE — SUPABASE SCHEMA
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
  admin_warning text,                            -- shown to the user until dismissed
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

-- Mock withdrawals by riders and restaurant owners
create table cashouts (
  id              uuid primary key default gen_random_uuid(),
  recipient_id    uuid not null references profiles(id),
  recipient_type  text not null check (recipient_type in ('rider', 'restaurant_owner')),
  amount          numeric(10,2) not null check (amount >= 100),
  card_last4      text not null,
  card_holder     text not null,
  status          text not null default 'completed',
  created_at      timestamptz not null default now()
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
  -- one report per person on the order: a customer can report the restaurant and the rider
  unique(order_id, reporter_id, target_id)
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
alter table cashouts          enable row level security;
alter table rider_locations   enable row level security;

-- ---- PROFILES ----
create policy "Users read own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on profiles for update
  using (auth.uid() = id);

-- Phone numbers, warnings and suspensions stay between the user and the admins. Names for orders
-- and reviews come from this view, which skips the policies above, so it is read-only and holds
-- nothing private.
create view public_profiles as
  select id, full_name, avatar_url from profiles;
revoke all on public_profiles from public, anon, authenticated;
grant select on public_profiles to authenticated;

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
-- Read-only here. Every change to an order goes through a function in section 9, which works
-- out prices and checks the status itself instead of trusting the browser.
create policy "Customer sees own orders"
  on orders for select
  using (customer_id = auth.uid());

create policy "Vendor sees own restaurant orders"
  on orders for select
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

-- ---- WALLETS ----
-- Also read-only: a user who could update this table could set their own balance.
create policy "User sees own wallet"
  on wallets for select
  using (user_id = auth.uid());

-- ---- WALLET TOPUPS ----
create policy "User sees own topups"
  on wallet_topups for select
  using (user_id = auth.uid());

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

create policy "Recipient sees own cashouts"
  on cashouts for select
  using (recipient_id = auth.uid());

create policy "Rider sees transactions of own orders"
  on transactions for select
  using (order_id in (select id from orders where rider_id = auth.uid()));

-- ---- REPORTS ----
create policy "Reporter sees own reports"
  on reports for select
  using (reporter_id = auth.uid());

-- Five reports suspend an account (8b), so a report has to be about someone on a finished order
-- the reporter took part in. The status must be the default: only an admin can settle a report.
create policy "Reporter creates report"
  on reports for insert
  with check (
    reporter_id = auth.uid()
    and target_id <> auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from orders o join restaurants r on r.id = o.restaurant_id
      where o.id = order_id
        and o.status in ('delivered', 'cancelled')
        and case reporter_type
          when 'customer' then o.customer_id = auth.uid()
          when 'restaurant' then r.owner_id = auth.uid()
        end
        and case target_type
          when 'customer' then o.customer_id = target_id
          when 'restaurant' then r.owner_id = target_id
          when 'rider' then o.rider_id = target_id
        end
    )
  );

-- ---- REVIEWS ----
create policy "Reviews are public"
  on reviews for select
  using (true);

-- order_id is unique, so without the order check a stranger could also use up someone's only review
create policy "Customer creates review"
  on reviews for insert
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from orders o
      where o.id = order_id
        and o.customer_id = auth.uid()
        and o.restaurant_id = reviews.restaurant_id
        and o.status = 'delivered'
    )
  );

-- ---- RIDER LOCATIONS ----
create policy "Rider manages own location"
  on rider_locations for all
  using (rider_id = auth.uid());

-- Only while that rider is bringing them an order
create policy "Customer follows own delivery"
  on rider_locations for select
  using (
    exists (
      select 1 from orders o
      where o.rider_id = rider_locations.rider_id
        and o.customer_id = auth.uid()
        and o.status = 'out_for_delivery'
    )
  );


-- ---- ADMIN ----
-- security definer, so the check itself is not subject to the policies that call it
create or replace function is_admin()
returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin' and is_active and not is_suspended
  );
$$ language sql stable security definer set search_path = public;

create policy "Admin sees profiles"          on profiles          for select using (is_admin());
create policy "Admin updates profiles"       on profiles          for update using (is_admin());
create policy "Admin manages restaurants"    on restaurants       for all    using (is_admin());
create policy "Admin sees menu items"        on menu_items        for select using (is_admin());
create policy "Admin sees orders"            on orders            for select using (is_admin());
create policy "Admin sees order items"       on order_items       for select using (is_admin());
create policy "Admin sees wallets"           on wallets           for select using (is_admin());
create policy "Admin sees transactions"      on transactions      for select using (is_admin());
create policy "Admin sees payouts"           on payouts           for select using (is_admin());
create policy "Admin sees platform earnings" on platform_earnings for select using (is_admin());
create policy "Admin sees cashouts"          on cashouts          for select using (is_admin());
create policy "Admin sees reports"           on reports           for select using (is_admin());
create policy "Admin updates reports"        on reports           for update using (is_admin());


-- ============================================================
-- 8. FUNCTIONS & TRIGGERS
-- ============================================================

-- 8a. Auto-create profile + wallet on signup
create or replace function handle_new_user()
returns trigger as $$
declare
  v_role user_role;
begin
  -- The role comes from the sign-up request, which anyone can edit. Only these three may be
  -- chosen; admins are promoted by hand (section 11).
  v_role := case new.raw_user_meta_data->>'role'
    when 'restaurant_owner' then 'restaurant_owner'
    when 'rider' then 'rider'
    else 'customer'
  end::user_role;

  insert into profiles (id, role, full_name, phone, is_approved)
  values (
    new.id,
    v_role,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    -- customers are auto-approved, owners/riders wait for admin
    case when v_role = 'customer' then true else false end
  );

  -- create wallet for every user
  insert into wallets (user_id, balance)
  values (new.id, 0);

  return new;
end;
$$ language plpgsql security definer set search_path = public;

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
$$ language plpgsql security definer set search_path = public;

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
$$ language plpgsql security definer set search_path = public;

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
$$ language plpgsql security definer set search_path = public;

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


-- 8f. Users may edit their own profile and restaurant, but not the fields an admin controls.
-- current_user is "authenticated" for requests from the app, and the owner inside a security
-- definer function, so the automatic suspension in 8b still works.
create or replace function guard_profile_fields()
returns trigger as $$
begin
  if current_user in ('authenticated', 'anon') and not is_admin() and (
    new.id is distinct from old.id
    or new.role is distinct from old.role
    or new.is_active is distinct from old.is_active
    or new.is_approved is distinct from old.is_approved
    or new.is_suspended is distinct from old.is_suspended
    or (new.admin_warning is not null and new.admin_warning is distinct from old.admin_warning)
  ) then
    raise exception 'Only an admin can change these profile fields';
  end if;
  return new;
end;
$$ language plpgsql set search_path = public;

create trigger guard_profile
  before update on profiles
  for each row execute function guard_profile_fields();

create or replace function guard_restaurant_fields()
returns trigger as $$
begin
  if current_user in ('authenticated', 'anon') and not is_admin() then
    if tg_op = 'INSERT' then
      new.is_approved := false;
      new.avg_rating := 0;
      new.total_reviews := 0;
    elsif new.is_approved is distinct from old.is_approved
       or new.avg_rating is distinct from old.avg_rating
       or new.total_reviews is distinct from old.total_reviews
       or new.owner_id is distinct from old.owner_id then
      raise exception 'Only an admin can change these restaurant fields';
    end if;
  end if;
  return new;
end;
$$ language plpgsql set search_path = public;

create trigger guard_restaurant
  before insert or update on restaurants
  for each row execute function guard_restaurant_fields();


-- ============================================================
-- 9. ORDERS AND MONEY
-- Each function is one transaction: it either finishes completely or changes nothing.
-- Messages raised here are shown to the user as they are.
-- ============================================================

-- p_items: [{"menu_item_id": "<uuid>", "quantity": 2}, ...]. Any price sent along is ignored.
create or replace function place_order(
  p_restaurant_id uuid,
  p_items         jsonb,
  p_address       text,
  p_lat           double precision default null,
  p_lng           double precision default null,
  p_instructions  text default null
) returns uuid as $$
declare
  v_user     uuid := auth.uid();
  v_fee      constant numeric := 40;
  v_wanted   int;
  v_found    int;
  v_valid    boolean;
  v_lines    jsonb;
  v_subtotal numeric(10,2);
  v_total    numeric(10,2);
  v_order    uuid;
begin
  if not exists (
    select 1 from profiles
    where id = v_user and role = 'customer' and is_active and not is_suspended
  ) then
    raise exception 'Only an active customer account can order';
  end if;
  if coalesce(trim(p_address), '') = '' then
    raise exception 'Enter delivery address';
  end if;
  if not exists (
    select 1 from restaurants where id = p_restaurant_id and is_approved and is_open
  ) then
    raise exception 'This restaurant is not taking orders right now';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;

  -- One query reads names and prices together, so the total and the saved items always agree.
  select count(*), count(m.id), bool_and(c.quantity between 1 and 50),
         coalesce(sum(m.price * c.quantity), 0),
         jsonb_agg(jsonb_build_object(
           'id', m.id, 'name', m.name, 'price', m.price, 'quantity', c.quantity))
    into v_wanted, v_found, v_valid, v_subtotal, v_lines
  from (
    select (i->>'menu_item_id')::uuid as id, sum((i->>'quantity')::int) as quantity
    from jsonb_array_elements(p_items) as i
    group by 1
  ) c
  left join menu_items m
    on m.id = c.id and m.restaurant_id = p_restaurant_id and m.is_available;

  if v_valid is distinct from true then
    raise exception 'Choose between 1 and 50 of each item';
  end if;
  if v_found <> v_wanted then
    raise exception 'Some items are no longer available. Refresh your cart.';
  end if;
  if v_subtotal < 100 then
    raise exception 'Minimum order is ৳100';
  end if;
  v_total := v_subtotal + v_fee;

  update wallets set balance = balance - v_total
  where user_id = v_user and balance >= v_total;
  if not found then
    raise exception 'Insufficient balance. You need ৳%', v_total;
  end if;

  insert into orders (
    customer_id, restaurant_id, subtotal, delivery_fee, total_amount,
    delivery_address_text, delivery_lat, delivery_lng, special_instructions, status
  ) values (
    v_user, p_restaurant_id, v_subtotal, v_fee, v_total,
    trim(p_address), p_lat, p_lng, nullif(trim(p_instructions), ''), 'paid'
  ) returning id into v_order;

  insert into order_items (order_id, menu_item_id, name, price, quantity)
  select v_order, l.id, l.name, l.price, l.quantity
  from jsonb_to_recordset(v_lines) as l(id uuid, name text, price numeric, quantity int);

  insert into transactions (order_id, amount, payment_method, status)
  values (v_order, v_total, 'wallet', 'held');

  return v_order;
end;
$$ language plpgsql security definer set search_path = public;


-- A restaurant moves its own order one step at a time: paid → accepted → preparing → ready.
create or replace function advance_order(p_order_id uuid, p_status order_status)
returns void as $$
begin
  update orders o set status = p_status
  from restaurants r
  where o.id = p_order_id
    and r.id = o.restaurant_id
    and r.owner_id = auth.uid()
    and (o.status, p_status) in (
      ('paid', 'accepted'), ('accepted', 'preparing'), ('preparing', 'ready_for_pickup')
    );
  if not found then
    raise exception 'This order cannot move to that step';
  end if;
end;
$$ language plpgsql security definer set search_path = public;


-- The first rider to ask gets the order; everyone after that is told it is taken.
create or replace function accept_delivery(p_order_id uuid)
returns void as $$
begin
  if not exists (
    select 1 from profiles
    where id = auth.uid() and role = 'rider' and is_approved and is_active and not is_suspended
  ) then
    raise exception 'Only an approved rider can take deliveries';
  end if;
  update orders
  set rider_id = auth.uid(), status = 'out_for_delivery', accepted_at = now()
  where id = p_order_id and rider_id is null and status = 'ready_for_pickup';
  if not found then
    raise exception 'Another rider already took this order';
  end if;
end;
$$ language plpgsql security definer set search_path = public;


-- Marks the order delivered and splits the money. The status check makes a second call fail,
-- so nobody can be paid twice.
create or replace function complete_delivery(p_order_id uuid)
returns void as $$
declare
  v_order   orders%rowtype;
  v_owner   uuid;
  v_tx      uuid;
  v_food    numeric(10,2);
  v_ride    numeric(10,2);
begin
  update orders set status = 'delivered', delivered_at = now()
  where id = p_order_id and rider_id = auth.uid() and status = 'out_for_delivery'
  returning * into v_order;
  if not found then
    raise exception 'Order is not out for delivery';
  end if;

  update transactions set status = 'released', released_at = now()
  where order_id = p_order_id and status = 'held'
  returning id into v_tx;
  if not found then
    raise exception 'Payment for this order was not found';
  end if;

  select owner_id into v_owner from restaurants where id = v_order.restaurant_id;
  v_food := round(v_order.subtotal * 0.15, 2);
  v_ride := round(v_order.delivery_fee * 0.10, 2);

  insert into payouts
    (transaction_id, recipient_id, recipient_type, gross_amount, platform_cut, net_amount)
  values
    (v_tx, v_owner, 'restaurant', v_order.subtotal, v_food, v_order.subtotal - v_food),
    (v_tx, auth.uid(), 'rider', v_order.delivery_fee, v_ride, v_order.delivery_fee - v_ride);

  insert into platform_earnings (transaction_id, order_commission, delivery_commission, total)
  values (v_tx, v_food, v_ride, v_food + v_ride);
end;
$$ language plpgsql security definer set search_path = public;


-- Mock top-up. "between" also refuses NaN, which would otherwise pass "balance >= 0".
create or replace function top_up_wallet(p_amount numeric, p_card_last4 text)
returns void as $$
begin
  if p_amount is null or p_amount not between 100 and 100000 then
    raise exception 'Top up between ৳100 and ৳100,000';
  end if;
  update wallets set balance = balance + round(p_amount, 2) where user_id = auth.uid();
  if not found then
    raise exception 'Wallet not found';
  end if;
  insert into wallet_topups (user_id, amount, card_last4)
  values (auth.uid(), round(p_amount, 2), right(p_card_last4, 4));
end;
$$ language plpgsql security definer set search_path = public;


-- Mock withdrawal of payouts. Locking the wallet row makes simultaneous requests queue up, so
-- two of them cannot both spend the same balance.
create or replace function request_cashout(
  p_amount numeric, p_card_last4 text, p_card_holder text
) returns void as $$
declare
  v_role      user_role;
  v_available numeric;
begin
  select role into v_role from profiles
  where id = auth.uid() and is_active and not is_suspended;
  if v_role is null or v_role not in ('rider', 'restaurant_owner') then
    raise exception 'Only riders and restaurant owners can cash out';
  end if;
  perform 1 from wallets where user_id = auth.uid() for update;

  select coalesce((select sum(net_amount) from payouts  where recipient_id = auth.uid()), 0)
       - coalesce((select sum(amount)     from cashouts where recipient_id = auth.uid()), 0)
    into v_available;
  if p_amount is null or p_amount not between 100 and 10000000 then
    raise exception 'Minimum cashout is ৳100';
  end if;
  if p_amount > v_available then
    raise exception 'Insufficient balance. Available: ৳%', v_available;
  end if;

  insert into cashouts (recipient_id, recipient_type, amount, card_last4, card_holder)
  values (auth.uid(), v_role::text, round(p_amount, 2), right(p_card_last4, 4), trim(p_card_holder));
end;
$$ language plpgsql security definer set search_path = public;


-- Only signed-in users may call these.
revoke execute on function
  place_order(uuid, jsonb, text, double precision, double precision, text),
  advance_order(uuid, order_status), accept_delivery(uuid), complete_delivery(uuid),
  top_up_wallet(numeric, text), request_cashout(numeric, text, text)
from public, anon;
grant execute on function
  place_order(uuid, jsonb, text, double precision, double precision, text),
  advance_order(uuid, order_status), accept_delivery(uuid), complete_delivery(uuid),
  top_up_wallet(numeric, text), request_cashout(numeric, text, text)
to authenticated;


-- ============================================================
-- 10. PAYOUT SUMMARY VIEW
-- For reports: how each delivered order was split. Uses the caller's own row access.
-- ============================================================
create or replace view payout_summary with (security_invoker = true) as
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
-- 11. SEED — Admin account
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
--          cashouts, reports, reviews, rider_locations
-- Enums:   user_role, order_status, payment_status,
--          report_reason, report_status, target_type,
--          reporter_type, payout_recipient_type
-- Triggers: handle_new_user, check_report_threshold,
--           update_restaurant_rating, check_rider_availability,
--           touch_wallet_timestamp, guard_profile_fields,
--           guard_restaurant_fields
-- Functions: is_admin, place_order, advance_order, accept_delivery,
--           complete_delivery, top_up_wallet, request_cashout
-- ============================================================
