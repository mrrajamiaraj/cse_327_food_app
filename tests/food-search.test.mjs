import assert from "node:assert/strict";
import { test } from "node:test";
import { renderHook, wait } from "./browser.mjs";
import { useFoodSearch } from "../src/hooks/useFoodSearch.ts";

/** Answers each search after its own delay, whatever order they were asked in. */
function answer(delays) {
  const asked = [];
  globalThis.fetch = async (url) => {
    const query = new URL(url, "http://localhost").searchParams.get("q");
    asked.push(query);
    await new Promise((done) => setTimeout(done, delays[query] ?? 0));
    return { json: async () => ({ results: [`${query} result`] }) };
  };
  return asked;
}

test("a slow reply to an old search never replaces the current one", async () => {
  answer({ bi: 80, biryani: 5 });
  const { seen, render, close } = await renderHook(useFoodSearch, "bi", true, 1);
  await wait(20);
  await render("biryani", true, 1);
  await wait(120);
  assert.deepEqual(seen.current, { results: ["biryani result"], searching: false });
  assert.ok(seen.all.every(({ results }) => !results.includes("bi result")));
  await close();
});

test("it says it is searching from the first key, not after the pause", async () => {
  answer({ kacchi: 5 });
  const { seen, close } = await renderHook(useFoodSearch, "kacchi", true, 20);
  assert.deepEqual(seen.all[0], { results: [], searching: true });
  await wait(60);
  assert.equal(seen.current.searching, false);
  await close();
});

test("only the last of several quick keys is sent to the server", async () => {
  const asked = answer({});
  const { render, close } = await renderHook(useFoodSearch, "pi", true, 25);
  await render("piz", true, 25);
  await render("pizza", true, 25);
  await wait(60);
  assert.deepEqual(asked, ["pizza"]);
  await close();
});

test("it stays quiet when a restaurant already matches or the search is one letter", async () => {
  const asked = answer({});
  const { seen, render, close } = await renderHook(useFoodSearch, "pizza", false, 1);
  await render("p", true, 1);
  await wait(20);
  assert.deepEqual(asked, []);
  assert.deepEqual(seen.current, { results: [], searching: false });
  await close();
});

test("a failed search ends instead of searching forever", async () => {
  globalThis.fetch = async () => { throw new TypeError("offline"); };
  const { seen, close } = await renderHook(useFoodSearch, "pizza", true, 1);
  await wait(20);
  assert.deepEqual(seen.current, { results: [], searching: false });
  await close();
});
