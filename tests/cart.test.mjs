import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import "./browser.mjs";
import { addToCart, CART_KEY, cartTotals, clearCart, getCart, setQty, subscribeToStored } from "../src/lib/cart.ts";

const item = (id, restaurantId = "r1", price = 100) =>
  ({ id, name: id, price, restaurantId, restaurantName: restaurantId });

beforeEach(() => localStorage.clear());

test("adding the same item twice raises its quantity", () => {
  addToCart(item("biryani"));
  addToCart(item("biryani"));
  assert.equal(getCart().items.biryani.qty, 2);
  assert.deepEqual(cartTotals(getCart().items), { subtotal: 200, deliveryFee: 40, total: 240 });
});

test("an order never mixes two restaurants", () => {
  addToCart(item("biryani", "r1"));
  addToCart(item("pizza", "r2"));
  assert.equal(getCart().restaurantId, "r2");
  assert.deepEqual(Object.keys(getCart().items), ["pizza"]);
});

test("removing the last item also forgets the restaurant", () => {
  addToCart(item("biryani"));
  setQty("biryani", 0);
  assert.deepEqual(getCart(), { items: {}, restaurantId: null });
});

test("changing an item that another tab already removed does nothing", () => {
  // Regression: this used to store an item with a quantity but no name or price.
  addToCart(item("biryani"));
  setQty("pizza", 3);
  assert.deepEqual(Object.keys(getCart().items), ["biryani"]);
});

test("damaged storage counts as an empty cart", () => {
  localStorage.setItem(CART_KEY, "{not json");
  assert.deepEqual(getCart(), { items: {}, restaurantId: null });
});

test("every change is announced until the listener leaves", () => {
  let heard = 0;
  const leave = subscribeToStored(() => heard++);
  addToCart(item("biryani"));
  clearCart();
  leave();
  clearCart();
  assert.equal(heard, 2);
});
