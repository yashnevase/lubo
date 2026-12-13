# Local release verification

Recorded 13 December 2026. Status is a usable local implementation with outstanding production acceptance gates. The complete planning catalogue remains the long-term roadmap. The current product exposes 27 working-operation routes. NoDoc and NoDoc Web were outside all edit paths.

## Implemented release

The static Astro site includes tool search, category filters, featured services, theme switching, privacy information, license notices, sitemap and robots output. Each tool shares file selection, ordering, settings, worker progress, cancellation, errors, result downloads and compatible operation chaining. Batch processing retains successful files around per-file failures. Combined workflows preserve input order.

Image tools cover resize, compression with a checked maximum file size, conversion, centred crop/rotate/flip, adjustments, text watermark and contact sheets. PDF tools cover merge, extraction, removal, rotation, watermark, images-to-PDF, PDF-to-PNG, selectable-text extraction and image-based compression. Spreadsheet tools cover CSV-to-XLSX, XLSX-to-CSV, CSV cleanup and readable table PDFs. Files tools create/extract ZIPs, rename batches and calculate SHA-256.

## Automated evidence

`npm run check` passes. `npm test` passes 41 regression cases. Tests generate and reopen PDF, XLSX and ZIP outputs, preserve ordered pages and values, exercise malformed CSV and archives, handle saved formula zeroes and missing results, check pagination, test exact-size search and impossible targets, and verify SHA-256 against a standard vector. Batch tests cover sequencing, partial failure, combined jobs and output limits.

Resource-hardening tests cover image header dimensions before decoding, generic rename limits, a writable boundary that stops excessive ZIP expansion before retention, and oversized XLSX internal-file metadata. XLSX additionally streams every entry before loading it into ExcelJS. Workbook parsing remains a full in-memory operation after that preflight. Tests do not establish a universal safe-memory threshold.

`npm run build` produces static files and generates versioned PDF.js assets, dependency notices, an offline manifest and service worker. `python3 scripts/check-static.py` checks all emitted page references, one main landmark and heading, descriptions, executable-script externalization, image alternative attributes, offline-manifest references and startup byte budgets. This is a structural check and does not substitute for a screen reader, contrast audit, or Lighthouse run.

## Browser observations

The in-app browser on the available ARM64 Mac completed image resizing to 600 by 600 pixels, target-size JPEG compression below 10 KiB, download and result chaining. The downloaded JPEG was independently checked with macOS `sips` and measured 600 by 600 pixels.

PDF rendering produced three PNGs from the sample PDF. Browser output checks also completed PDF merging, page extraction in requested order, rotation, text extraction, images-to-PDF, table-to-PDF, CSV-to-XLSX, CSV cleanup and ZIP extraction. The downloaded PDF-image ZIP was listed independently and contained all three expected entries. Browser compression of a small text PDF retained its exact original because rasterization did not reduce it. Node tests separately cover the smaller-result decision branch.

Mixed valid/invalid image selection retained the valid result and showed the failed filename and reason. A large-image job was cancelled, after which selected files and controls remained available. Output chaining moved a generated image into compression without file reselection.

Desktop screenshots and 390 by 844 viewport inspection were performed. An observed decorative overflow was corrected and the subsequent document width equaled the 390-pixel viewport. The tool form was inspected at that width. This is viewport emulation, without evidence from a physical phone. The latest input-thumbnail removal, streamed XLSX preflight and image-header checks have automated coverage but could not be repeated in-browser after browser access became unavailable.

## Privacy and offline evidence

The local static server applied CSP, no-referrer, nosniff and permissions headers during PDF compression. The browser reported no warning/error entries in the observed compression check. A server request log captured 276 GET requests, no request bodies, and no sample fixture filenames in request URLs. The log is in [requests.jsonl](evidence/requests.jsonl). This observes requests arriving at the local server, rather than providing a system-wide network capture. Source paths use same-origin engine loading, contain no analytics and no processing upload endpoint, and CSP restricts connection destinations.

Offline preparation reported completion. After stopping that server, a previously prepared resize route opened and exported a 320 by 240 JPEG from the local sample. The full 24-tool offline matrix was not completed. A later multi-case browser automation attempt failed in the automation transport and produced no reliable additional test results.

PDF.js runtime assets now use a package-version directory, while generated scripts have hashed filenames. Application updates do not call skipWaiting. Offline preparation identifies a waiting update and asks for tabs to be closed. Cached HTML uses network-first navigation with offline fallback. These measures need a deployed two-version upgrade test before production approval.

## Dependencies and security

Runtime dependencies are pinned in package.json and resolved in package-lock.json. Production notices include installed runtime and build dependency licenses plus PDF.js bundled font/WASM component notices. The inventory labels build/development packages separately because their helper code can enter generated assets. Inclusion does not mean that every listed package is delivered as browser executable code. There are no AI weights or stock photos/templates in this build. Codecs and standard fonts retain their upstream notices.

The recorded production dependency audit contains five moderate advisories and no high/critical advisories. The remaining reported chain is ExcelJS through Node archiver packages to glob. An independent read-only review traced the emitted ExcelJS Browserify dependency graph from its entry through 545 modules with no unresolved edges. The workbook path uses JSZip and omits Node archiver, glob and unzipper imports. This supports distinguishing those Node paths from the distributed workbook engine. It is not a general proof that the vendor bundle has no defects. Audit evidence is in [npm-audit-runtime.json](evidence/npm-audit-runtime.json).

Overrides update resolved unzipper, UUID and css-what versions. ExcelJS's prebuilt browser file also embeds older UUID code. The inspected caller uses argument-free v4 generation, with no identified call to advisory-sensitive buffer paths. An npm override does not rewrite bundled code. Continued vendor-artifact review is necessary.

## Hosting and remaining acceptance

A private Site was registered earlier with identifier `appgprj_6b1e5dbd441c8191873bb44ee0f0f22b`. It was never deployed. On continuation, get_site returned project_not_found and list_sites showed no Lubo entry. The retained manifest is deployment configuration, without proof of a published Site. Do not treat the expected hostname as a working release URL. No replacement Site was created.

Outstanding gates are final browser repetition after hardening, physical Android/iOS and Windows browser coverage, a full tool-by-tool output matrix, manual keyboard/screen-reader and contrast review, Lighthouse and resource benchmarks under the planned device conditions, deployed update/rollback tests, and restored hosting access. Feature expansion to AI, OCR, design and video remains subject to its original separate acceptance gates.

## Completion audit

Implementation and local build are complete for the selected first-release tool set. The initial browser smoke evidence, output tests, static checks, notices and runnable distribution establish a reviewable local result. The broader production verification requirements are incomplete. The active goal must remain open until appropriate final browser/accessibility verification and release evidence are resolved. The documented limits must stay visible in any handoff.

## Continuation verification

Browser inventory again reported local browser access unavailable. A temporary native Chrome Guest window successfully displayed the final resize page, its labeled controls and layout. Attempts to use the file selector and keyboard input did not provide reliable end-to-end verification. The test window was closed and the owned preview server stopped. Final processing and accessibility repetition remain outstanding. The goal is blocked after the same verification-access condition persisted for three goal turns.

## Resumed verification

Native Chrome subsequently completed a final-build image export after selecting the harmless sample through the operating-system file picker. The result showed 600 by 600 pixels, 13.3 KiB, and a local Blob download. This verifies the new header preflight and worker path for that fixture. Chrome then reported repeated user-context changes during further actions, so further native input was stopped. This new evidence supersedes the earlier claim that the native fallback could not process any file. Other final checks remain pending.

A further retry successfully selected the dedicated Lubo test tab and confirmed the completed export. Attempts to continue chaining were again interrupted by browser context changes. No actions were sent to the unrelated tab. The final image-export check is complete, with the remaining browser and accessibility matrix still pending.

## Keyboard and result feedback follow-up

The shared processing action now submits its settings form through a real associated submit button. The submit handler prevents navigation and retains the existing validation and job guards. This supports Enter submission from settings fields. A persistent polite live region announces result counts and partial batch failures. Type checking, all38 regression tests, the production build and static checks pass after this change. End-to-end keyboard and screen-reader confirmation remains pending. Connected browser automation is still unavailable, and both native browsers were actively showing another task during this attempt. No input was sent to that task.

## Latest verification access audit

The native fallback successfully navigated from the image result to Compress image through Use result. After reloading to test the newest keyboard changes, the observation returned no document content and a uniformly blank full-frame capture. The local tool URL still returned HTTP200. Connected browser inventory continued to report unavailable access, and the retained Site continued to return NOT_FOUND. The remaining browser and accessibility gates are unverified. The goal was marked blocked after three consecutive resumed turns encountered this verification-access condition.

## Attribution follow-up

The notice generator now includes installed build dependencies, covering potential helper code contributed by Astro, Vite and Rolldown. Build/development records are distinguished from runtime candidates. Their generated inventory entries were checked directly, and the rebuilt static output passes its route and startup-budget checks. Browser-control restoration was requested because connected access remains unavailable and native actions continue to be interrupted.

## Native keyboard verification restored

On the latest resumed run, connected browser inventory still reported unavailable access. The native Chrome fallback became usable after starting the production preview at port4323 and reloading the dedicated Lubo tab. Search input `resize` filtered the catalogue to one tool. Tab focused that result and Return opened Resize image. Selecting the harmless sample.png, entering width320, and pressing Return directly from that field produced a320 by240 JPEG, displayed as4.0KB. The native accessibility tree exposed `1 processed file ready to download.` and the output download link. The visual result preview was inspected. This verifies keyboard discovery and settings-form submission on this browser, and supersedes the earlier blanket native-input blocker. It does not verify spoken screen-reader announcements or the full tool/device matrix.

The same native keyboard session also chained Resize image to Compress image. A1KB target reported an actionable quality-floor error while retaining the source. A subsequent13KB target succeeded. Convert image then encoded and previewed a320 by240 WebP, and Chrome reported the1748-byte download complete. macOS sips independently identified WebP but returned no pixel dimensions. A separate Pillow decode was denied filesystem access, so independent dimension verification is not claimed. Selected semantic light/dark CSS color pairs were calculated using WCAG relative luminance, with all ten pairs exceeding4.5:1. See [contrast evidence](evidence/contrast.json). These token checks are not an exhaustive rendered-page contrast audit.

## Image and file-list accessibility follow-up

The native Chrome session converted the WebP to a90degree clockwise JPEG, changing320 by240 to240 by320 pixels. Brightness120 produced a decoded result. DRAFT watermarking was visually confirmed on the rotated image. A two-image contact sheet exported at640 by260 pixels and visually preserved the reordered source sequence and filenames.

Review found that rebuilding file controls after a move discarded keyboard focus. The workspace now restores focus to an available action for the moved file, or the adjacent file after removal, and returns focus to the picker when the list empties. It announces moves and removals in the persistent polite status region. Native Chrome confirmed move-up focus, Enter undo to move-down, removal focus and empty-list picker focus. The picker focus outline was visually inspected. Type checking, all38 regression tests and the production build passed after the behavior change. A subsequent edit only corrected singular wording in the removal announcement.

## Final native PDF repetition

The production preview processed sample.pdf through Remove PDF pages with page2 selected. The output reported two pages. Chaining through Rotate PDF90degrees, Watermark PDF with DRAFT, and PDF to text succeeded. Each PDF step reported two pages and extraction produced132bytes. This is smoke evidence, without an independent viewer confirmation of every transformed property. The consolidated [native smoke record](evidence/native-final-smoke.json) distinguishes these results from full feature and device acceptance.

## Additional PDF and spreadsheet verification

Final native Chrome PDF rasterization produced three decoded893 by1263 PNG previews. Passing the first PNG through Images to PDF produced one A4 page. Merging that result before the original three-page fixture produced four pages at7.9KB. Compression at65quality retained the original when rebuilding could not reduce it. Extracting pages4,1 produced two pages at7.4KB. These observed counts do not independently establish every page-content invariant.

CSV to Excel generated and downloaded a6.5KB workbook from the four-row fixture. The operating-system picker reselected that downloaded workbook, and Excel to CSV exported four rows in81bytes. Cleanup removed one duplicate and produced61bytes. Table to PDF exported the resulting three rows across one landscape page. Opening its local Blob link in Chrome’s independent PDF viewer showed leading-zero IDs001 and002, names Sample One and Sample, Two, and amounts120 and75, with one data row per unique record. No Gemini document-sharing action was used. The temporary viewer tab was closed.

## Final checksum, rename and archive checks

The native browser generated a SHA-256 text result for sample.csv. Opening the local Blob text in a separate tab exposed the exact digest `77be8c4472642d9ae10edeea7ed74d5d826b7ae78376dfb85e88a6d8921f0483`, matching the independent `shasum -a 256` result. The temporary text-viewer tab was closed.

Batch rename produced lubo-001.csv at 74 bytes and lubo-002.pdf at 1.4 KB. Download all as ZIP completed at 1,573 bytes. Standalone Create ZIP packaged the two original fixture files, and Chrome reported the 1,565-byte archive download complete. These browser checks establish completed operations and downloads, without independently proving the downloaded archive contents.

The computer environment subsequently restarted Chrome and stopped the preview process. The preview was restarted at port 4323 and returned the extraction page. A fresh tab rendered the correct controls, but file-picker activation by click, Space and Return produced no dialog. An intervening coordinate action returned noWindowsAvailable. Final extraction repetition is therefore incomplete. Earlier archive extraction and automated independent ZIP checks remain valid as their separately recorded evidence, rather than being relabeled as a final-build browser pass.

## GitHub and Vercel preparation, final extraction

The user selected https://github.com/yashnevase/lubo.git. The repository was empty when inspected. Initial commit d4e146d was pushed to main and the remote head matched it. Vercel configuration now uses the full build pipeline, Node 24.x, Astro static output and explicit security headers matching public/_headers. A build guard checks header parity and no-store policies for the service worker and offline manifest. A simulated Vercel production-domain build generated correct canonical, robots and sitemap URLs. Type checking, all 38 tests and the production build passed. The distribution was then rebuilt with the normal local environment. These checks do not establish a deployed Vercel result.

The in-app browser connection became available again. Selecting the old archive from Downloads reached processing but returned a file-read permission error. An independent Python zipfile fixture inside the workspace then extracted successfully into sample.csv (74 bytes) and sample.pdf (1.4 KB). Batch ZIP download completed with no observed browser warnings/errors. Independent unzip integrity checks passed. Streaming each downloaded entry through shasum produced exactly the corresponding source SHA-256 digest, verifying byte preservation. This completes final smoke observations for all 24 tool routes. Broader device, spoken screen-reader, privacy lifecycle and repeated resource gates remain open.

## Vercel install failure repair

The first Vercel deployment of f99da79 failed before build because npm ci rejected two missing optional compiler runtime lock entries. npm 12.2.3 reproduced the exact missing @emnapi/core and @emnapi/runtime 2.0.0-beta.3 errors. Repairing the lockfile with npm 12 added those entries without changing installed package versions. A clean isolated npm ci --ignore-scripts under Node 24.15.0/npm 12.2.3 then passed, followed by type checking, all 38 regressions, the production build and static asset checks. This clean macOS run is not a Linux deployment result. An Ubuntu workflow now verifies the same installation and build path on pushes and pull requests.

The newer Node stream implementation also exposed a masked ZIP quota rejection: zip.js reported a later closed-stream error. The bounded sink still stopped before retaining the oversized chunk. It now preserves its original memory-limit error, and the existing quota regression passes under both tested Node versions. Evidence is in evidence/vercel-install-fix.json.

## Successful deployment and public smoke verification

GitHub Actions run49121003438 completed successfully on Ubuntu, including npm12 clean installation, type checks, all38 tests, build and static references. Vercel's GitHub status for7ce5c42 then reported success and Deployment has completed. The user supplied https://lubo-eight.vercel.app as the public origin.

Public HTTP checks verified the home page, direct resize route, service worker, offline manifest, robots and sitemap, including security headers and the actual production-domain metadata. In the in-app browser, discovery filtered resize to one tool and opened it. A sample.png export submitted from the height field produced a600 by600 JPEG at13.3KB and downloaded successfully. PDF-to-images rendered all three fixture pages at893 by1263. No warnings/errors were observed in either export check. One intermediate browser navigation timed out; a fresh tab completed the PDF test. Offline preparation remained active beyond the30second reminder at the time of capture, so readiness is not yet claimed. Evidence is in vercel-live-headers.json and vercel-live-smoke.json under evidence.

## Offline preparation follow-up

The first public preparation attempt stayed at its long-running reminder without a completion or failure message. The worker now bounds manifest and asset downloads to 20 seconds each, including asset-body caching, and skips already cached resources within the same release. It reports bounded progress messages. The page keeps the message channel open for progress, resets its reminder after progress, prevents duplicate button submissions and re-enables retry after completion/failure or silence. No skipWaiting behavior was added.

The production build now checks the generated service-worker protocol in an isolated harness. Successful fixture downloads must produce progress and a final ready message after two cached resources. A stalled fetch must receive an abort, retain no asset and produce failure rather than readiness. The harness shortens its wall-clock timeout while retaining AbortController semantics. This protocol check passed, alongside type checking, build and static references. Actual deployed offline completion still needs confirmation.

The original public preparation attempt later reported Ready offline before its test tab closed. This updates the earlier pending observation. The in-app browser subsequently displayed a network error for a different stale tab. A disconnected export was not verified in this public run. The progress/timeout change remains useful robustness work, without asserting that the original preparation necessarily failed.

Commit2f0737c passed Ubuntu CI run49143356657 and Vercel reported deployment success. A fresh public tab displayed the waiting-version notice when Prepare for offline was selected, correctly requesting all Lubo tabs close before preparation. A stale in-app error tab could not be closed through browser controls, so fresh updated preparation completion remains unverified. No skipWaiting bypass was used. See evidence/offline-update-status.json.

## Wave A expansion verification

Favourites survive reload, recent tool discovery works, and the original image preview identifies source dimensions and reduced-preview intent. Browser image export using the 600×600 preset and 10KiB limit produced a 9.7KiB JPEG. The new PDF routes were exercised consecutively: reverse three pages, number them 5–7, then remove standard metadata. Independent Poppler tools confirmed reversed text order, footer digits and no Info/XMP metadata on the exported fixture. A separate four-rotation fixture was reopened and its text streams tested; Poppler rendering confirmed the 90-degree page footer at displayed bottom centre. Automated cases cover invalid permutations/start values, metadata removal, rotated numbering and source-byte preservation. No dependency was added; pdf-lib remains 1.17.1. See [structured evidence](evidence/expansion-wave-a.json). This does not complete physical-device, repeated memory, spoken screen-reader or public offline-update acceptance.

Wave A implementation commit `cf56006` passed Ubuntu clean-install CI run [49145738567](https://github.com/yashnevase/lubo/actions/runs/49145738567) and Vercel deployment. The public site displayed 27 tools and the new library filters. A live page-numbering export produced a three-page PDF with numbers 10–12; independent Poppler text extraction confirmed those digits and original page text. No browser console warnings/errors were observed for this workflow.
