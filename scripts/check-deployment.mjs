import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const config = JSON.parse(await readFile("vercel.json", "utf8"));
const source = await readFile("public/_headers", "utf8");
const deployedHeaders = config.headers.find((rule) => rule.source === "/(.*)");
assert.ok(deployedHeaders, "Vercel must apply security headers to every route");
for (const line of source.split("\n")) {
  if (!line.startsWith("  ") || !line.includes(":")) continue;
  const separator = line.indexOf(":");
  const key = line.slice(0, separator).trim();
  const value = line.slice(separator + 1).trim();
  assert.equal(
    deployedHeaders.headers.find((header) => header.key === key)?.value,
    value,
    `Vercel ${key} must match the local privacy/security policy`,
  );
}
for (const path of ["/sw.js", "/offline-assets.json"]) {
  assert.match(
    config.headers
      .find((rule) => rule.source === path)
      ?.headers.find((header) => header.key === "Cache-Control")?.value || "",
    /no-store/,
    `${path} must not retain a stale update manifest`,
  );
}
assert.equal(config.outputDirectory, "dist");
assert.equal(config.framework, "astro");
console.log(
  "Vercel security headers, update cache policy and static output verified.",
);
