# Delivery plan and release gates

Research date 13 December 2026. Milestones are exit conditions, with no calendar promises before engine validation.

The selected M2/M3 core implementation now exists. M1 and M3 production acceptance remain incomplete because final browser repetition, the physical-device matrix and broader resource/accessibility checks have not finished. See [release verification](release-verification.md) for actual evidence. Later milestones retain their gates.

## Milestones

| Milestone | Deliverable | Exit criteria |
| --- | --- | --- |
| M0 Planning | Architecture, capability catalogue, research, benchmark protocol | Research reviewed, boundaries recorded, untested claims clearly marked |
| M1 Feasibility | Bounded engine prototypes and resolved dependency inventory | Native/image codec comparison, PDF workflows, table export, OCR, background removal, and archive tests produce recorded results |
| M2 Product foundation | Static discovery pages and coherent accessible workspace | Search, categories, keyboard flow, mobile layout, states, and performance budgets pass with one complete tool |
| M3 Core release | Selected image, PDF, spreadsheet, and ZIP tools | Every advertised core capability passes its own definition of done on the release browser matrix |
| M4 Expanded tools | Creative templates, document generation/extraction, OCR, background removal | Feature-specific quality, rights, and device gates pass individually |
| M5 Quick access | PWA hardening and extension side-panel prototype | Cache/update tests pass, permissions bounded, jobs survive popup closure, form attachment tested |
| M6 Optional capabilities | Local AI and desktop companion evaluation | Resource, licensing, host integration, and packaging evidence supports each admission |
| M7 Video | Short-video tools and tested export paths | Separate performance, format, and codec review completed |

M1 must distinguish a successful desktop experiment from cross-device eligibility. Features can advance individually. Uncertain features cannot delay unrelated verified core tools indefinitely, and cannot be silently advertised as completed.

## Responsibilities

The integration owner owns shared contracts, product consistency, dependency admission, and release evidence. A processing owner handles engines and fidelity. A UX owner handles the design system, accessibility, and complete states. A verification owner checks outputs, browsers, privacy, and resource use. One person or agent may cover several roles, but another pass should review high-impact format transformations and privacy boundaries.

Research tasks have bounded files and source requirements. Implementation tasks have bounded modules and acceptance conditions. Integration reviews delegated outputs and updates the capability catalogue. New dependencies require a purpose, exact version, runtime graph, notices, maintenance review, security advisory check, and a measured bundle effect.

## Complete user experience

| State or action | Required behavior |
| --- | --- |
| Empty | Explain supported input and offer a safe sample |
| File selection | Accept picker and drag/drop, validate content and resource limits |
| Configuration | Valid defaults, units, constraints, undo where appropriate |
| Preview | Useful scale, original/result distinction, full export fidelity explained |
| Engine loading | Download size, loading phase, cancellation or safe abandonment |
| Processing | Responsive controls and progress tied to actual work |
| Cancellation | Stop safely, release resources, keep original available |
| Error | State what failed, offer an actionable retry, retain safe inputs |
| Success | Validate output facts, show filename/size/format and relevant warnings |
| Download | Accessible save action, mobile fallback, batch ZIP if appropriate |
| Next operation | Continue from a compatible revision without reselecting source |
| Navigation/update | Protect unfinished work and require explicit draft persistence |

## Performance goals

These are provisional budgets to test, not attained scores. Home/category initial JavaScript is at most 50 KiB gzip and CSS at most 25 KiB gzip, excluding opt-in tool engines. Initial pages should avoid downloading unrelated codecs or models. Normal controls should respond within 200 ms during a processing task on the chosen test devices. Cancellation should be acknowledged within 200 ms and release/terminate the active worker within 2 seconds in the benchmark cases, or the operation must document a narrower supported contract before release.

Aim for Lighthouse performance, accessibility, best-practices, and SEO scores of at least 95 under recorded mobile settings, using the median of three comparable runs. Require real accessibility review in addition to automated scores. Track LCP at most 2.5 seconds, INP at most 200 ms, and CLS at most 0.1 where field data is available. Lab measurements precede field evidence. [Web Vitals](https://web.dev/articles/vitals)

## Privacy and security gate

Capture requests during selection, preview, processing, failure, retry, and download with harmless fixtures containing unique markers. Inspect request URLs, bodies, WebSockets, beacons, logs, and third-party scripts. No fixture bytes, filename markers, extracted content, passwords, thumbnails, or outputs may leave the processor. Asset requests are listed separately. Unexpected egress fails the gate.

Check imported active content, external resources, malformed formats, incorrect passwords, oversized decoded images, and archive expansion. Untrusted documents must not run code. Bound expanded size and entry count before accepting archive output. Tool limits include decoded dimensions, page count, and workload, rather than compressed file size alone.

## Output and regression gate

Reopen PDF, image, spreadsheet, document, and archive outputs in independent consumers. Compare the properties promised by that operation. Verify file signatures and actual encoded dimensions rather than relying on extension names. Text extraction, annotations, links, colour, transparency, formula values, and layout each need checks when preservation is claimed.

Test corrupted inputs, unsupported features, empty inputs, mid-job cancellation, retry, repeated jobs, partial batch failure, failed downloads, and insufficient storage. Signed PDFs need a clear warning before transformations that invalidate signatures. Preserve source documents and do not label a partial result as a complete success.

Add deterministic unit tests for dimension math, parameter validation, target-size search, pagination, job state, and critical format regressions. Use browser integration tests for actual engines, workers, downloads, and compatibility. Add visual comparisons for layout claims and manual accessibility review for complete workflows.

## Release evidence

Each capability needs a fixture list, engine and dependency versions, browser/device records, expected invariants, results, limitations, and a named review outcome. Runtime-only dependencies, development dependencies, native codec components, and model/asset licenses must be distinguished. A lockfile and compiled artifact review are needed before any claim that transitive licensing has been verified.

Deployment requires a passing production build, verified public tool links, cache/update behavior, current notices and privacy text, a rollback route, and recorded hosting limits. Maintenance includes dependency/advisory review, browser regression checks, broken asset checks, and reproduction of reported output errors with consented non-sensitive samples.
