// Runs schema.sql on an in-memory Postgres and calls it the way the app does: as a signed-in
// user, with row level security on.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CUSTOMER = id(1), OTHER = id(2), OWNER = id(3), RIDER = id(4), RIDER2 = id(5), ADMIN = id(6);
const SHOP = id(10), SHOP2 = id(11);
const BIRYANI = id(20), DRINK = id(21), SOLD_OUT = id(22), ELSEWHERE = id(23);

let db;

// The parts of Supabase the schema relies on.
const SUPABASE = `
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

async function as(user, sql, params = []) {
  await db.exec(`set role ${user ? "authenticated" : "anon"}; set request.jwt.sub = '${user ?? ""}'`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec("reset role; reset request.jwt.sub");
  }
}
const root = async (sql, params) => (await db.query(sql, params)).rows;
const balance = async (user) => Number((await root("select balance from wallets where user_id = $1", [user]))[0].balance);

const order = (user, items, shop = SHOP) =>
  as(user, "select place_order($1, $2, 'House 1, Dhaka') as id", [shop, JSON.stringify(items)]).then((r) => r[0].id);
const line = (menu_item_id, quantity, extra = {}) => ({ menu_item_id, quantity, ...extra });

async function orderReadyForPickup() {
  const orderId = await order(CUSTOMER, [line(BIRYANI, 2)]);
  for (const step of ["accepted", "preparing", "ready_for_pickup"])
    await as(OWNER, "select advance_order($1, $2)", [orderId, step]);
  return orderId;
}

async function deliveredOrder() {
  await root("update wallets set balance = 1000 where user_id = $1", [CUSTOMER]);
  const orderId = await orderReadyForPickup();
  await as(RIDER, "select accept_delivery($1)", [orderId]);
  await as(RIDER, "select complete_delivery($1)", [orderId]);
  return orderId;
}

const report = (from, orderId, reporterType, target, targetType, extra = {}) => {
  const row = { order_id: orderId, reporter_id: from, reporter_type: reporterType,
    target_id: target, target_type: targetType, reason: "other", ...extra };
  const keys = Object.keys(row);
  return as(from, `insert into reports (${keys}) values (${keys.map((_, i) => `$${i + 1}`)})`, Object.values(row));
};
const suspended = async (user) =>
  (await root("select is_suspended from profiles where id = $1", [user]))[0].is_suspended;

before(async () => {
  db = new PGlite();
  await db.exec(SUPABASE);
  await db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8")
    .replace('create extension if not exists "uuid-ossp";', "")); // built in on Supabase
});

beforeEach(async () => {
  await db.exec("truncate auth.users cascade");
  const people = [[CUSTOMER, "customer"], [OTHER, "customer"], [OWNER, "restaurant_owner"],
    [RIDER, "rider"], [RIDER2, "rider"], [ADMIN, "customer"]];
  for (const [user, role] of people)
    await root("insert into auth.users values ($1, $2)", [user, { role, full_name: role }]);
  await db.exec(`
    update profiles set is_approved = true;
    update profiles set role = 'admin' where id = '${ADMIN}';
    update wallets set balance = 1000 where user_id = '${CUSTOMER}';
    insert into restaurants (id, owner_id, name, address, lat, lng, is_approved) values
      ('${SHOP}', '${OWNER}', 'Kacchi House', 'Dhaka', 23.8, 90.4, true),
      ('${SHOP2}', '${OWNER}', 'Second Shop', 'Dhaka', 23.8, 90.4, true);
    insert into menu_items (id, restaurant_id, name, price, is_available) values
      ('${BIRYANI}', '${SHOP}', 'Kacchi biryani', 250, true),
      ('${DRINK}', '${SHOP}', 'Borhani', 49.50, true),
      ('${SOLD_OUT}', '${SHOP}', 'Tehari', 200, false),
      ('${ELSEWHERE}', '${SHOP2}', 'Burger', 200, true);`);
});

test("prices come from the menu, whatever the browser sends", async () => {
  const orderId = await order(CUSTOMER, [line(BIRYANI, 2, { price: 1, name: "Free food" }), line(DRINK, 1)]);
  const [saved] = await root("select subtotal, total_amount, status from orders where id = $1", [orderId]);
  assert.deepEqual([Number(saved.subtotal), Number(saved.total_amount), saved.status], [549.5, 589.5, "paid"]);
  const items = await root("select name, price from order_items where order_id = $1 order by price", [orderId]);
  assert.deepEqual(items.map((i) => [i.name, Number(i.price)]), [["Borhani", 49.5], ["Kacchi biryani", 250]]);
  assert.equal(await balance(CUSTOMER), 410.5);
});

for (const [name, items, message] of [
  ["a negative quantity", [line(BIRYANI, 3), line(DRINK, -2)], /between 1 and 50/],
  ["a zero quantity", [line(BIRYANI, 0)], /between 1 and 50/],
  ["a missing quantity", [{ menu_item_id: BIRYANI }], /between 1 and 50/],
  ["an item that is sold out", [line(BIRYANI, 1), line(SOLD_OUT, 1)], /no longer available/],
  ["an item from another restaurant", [line(BIRYANI, 1), line(ELSEWHERE, 1)], /no longer available/],
  ["less than the minimum", [line(DRINK, 2)], /Minimum order/],
  ["more than the balance", [line(BIRYANI, 5)], /Insufficient balance/],
  ["an empty cart", [], /Cart is empty/],
])
  test(`an order with ${name} is refused and costs nothing`, async () => {
    await assert.rejects(order(CUSTOMER, items), message);
    assert.equal(await balance(CUSTOMER), 1000);
    assert.equal((await root("select 1 from orders")).length, 0);
  });

test("a closed restaurant takes no orders", async () => {
  await root("update restaurants set is_open = false where id = $1", [SHOP]);
  await assert.rejects(order(CUSTOMER, [line(BIRYANI, 1)]), /not taking orders/);
});

test("an order moves forward one step at a time, only by its restaurant", async () => {
  const orderId = await order(CUSTOMER, [line(BIRYANI, 1)]);
  await assert.rejects(as(OWNER, "select advance_order($1, 'ready_for_pickup')", [orderId]), /cannot move/);
  await assert.rejects(as(OTHER, "select advance_order($1, 'accepted')", [orderId]), /cannot move/);
  await as(OWNER, "select advance_order($1, 'accepted')", [orderId]);
  await assert.rejects(as(OWNER, "select advance_order($1, 'delivered')", [orderId]), /cannot move/);
});

test("only one rider gets the order, and the split adds up", async () => {
  const orderId = await orderReadyForPickup();
  await as(RIDER, "select accept_delivery($1)", [orderId]);
  await assert.rejects(as(RIDER2, "select accept_delivery($1)", [orderId]), /already took/);
  await assert.rejects(as(RIDER2, "select complete_delivery($1)", [orderId]), /not out for delivery/);
  await as(RIDER, "select complete_delivery($1)", [orderId]);

  const payouts = await root("select recipient_type, net_amount from payouts order by recipient_type");
  assert.deepEqual(payouts.map((p) => [p.recipient_type, Number(p.net_amount)]), [["restaurant", 425], ["rider", 36]]);
  assert.equal(Number((await root("select total from platform_earnings"))[0].total), 79);

  await assert.rejects(as(RIDER, "select complete_delivery($1)", [orderId]), /not out for delivery/);
  await assert.rejects(as(OWNER, "select advance_order($1, 'preparing')", [orderId]), /cannot move/);
  assert.equal((await root("select 1 from payouts")).length, 2, "nobody is paid twice");
});

test("cash-outs stop at what was earned", async () => {
  const orderId = await orderReadyForPickup();
  await as(RIDER, "select accept_delivery($1)", [orderId]);
  await as(RIDER, "select complete_delivery($1)", [orderId]);
  await as(OWNER, "select request_cashout(400, '4242', 'Owner')");
  await assert.rejects(as(OWNER, "select request_cashout(100, '4242', 'Owner')"), /Available: ৳25/);
  await assert.rejects(as(RIDER, "select request_cashout(100, '4242', 'Rider')"), /Available: ৳36/);
  await assert.rejects(as(CUSTOMER, "select request_cashout(100, '4242', 'C')"), /Only riders/);
});

test("top-ups accept sensible amounts only", async () => {
  await as(CUSTOMER, "select top_up_wallet(150.255, '1111222233334444')");
  assert.equal(await balance(CUSTOMER), 1150.26);
  const [log] = await root("select card_last4 from wallet_topups");
  assert.equal(log.card_last4, "4444");
  for (const bad of ["99", "-500", "'NaN'", "'Infinity'", "null"])
    await assert.rejects(as(CUSTOMER, `select top_up_wallet(${bad}::numeric, '4444')`), /between/);
});

test("nobody can edit balances, orders or payouts directly", async () => {
  const orderId = await order(CUSTOMER, [line(BIRYANI, 1)]);
  await as(CUSTOMER, "update wallets set balance = 999999");
  await as(OWNER, "update orders set status = 'delivered', subtotal = 9999 where id = $1", [orderId]);
  assert.equal(await balance(CUSTOMER), 710);
  assert.equal((await root("select status from orders"))[0].status, "paid");
  const [{ id: tx }] = await root("select id from transactions");
  await assert.rejects(as(OWNER, `insert into payouts (transaction_id, recipient_id, recipient_type, gross_amount,
    platform_cut, net_amount) values ('${tx}', '${OWNER}', 'restaurant', 1, 0, 1)`), /row-level security/);
});

test("users cannot promote, approve or unsuspend themselves", async () => {
  for (const change of ["role = 'admin'", "is_approved = false", "is_suspended = true", "admin_warning = 'x'"])
    await assert.rejects(as(CUSTOMER, `update profiles set ${change} where id = '${CUSTOMER}'`), /Only an admin/);
  await as(CUSTOMER, `update profiles set full_name = 'New Name', phone = '1' where id = '${CUSTOMER}'`);
  assert.equal((await root("select full_name from profiles where id = $1", [CUSTOMER]))[0].full_name, "New Name");
  await assert.rejects(as(OWNER, `update restaurants set avg_rating = 5 where id = '${SHOP}'`), /Only an admin/);
});

test("signing up as an admin gives a customer account", async () => {
  await root("insert into auth.users values ($1, $2)", [id(99), { role: "admin" }]);
  assert.equal((await root("select role from profiles where id = $1", [id(99)]))[0].role, "customer");
});

test("an admin can approve, warn and see everything they need", async () => {
  await order(CUSTOMER, [line(BIRYANI, 1)]);
  await as(ADMIN, `update profiles set is_suspended = true, admin_warning = 'Late' where id = '${RIDER}'`);
  assert.equal((await root("select is_suspended from profiles where id = $1", [RIDER]))[0].is_suspended, true);
  assert.equal((await as(ADMIN, "select 1 from orders")).length, 1);
  await as(RIDER, `update profiles set admin_warning = null where id = '${RIDER}'`); // dismissing it is allowed
});

test("five reports in a week still suspend an account", async () => {
  for (let n = 0; n < 5; n++) {
    assert.equal(await suspended(OWNER), false);
    await report(CUSTOMER, await deliveredOrder(), "customer", OWNER, "restaurant");
  }
  assert.equal(await suspended(OWNER), true);
});

test("reports an admin dismissed do not count towards a suspension", async () => {
  for (let n = 0; n < 4; n++) await report(CUSTOMER, await deliveredOrder(), "customer", OWNER, "restaurant");
  await as(ADMIN, "update reports set status = 'dismissed'");
  await report(CUSTOMER, await deliveredOrder(), "customer", OWNER, "restaurant");
  assert.equal(await suspended(OWNER), false);
});

test("a customer can report both the restaurant and the rider, once each", async () => {
  const orderId = await deliveredOrder();
  await report(CUSTOMER, orderId, "customer", OWNER, "restaurant");
  await report(CUSTOMER, orderId, "customer", RIDER, "rider");
  await report(OWNER, orderId, "restaurant", CUSTOMER, "customer");
  await assert.rejects(report(CUSTOMER, orderId, "customer", RIDER, "rider"), /duplicate key/);
});

test("nobody can report a person who was not on their finished order", async () => {
  const orderId = await deliveredOrder();
  for (const [why, ...args] of [
    ["a stranger to the order", CUSTOMER, orderId, "customer", ADMIN, "customer"],
    ["another rider", CUSTOMER, orderId, "customer", RIDER2, "rider"],
    ["someone else's order", OTHER, orderId, "customer", OWNER, "restaurant"],
    ["the wrong role", CUSTOMER, orderId, "restaurant", RIDER, "rider"],
    ["themselves", CUSTOMER, orderId, "customer", CUSTOMER, "customer"],
    ["already settled", CUSTOMER, orderId, "customer", OWNER, "restaurant", { status: "actioned" }],
  ]) await assert.rejects(report(...args), /row-level security/, why);
  await root("update wallets set balance = 1000 where user_id = $1", [CUSTOMER]);
  const open = await order(CUSTOMER, [line(BIRYANI, 1)]);
  await assert.rejects(report(CUSTOMER, open, "customer", OWNER, "restaurant"), /row-level security/);
});

const review = (from, orderId, shop = SHOP) =>
  as(from, "insert into reviews (order_id, customer_id, restaurant_id, rating) values ($1, $2, $3, 5)", [orderId, from, shop]);

test("a review needs the customer's own delivered order from that restaurant", async () => {
  const orderId = await deliveredOrder();
  await assert.rejects(review(OTHER, orderId), /row-level security/);
  await assert.rejects(review(CUSTOMER, orderId, SHOP2), /row-level security/);
  await root("update wallets set balance = 1000 where user_id = $1", [CUSTOMER]);
  await assert.rejects(review(CUSTOMER, await order(CUSTOMER, [line(BIRYANI, 1)])), /row-level security/);
  await review(CUSTOMER, orderId);
  assert.equal((await root("select total_reviews from restaurants where id = $1", [SHOP]))[0].total_reviews, 1);
});

test("a rider's location is visible only to the customer they are delivering to", async () => {
  await as(RIDER, `insert into rider_locations (rider_id, lat, lng) values ('${RIDER}', 23.8, 90.4)`);
  const seen = async (user) => (await as(user, "select 1 from rider_locations")).length;
  const orderId = await orderReadyForPickup();
  assert.equal(await seen(CUSTOMER), 0, "not before pickup");
  await as(RIDER, "select accept_delivery($1)", [orderId]);
  assert.deepEqual([await seen(CUSTOMER), await seen(OTHER), await seen(null)], [1, 0, 0]);
  await as(RIDER, "select complete_delivery($1)", [orderId]);
  assert.equal(await seen(CUSTOMER), 0, "not after delivery");
  assert.equal(await seen(RIDER), 1);
});

test("phone numbers and warnings are private, names are not", async () => {
  await root(`update profiles set phone = '01700000000', admin_warning = 'Late' where id = '${RIDER}'`);
  const phone = (user) => as(user, `select phone, admin_warning from profiles where id = '${RIDER}'`);
  assert.deepEqual([await phone(CUSTOMER), await phone(null)], [[], []]);
  assert.equal((await phone(RIDER))[0].phone, "01700000000");
  assert.equal((await phone(ADMIN))[0].phone, "01700000000");
  const [seen] = await as(CUSTOMER, `select * from public_profiles where id = '${RIDER}'`);
  assert.deepEqual(seen, { id: RIDER, full_name: "rider", avatar_url: null });
  await assert.rejects(as(CUSTOMER, "update public_profiles set full_name = 'x'"), /permission denied/);
  await assert.rejects(as(null, "select 1 from public_profiles"), /permission denied/);
});

test("signed-out visitors can call none of the money functions", async () => {
  await assert.rejects(as(null, "select top_up_wallet(500, '4444')"), /permission denied/);
  await assert.rejects(as(null, "select complete_delivery($1)", [id(1)]), /permission denied/);
});
