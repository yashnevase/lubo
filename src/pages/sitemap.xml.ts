import type { APIRoute } from "astro";
import { tools } from "../lib/catalog";
export const GET: APIRoute = ({ site }) => {
  const routes = [
    "/",
    "/about/",
    "/privacy/",
    "/licenses/",
    ...tools.map((tool) => `/tools/${tool.id}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((path) => `<url><loc>${new URL(path, site)}</loc></url>`).join("")}</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
