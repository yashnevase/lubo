import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const source = await readFile("dist/sw.js", "utf8");
const manifest = JSON.parse(await readFile("dist/offline-assets.json", "utf8"));

async function prepare(stall = false) {
  const handlers = {};
  const messages = [];
  const saved = new Map();
  let aborted = false;
  const cache = {
    match: async (path) => saved.get(path)?.clone(),
    put: async (path, response) => {
      const bytes = await response.arrayBuffer();
      saved.set(path, new Response(bytes));
    },
  };
  runInNewContext(source, {
    self: {
      addEventListener: (type, callback) => {
        handlers[type] = callback;
      },
    },
    caches: { open: async () => cache },
    AbortController,
    // Exercise the generated timeout path with the same abort semantics,
    // shortening the 20-second wall-clock budget for this protocol check.
    setTimeout: (callback, delay) => setTimeout(callback, Math.min(delay, 20)),
    clearTimeout,
    fetch: async (path, options) => {
      if (path === "/offline-assets.json") {
        return new Response(
          JSON.stringify({ ...manifest, assets: ["/first", "/second"] }),
        );
      }
      if (stall) {
        return new Promise((_, reject) => {
          options.signal.addEventListener(
            "abort",
            () => {
              aborted = true;
              reject(new Error("Simulated stalled download"));
            },
            { once: true },
          );
        });
      }
      return new Response(path);
    },
  });
  let pending;
  handlers.message({
    data: { type: "prepare" },
    ports: [{ postMessage: (value) => messages.push(value) }],
    waitUntil: (promise) => {
      pending = promise;
    },
  });
  await pending;
  return { messages, saved, aborted };
}

const successful = await prepare();
assert.equal(successful.saved.size, 2);
assert.ok(successful.messages.some((message) => message.type === "progress"));
assert.match(successful.messages.at(-1).message, /^Ready offline\./);
const stalled = await prepare(true);
assert.equal(stalled.aborted, true);
assert.equal(stalled.saved.size, 0);
assert.match(
  stalled.messages.at(-1).message,
  /^Could not prepare every tool\./,
);
assert.ok(
  !stalled.messages.some((message) =>
    message.message.startsWith("Ready offline."),
  ),
);
console.log(
  "Generated offline worker protocol verified: progress, completion and stalled-download failure.",
);
