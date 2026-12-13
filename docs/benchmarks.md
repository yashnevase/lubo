# Benchmark and compatibility protocol

Research date 13 December 2026. This is the benchmark protocol for the full product. Initial Node regression timings, browser smoke observations, emitted startup sizes and privacy request logs now exist in [release verification](release-verification.md). The repeated device/performance matrix below remains pending. Smoke observations are distinct from completed performance benchmarks.

## Available environment

Read-only inspection found an ARM64 Mac with model identifier Mac16,12 and 16 GiB physical memory. Node is v24.11.0 and npm is 11.6.1. Browser versions, thermal conditions, free memory, and hardware acceleration availability have not been recorded. This hardware inventory establishes an available desktop host, without representing Android or iOS performance.

## Device matrix

| Tier | Required evidence |
| --- | --- |
| Available ARM Mac | Chrome, Safari, Firefox, and Edge versions, capability checks, cold/warm measurements |
| Modest Windows laptop | Chrome/Edge and Firefox, constrained-memory cases |
| Android phone with limited RAM | Real Chrome device, touch/download behavior, backgrounding and thermal behavior |
| iPhone/iPad | Real Safari device, canvas/worker/storage behavior and download flow |

Emulation supports layout and throttling checks but does not substitute for mobile memory or GPU testing. Missing devices remain an explicit verification gap. Do not invent measurements or request private files to populate the corpus.

## Measurements

Record fixture identifier, input/output bytes, decoded dimensions or page/cell counts, exact parameters, engine version, browser/OS, device, capabilities, network profile, download bytes, initialization time, processing time, cancellation time, main-thread responsiveness, observed memory, and output-quality findings. Separate cold asset load, warm cache, and warm initialized runtime. Run at least three equivalent trials and retain individual values plus the median. Record unsupported or failed runs as outcomes.

Browser memory metrics have uneven coverage and may omit GPU allocations or WASM memory. Use available browser and operating-system observations with their method named. Estimates remain estimates. Do not present a JavaScript heap sample as total application memory.

## Proposed corpus and admission checks

| Experiment | Harmless fixtures | Admission conditions |
| --- | --- | --- |
| Native versus codec image export | Small graphics, 12 MP photos, transparency, EXIF orientation, colour profiles, high-contrast text | Correct orientation and alpha, verified dimensions/MIME, inspected quality, bounded memory |
| Exact-output preparation | 600 by 600 JPEG, 100 KiB upper bound, crop and pad variants | Actual decoded size and dimensions pass, quality floor honored, impossible constraints explained |
| Large-image behavior | Progressively increasing decoded pixel counts | Establish a safe supported threshold per tested tier, fail before crash where possible |
| Batch image export | 1, 10, and 30 mixed supported images | Bounded concurrency, useful cancellation, successful items preserved after one failure |
| PDF organization | 2, 20, and 100 pages, forms, annotations, links, embedded fonts | Page order/content correct, promised structures preserved, source intact |
| PDF compression | Text/vector, scanned, and mixed PDFs | Report savings and preserved/lost structures, never replace original with larger output silently |
| Table-to-PDF | 100, 1,000, and 10,000 rows, narrow/wide sheets, long cells, merged cells, cached/missing formula values | Repeated headers/identifiers, no missing cells, readable minimum font, deliberate horizontal pagination |
| Office visual export | Multi-page DOCX and PPTX with tables, charts, fonts, headers, footnotes | Compare to consented reference renders, publish a bounded support contract |
| OCR | Clean 300 DPI scan, skewed photo, small text, low contrast, multi-column page | Measure character/word errors and reading order, compare against fixture transcription |
| Background removal | Portrait/hair, products, clutter, transparent object, fine edges | Inspect alpha edges, compare models, report initial download and total memory |
| Archives | Many small entries, large single entry, encrypted ZIP, corrupt/truncated archive, expansion stress | Correct contents/hashes, expansion limits, password errors, safe filenames, bounded resource use |
| Optional local LLM | Small extraction, rewrite, and summary fixtures | Useful quality, model download disclosed, adequate token rate and context fit on eligible devices |
| Image generation | Fixed model revision, seed, resolution, and step count | Cold/warm total latency and memory recorded, output quality reviewed, device eligibility explicit |
| PWA readiness | Online initialization, cached offline use, missing/evicted assets, app update | Accurate readiness status, offline tools work, update leaves active job intact |
| Future extension | Standard input, custom uploader, iframe, immediate-upload form | Local preparation stays local, attachment is explicit, site-specific failures have save fallback |

Fixture sizes are probe points, rather than promised public limits. Introduce artificial memory pressure only within bounded tests. Stop or downscope cases that repeatedly crash the browser or make the device unusable.

## Initial release decisions

Reliable native image operations, PDF page tasks, spreadsheet data cleanup, generated readable tables, and ZIP are the primary validation targets. AI, faithful Office rendering, additional codecs, and desktop/extension integration remain conditional. A model does not enter the standard download path simply because one high-end machine runs it.

## Benchmark result template

For each experiment, record the date, implementation commit, fixture hashes, exact versions, device/browser facts, parameters, network/cache state, timings, memory method, output checks, failures, interpretation, and recommended supported limits. Add evidence files only when experiments actually run. Keep user documents and secrets out of committed evidence.
