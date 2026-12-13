import { defineConfig } from "astro/config";
const deploymentHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export default defineConfig({
  site:
    process.env.SITE_URL ||
    (deploymentHost ? `https://${deploymentHost}` : "http://localhost:4321"),
  output: "static",
  build: { inlineStylesheets: "never" },
  vite: { build: { assetsInlineLimit: 0 }, worker: { format: "es" } },
});
