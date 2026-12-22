// A small stand-in browser for testing hooks and storage without starting the app.
import { JSDOM } from "jsdom";

const { window } = new JSDOM("<div id=root></div>", { url: "http://localhost" });
Object.assign(globalThis, {
  window, document: window.document, localStorage: window.localStorage, Event: window.Event,
  IS_REACT_ACT_ENVIRONMENT: true,
});

const { act, createElement } = await import("react");
const { createRoot } = await import("react-dom/client");

/** Runs a hook and hands back its latest value after every change. */
export async function renderHook(hook, ...first) {
  const seen = { all: [] };
  const Probe = ({ args }) => {
    seen.current = hook(...args);
    seen.all.push(seen.current);
    return null;
  };
  const root = createRoot(document.getElementById("root"));
  const render = (...args) => act(async () => root.render(createElement(Probe, { args })));
  await render(...first);
  return { seen, render, close: () => act(async () => root.unmount()) };
}

export const wait = (ms) => act(async () => new Promise((done) => setTimeout(done, ms)));
