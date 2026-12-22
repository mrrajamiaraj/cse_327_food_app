import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_DELIVERY, placePin, typeAddress } from "../src/lib/deliveryPin.ts";

const GULSHAN = { lat: 23.7925, lng: 90.4078 };
const pinned = placePin(NO_DELIVERY, GULSHAN, "Road 5, Gulshan 1, Dhaka");

test("typing another address drops the pin for the old one", () => {
  assert.deepEqual(typeAddress(pinned, "Road 27, Dhanmondi, Dhaka"),
    { address: "Road 27, Dhanmondi, Dhaka", pin: null, pinnedFor: "" });
  assert.equal(typeAddress(pinned, "").pin, null);
});

test("adding a flat or floor keeps the pin", () => {
  const more = typeAddress(pinned, "Flat 4B,  road 5, Gulshan 1, Dhaka");
  assert.deepEqual([more.pin, more.address], [GULSHAN, "Flat 4B,  road 5, Gulshan 1, Dhaka"]);
});

test("a pin placed before any typing stays while the address is typed", () => {
  let d = placePin(NO_DELIVERY, GULSHAN);
  for (const text of ["R", "Road 5", "Road 5, Gulshan"]) d = typeAddress(d, text);
  assert.deepEqual([d.pin, d.address], [GULSHAN, "Road 5, Gulshan"]);
});

test("moving the pin ties it to the address on screen", () => {
  const moved = placePin(typeAddress(pinned, "Road 27, Dhanmondi"), { lat: 23.75, lng: 90.37 });
  assert.equal(moved.address, "Road 27, Dhanmondi");
  assert.equal(typeAddress(moved, "Road 5, Gulshan 1").pin, null);
});
