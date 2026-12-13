# Architecture and decisions

Research date 13 December 2026. The selected core release now implements the static Astro shell, TypeScript workspace, worker engines, batch coordinator, result chaining, bounded formats and local offline assets described here. Remaining architecture items are recommendations for expansion. Measured verification and unresolved gates are recorded in [release verification](release-verification.md).

## Product model

One workspace holds selected files and generated revisions. Search and category pages help users enter it. Within a job, users can apply several compatible operations without selecting the original file again. Batch jobs use bounded concurrency. Changing to an incompatible tool offers a clear choice of the original or a compatible generated output.

Every tool follows select, configure, preview, process, inspect, download. Preview is optional for transformations that cannot provide a useful inexpensive preview. A preview must identify when it uses a reduced-resolution sample. Only a completed full-quality export is labeled ready to download.

On mobile, the preview and controls stack vertically. Touch targets, keyboard access, visible focus, labeled controls, reduced motion, and status announcements are baseline requirements. The design system defines typography, spacing, colour, focus, feedback, file lists, inspectors, and download states before tool-specific styling.

## Static pages and interactive workspace

Use Astro for static routes and layouts, plain CSS, and TypeScript compiled to browser JavaScript. Default to native DOM components. A framework island requires an identified state-management or editor-maintenance benefit and a measured bundle cost. Tool descriptions, limitations, examples, and links must exist in initial HTML. Astro components produce HTML without framework JavaScript by default. [Astro documentation](https://docs.astro.build/en/basics/astro-components/)

Search uses a small local index. Featured tools are editorial selections. Favorites and recent tool identifiers can be stored locally. Filenames, thumbnails, file contents, and processing history are excluded from that preference store.

## Shared engine and host adapters

```mermaid
flowchart TD
  Web[Static website and workspace] --> Jobs[Job controller]
  Extension[Future extension side panel] --> Jobs
  Desktop[Future desktop mini app] --> Jobs
  Jobs --> Ops[Operation registry and validation]
  Ops --> Workers[Worker-backed processing]
  Workers --> Native[Native browser operations]
  Workers --> Codecs[Lazy format engines and WASM]
  Workers --> Models[Optional local AI models]
  Jobs --> Hosts[Host adapters]
  Hosts --> IO[File selection and output saving]
  Hosts --> Cache[Asset cache and optional drafts]
```

An operation definition describes accepted input content, output formats, parameter validation, required capabilities, output fidelity, progress support, cancellation method, and resource policy. Capability declarations are verified when an operation starts. Extensions and desktop hosts use the same transformation code with their own IO and permission adapters.

Jobs have queued, loading, running, cancelling, succeeded, failed, and cancelled states. The controller holds session-local identifiers and operation parameters. Engines return result bytes or streams plus structured output facts and warnings. They do not fetch arbitrary URLs or send telemetry. The host provides approved, versioned engine assets through a loader.

Transfer ArrayBuffers where ownership can move safely. Preserve the original File reference for retries. Keep one expensive worker active initially. Limit previews separately from export data. Engines that cannot interrupt safely use a disposable worker, whose termination is followed by resource cleanup and a fresh engine instance on retry.

Progress is determinate only when measurable. Report phases for opaque initialization or parsing. Loading a codec, processing a file, and saving an output are different phases. Bound batch failure to the affected item, show a result summary, and permit retry of failed items.

## Proposed source boundaries

This describes future organization and creates no scaffolding requirement today.

| Area | Responsibility |
| --- | --- |
| Site routes and content | Static category pages, tool descriptions, SEO, and legal pages |
| Workspace UI | File selection, controls, preview, accessibility, and download flow |
| Core operations | Parameter validation, deterministic transformations, output validation |
| Engine adapters | PDF, image codecs, Office, OCR, AI, and archive implementations |
| Worker entry points | Job execution, progress messages, interruption, cleanup |
| Host adapters | Browser IO, extension messaging, desktop commands, permission handling |
| Asset loader | Versioned local engine/model assets, integrity, cache readiness |

Use ordinary modules first. A monorepo, generic plugin marketplace, or custom task framework needs an actual cross-host requirement before adoption.

## Native and dependency policy

Implement small transformations, dimension calculations, target-size orchestration, batch sequencing, filenames, and UI logic ourselves. Use browser decoding and encoding where fidelity and support pass the corpus. Add codecs for specific missing requirements. Use format libraries for parsing and rewriting PDFs, XLSX, DOCX, PPTX, and archives.

WebAssembly is a deployment format. Compiling third-party code ourselves preserves its license obligations. WebGPU accelerates suitable compute workloads but does not guarantee lower memory use. OffscreenCanvas can move rendering away from the main thread, with fallbacks based on the actual operation and browser. [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)

## Privacy and local state

Files remain in transient session memory by default. Explicit project saves can write a user-downloadable local project file. Browser-persisted drafts require a separate opt-in action and a visible clear action. Preferences belong in localStorage. Engine assets belong in Cache Storage or a validated alternative. Large optional local data may use IndexedDB or OPFS after host compatibility tests.

Cache readiness tracks exact engine versions. Cache eviction and private browsing can remove downloads. Display ready, download needed, unsupported, and cache unavailable states. Updates must not reload an active job. [Browser storage policy](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

Self-host the selected runtime assets when delivery permits. Disable file-content telemetry. Prevent external requests from imported HTML, SVG, document links, fonts, and embedded resources. Use restrictive CSP and isolated previews. Passwords remain session-local and are excluded from logs and persistence. Failures expose a useful error code without including private document content.

For the future form extension, attaching a prepared file deliberately makes it available to the destination site and can trigger immediate upload. The interface must distinguish local preparation from attachment. The local-processing promise applies to Lubo's handling of the file.

## Engine and update delivery

Normal tools must not preload OCR, LLMs, background-removal models, or video engines. Downloads show exact packaged size and offline readiness when known. Pin application and asset versions. Verify asset integrity and offer safe retry after incomplete downloads.

Hosting selection remains open. Static free hosting is the default candidate. Large WASM and model assets require a verified size, bandwidth, caching, redistribution, and cost plan. Do not assume a free static hosting tier accepts every model file. Public deployment is outside this research task.

## Decision register

| ID | Recommended decision | Reason | Evidence still required |
| --- | --- | --- | --- |
| D01 | Static HTML with Astro and native TypeScript tools | Low initial script cost and maintainable static pages | Initial build budget and browser prototype |
| D02 | Shared operations with host adapters | Reuse across site and companions | One operation exercised through two host harnesses later |
| D03 | Native primitives plus selected format engines | Balance size, output quality, and maintenance | Native versus codec comparison |
| D04 | One coherent workspace and revision flow | Avoid repeated file selection and disconnected tools | Mobile and desktop usability review |
| D05 | Explicit fidelity modes for PDF and Office exports | Users need to understand what survives conversion | Output corpus and visual comparison |
| D06 | Optional AI downloads | Protect startup, bandwidth, and weak devices | Model-specific benchmarks and rights audit |
| D07 | Website, then PWA, extension side panel, desktop evaluation | Validate shared engine before OS integration | Companion feasibility research and extension spike |
| D08 | Core tools use permissive dependencies where practical | Maintain product and distribution flexibility | Exact resolved license and advisory inventory |

Scope assumptions include free core tools, no signup, no processing backend, video later, and general-purpose positioning. Advertising, a specific domain, native signing costs, and public-source licensing for Lubo itself remain undecided. Model and export limits remain conditional until measured.

### File-action focus continuity

The shared workspace restores keyboard focus after rebuilding ordered file controls. At a boundary it selects an available action for the same file. Removal uses the adjacent file or the picker when empty. The polite status region announces the resulting order or selected-file count. Native Chrome evidence is recorded in release-verification.md.

### D09 Vercel static deployment

The user selected GitHub repository yashnevase/lubo for Vercel import. Keep Astro static output in dist, reproduce the local security policy through Vercel header rules, and derive canonical URLs from SITE_URL or the Vercel production domain. No runtime adapter or processing backend is required. Deployed header, worker and cache-update verification remains a separate gate.

### Clean installation and quota error reporting

Deployment verification includes npm12 clean installation because npm11 missed incomplete optional compiler entries. Ubuntu CI runs the clean build. ZIP byte quotas retain their own rejection if a stream implementation replaces it with a later close error; oversized chunks remain unretained.

### Offline preparation progress and bounded downloads

Manifest and asset downloads during explicit preparation have per-resource20second abort budgets. Existing release-cache entries are reused. Progress messages keep the page channel alive, while readiness requires all assets. The generated-worker protocol is verified after build. Deployed two-version behavior and real offline exports remain separate checks.

### Wave A discovery and PDF expansion

Preference storage accepts catalogue tool IDs only, never file content or names. Original-image previews validate headers before a reduced decode, re-encode a session-local preview and revoke object URLs on replacement/navigation. Preferences remain in the UI layer. PDF reordering, numbering and standard metadata removal reuse the PDF worker engine and existing job limits. Metadata removal is bounded to Info and catalogue XMP, with a visible non-redaction warning. No dependency was added.

### Visual editing priority and scene boundary

The next expansion prioritizes a direct image canvas and background-removal feasibility. UI selection, gestures and permissions stay outside serializable scene commands and export algorithms. Preview and export share document-space coordinates; reduced preview pixels never become the export source. Undo stores bounded commands, with mask-history limits established separately by measurement. Imported image retouch is approximate, while deleting an editable watermark layer removes the layer exactly. PDF/Office workspaces retain their own fidelity contracts. See [the visual-editor plan](visual-editor-plan.md).
