import { createServer } from "node:http";
import { readFile, stat, appendFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve("dist");
const port = Number(process.env.LUBO_PORT || 4321);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".pfb": "application/octet-stream",
  ".bcmap": "application/octet-stream",
};
const headersText = await readFile(resolve(root, "_headers"), "utf8");
const headers = Object.fromEntries(
  headersText
    .split("\n")
    .filter((line) => /^\s+[^:]+:/.test(line))
    .map((line) => {
      const cut = line.indexOf(":");
      return [line.slice(0, cut).trim(), line.slice(cut + 1).trim()];
    }),
);
createServer(async (request, response) => {
  if (process.env.LUBO_AUDIT_PATH)
    await appendFile(
      process.env.LUBO_AUDIT_PATH,
      JSON.stringify({
        method: request.method,
        path: request.url,
        contentLength: request.headers["content-length"] || "0",
      }) + "\n",
    );
  for (const [name, value] of Object.entries(headers))
    response.setHeader(name, value);
  response.setHeader("Cache-Control", "no-cache");
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405);
    response.end("Static files only.");
    return;
  }
  try {
    const path = resolve(
      root,
      "." +
        decodeURIComponent(new URL(request.url, "http://localhost").pathname),
    );
    if (path !== root && !path.startsWith(root + sep)) {
      response.writeHead(403);
      response.end();
      return;
    }
    const info = await stat(path);
    const file = info.isDirectory() ? resolve(path, "index.html") : path;
    const body = await readFile(file);
    response.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    response.setHeader("Content-Length", body.length);
    response.writeHead(200);
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.writeHead(404);
    response.end(await readFile(resolve(root, "404.html")));
  }
}).listen(port, "127.0.0.1", () =>
  console.log(`Lubo preview http://127.0.0.1:${port}`),
);
