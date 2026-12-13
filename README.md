# Lubo by NoDoc

Lubo is a browser-local toolkit for everyday image, PDF, spreadsheet and archive tasks. Its first local release contains 27 tool routes with shared worker processing, previews, cancellation, downloads, and compatible operation chains.

Live site: [lubo-eight.vercel.app](https://lubo-eight.vercel.app/)

## Current status

Implementation dated 13 December 2026. The local release builds successfully and has automated output tests. Browser smoke checks and responsive inspection ran during development. The original browser repetition covered 24 tool routes; the three new PDF routes have separate export checks, including ZIP extraction with independently matched output hashes. Keyboard discovery, Enter submission, result chaining and file-list focus were checked. Spoken screen-reader verification and the broader device/resource matrix remain incomplete. Public production readiness and cross-device acceptance remain unproven. See [release verification](docs/release-verification.md) for exact evidence and remaining gates.

## Run locally

Use Node 24.11 or newer within a supported Node release and npm 12.2.3 (the clean-install CI version). Install from the lockfile with `npm ci --ignore-scripts`. Run `npm run dev` for development. Run `npm run check`, `npm test`, `npm run build`, and `python3 scripts/check-static.py` for verification. Start the production build with `npm run preview` and open `http://127.0.0.1:4321`. Set `LUBO_PORT` to choose another port.

`dist/` is the static deployment output. Serve over HTTP on localhost or HTTPS. Opening `index.html` directly from disk cannot run module workers and the service worker reliably. The preview server applies the same security headers as `public/_headers`.

The application has no processing backend. Node is used for development, building and optional local static serving. A normal hosted visitor needs only a supported browser. The complete original planning catalogue remains a roadmap, distinct from implemented tools.

## Deploy to Vercel

Import [yashnevase/lubo](https://github.com/yashnevase/lubo) as a new Vercel project. Use the repository root, Astro preset, Node 24.x and the settings in `vercel.json`. The build runs type checking, tests and the complete asset/notices/offline pipeline, then publishes `dist/`. No Vercel adapter or processing server is needed.

Set `SITE_URL` to the final HTTPS origin if using a custom domain. Otherwise the build uses Vercel's production-domain environment variable. Local builds use localhost. Keep system environment variables enabled in Vercel. No secrets or file-processing API keys are required.

Security headers are defined explicitly in `vercel.json`. The build checks their parity with the local server policy. Service-worker and offline-manifest responses require fresh network validation. Vercel's browser toolbar or injected analytics can be blocked by the site's content security policy; they are not required by Lubo.

After deploying, follow [the deployment verification steps](docs/vercel-deployment.md). The first deployment is a reviewable release with the limitations recorded in [the release audit](docs/release-audit.md).

## Release limits

Image processing accepts static JPEG, PNG and WebP. Images are checked before decoding and capped at 32 million pixels, 20 MiB each and 30 images per batch. Images-to-PDF uses a 24-megapixel per-image cap. General jobs accept at most 300 files and 100 MiB of inputs. Generated output is bounded at 1,000 files or 200 MiB.

Table PDF export supports Latin-1 text and rebuilds readable tables from values. Workbook styling, charts and formula recalculation are excluded. XLSX preflight limits expanded data to 30 MiB total and 16 MiB per internal file, with later table limits of 10,000 rows, 100 columns and 250,000 cells. Large styled workbook parsing can still use substantial memory below these limits.

PDF image export/compression accepts up to 50 pages. Image-based compression removes interactive and selectable content when it produces a smaller rebuilt file. Otherwise the exact original is retained. Other PDF edits can invalidate signatures and affect forms/bookmarks, so inspect exported documents. Encrypted PDFs and password-protected ZIP extraction are excluded.

Background removal, OCR, creative design, broader Office formats, AI, companions and video remain planned expansions.

Expansion now adds favourites/recent tools, bounded original-image previews, dimension presets, PDF reorder/reverse, page numbering and standard metadata removal. Metadata removal is not redaction. See the [expanded delivery plan](docs/next-release-plan.md).

## Read the plan

| Document | Purpose |
| --- | --- |
| [Architecture](docs/architecture.md) | Product experience, shared engine, host boundaries, and decision record |
| [Feature catalogue](docs/features.md) | Features, implementation choices, phases, and acceptance conditions |
| [Delivery plan](docs/delivery-plan.md) | Milestones, responsibilities, quality gates, and definition of done |
| [Benchmark plan](docs/benchmarks.md) | Test corpus, device matrix, measurements, and unresolved feasibility questions |
| [Processing research](docs/research/processing.md) | Native APIs, libraries, WASM, AI, and conversion limits |
| [Companion research](docs/research/companions.md) | Extension, PWA, floating windows, and desktop constraints |
| [Dependency research](docs/research/dependencies.md) | License evidence, representative dependency chains, and audit gaps |
| [Agent instructions](AGENTS.md) | Workspace boundaries and implementation workflow |
| [Release verification](docs/release-verification.md) | Actual checks, limitations and release gates |

## Product commitments

- Selected files, filenames, extracted content, previews, and outputs stay on the device during Lubo processing.
- Processing has a common interface, useful previews, cancellation, understandable errors, and a verified output download.
- Files stay in temporary working memory by default. Saving a project or draft is an explicit user action.
- Tool engines and optional models download when needed. Offline readiness is shown per tool.
- A tool becomes available only after its output, privacy, compatibility, and resource behavior have been checked.

The default scope excludes video until later, and excludes the previously suggested Aadhaar-specific and language-specific product positioning. Advertising and monetization are undecided. Candidate dependencies should support future flexibility wherever practical.

## Workspace inventory

The initial inventory contained no source, assets, package manifest, lockfile, Git metadata, or existing local agent instructions. Reusable Lubo code is therefore absent. Earlier read-only review of NoDoc identified a desktop application with a Python sidecar and a separate marketing website. Browser processing requires its own engine architecture.

All planning artifacts in this task belong to this folder. NoDoc and NoDoc Web are outside the change boundary.
