# Core release acceptance audit

The current goal is not complete. This audit maps the local first-release objective to saved evidence and identifies the verification gaps without replacing the original scope.

| Requirement | Current evidence | Outcome |
| --- | --- | --- |
| Discovery and categories | Browser search narrowed resize to one tool. Tab and Enter opened the result. Earlier category and responsive checks are recorded in release-verification.md. | Implemented and smoke checked |
| Shared local-processing workspace | Worker jobs, file ordering, cancellation, partial failure, downloads and compatible chaining have automated and browser evidence. File-action focus retention was fixed and verified. | Implemented and smoke checked |
| Image preparation | Seven image routes have native-browser observations, decoded previews and output facts in evidence/native-final-smoke.json. Independent JPEG dimensions were checked earlier. | Core smoke coverage exists; broader fidelity/device corpus remains incomplete |
| PDF tools | Nine PDF routes have native-browser observations and automated page/content regressions. Rasterization, compression fallback and compatible chains ran. | Core smoke coverage exists; independent content checks are narrower than the complete PDF corpus |
| Spreadsheet/table export | Four routes ran as a CSV/XLSX/CSV/cleanup/PDF chain. The independent Chrome PDF viewer showed leading-zero IDs, a quoted-comma name and numeric strings correctly. | Core smoke coverage exists; larger resource/device cases remain incomplete |
| ZIP, rename and checksum | Create ZIP, batch ZIP download, rename and independent SHA-256 comparison passed native checks. Automated ZIP round-trip, safe paths and expansion quotas pass. Final browser extraction also passed, and independently unpacked output hashes match both original files. | Core smoke and byte-preservation evidence exists; broader archive corpus remains incomplete |
| Build and automated output checks | Type checking, 38 regressions, production build and static checks passed. The static check covers 29 pages, 24 tool routes and 256 offline assets. | Verified within the recorded test scope |
| Privacy | Same-origin asset loading, restrictive headers, no processing backend, recorded local-server requests with no bodies, and an offline image export are documented. | Evidence exists; system-wide egress capture and the complete lifecycle matrix remain incomplete |
| Browser and accessibility checks | Native Chrome keyboard discovery, submit, chaining, error retry, reorder/removal focus and visible picker focus were observed. Ten selected semantic contrast pairs exceed 4.5:1. | Spoken screen-reader review, exhaustive contrast and physical Android/iOS/Windows coverage remain incomplete |
| Resource measurements | Startup gzip sizes and automated regression timings exist. Decoded-image, archive and table limits are implemented. | Repeated cold/warm device benchmarks, cancellation latency and total-memory observations remain incomplete |
| Dependency notices | Generated inventory includes installed runtime and build dependencies and PDF.js component notices. Pinned versions and audit limitations are documented. | Artifact exists with recorded advisory limitations |
| Usable local release | Static distribution, local server instructions, release archive and SHA-256 manifest exist. | Reviewable local package prepared; no production-readiness claim |
| Preserve NoDoc boundaries | All task edits are inside the Lubo workspace. NoDoc and NoDoc Web remain excluded from implementation and deployment work. | Boundary maintained |

Source evidence is in [release verification](release-verification.md), [native browser observations](evidence/native-final-smoke.json), [static checks](evidence/static-check.json), [contrast calculations](evidence/contrast.json), and the tests under ../tests. The wider benchmark protocol remains in [benchmarks](benchmarks.md).

The earlier Sites project was not deployed and remains unavailable. The user instead selected Vercel. Commit7ce5c42 deployed successfully to https://lubo-eight.vercel.app after the npm12 lockfile repair. Live response headers, metadata, image export and PDF rasterization passed. Offline preparation is still unverified. This deployment does not close the independent device, accessibility and resource gaps above.
