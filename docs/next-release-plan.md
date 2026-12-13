# Lubo expansion objective and delivery plan

Working objective: expand the deployed browser-local toolkit into a more complete professional workspace. Improve discovery, previews, exact-output preparation and accessible interaction; add useful PDF/document/image workflows; evaluate PaddleOCR and optional local models; verify output fidelity, privacy, resource limits and deployment. Preserve all unfinished first-release verification gates and never modify NoDoc or NoDoc Web.

The desktop goal API currently cannot edit or reactivate its unfinished blocked objective. This document records the user's expanded scope while implementation continues. It does not mark the first-release goal achieved.

## Reference review

[OpenTools](https://github.com/iamadityaanjana/opentools) has a catalogue with separate live/upcoming states and per-format decode/encode capabilities. The inspected catalogue includes interactive comparison/PDF editing, image codecs, page/image extraction and PDF security candidates. Those declarations are upstream implementation claims, not Lubo validation results. Its README also lists analytics. Lubo retains its own no-analytics processing policy. Use workflow ideas and audited dependencies; do not copy the reference UI or tool count as a completion target.

[AnyDoc](https://github.com/firecrawl/anydoc) provides a MIT-licensed Rust/WASM document-to-Markdown engine. Its browser build is a candidate for local semantic extraction from Office files. It does not establish faithful Office-to-PDF rendering, arbitrary PDF editing or browser OCR. Hosted OCR is outside Lubo's local processing boundary.

## Priority update: direct editing first

The user requested background removal, retouching and an easy visual editing workspace after Wave A. The next milestone is now V1 direct image editing plus V2 background-removal feasibility, followed by mask refinement/retouch and document workspaces. This supersedes the B→C→D ordering below, which remains a capability grouping. See the [visual-editor delivery contract](visual-editor-plan.md). No calendar delivery date or model eligibility is claimed before prototype measurements.

## Delivery order

| Wave                                  | Concrete deliverables                                                                                                                                                                        | Acceptance                                                                                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A: workspace and useful PDF expansion | Favourites/recent tool discovery, original image preview, quick dimension presets, target-size control across image operations, PDF reorder/reverse, page numbers, standard metadata removal | Existing routes remain functional; preferences contain tool IDs only; previews use bounded validated image decoding; exact outputs checked; PDFs reopen and preserve original source bytes; mobile/keyboard review |
| B: document and format workflows      | AnyDoc-backed document-to-Markdown/text with safe plain-text preview, explicit supported inputs and archive expansion guards; HEIC/AVIF/TIFF admission; PDF thumbnails/visual page selection | Exact package/model versions and notices; generated fixtures and independent outputs; no remote OCR fallback; no untested format advertised                                                                        |
| C: richer editing                     | Coordinate-aware image crop/compare, PDF text/annotation placement, PDF forms, page-size/margins and extracted embedded images                                                               | Preview/export alignment across zoom and rotations; form compatibility; independent viewer tests; bounded memory                                                                                                   |
| D: OCR and specialist local AI        | PaddleOCR versus Tesseract comparison, correction UI and scanned-PDF pipeline; embeddings search/background removal/audio experiments                                                        | Accuracy corpus, explicit asset downloads, model/license hashes, browser/CSP/offline/cancel tests; no silent user-content egress                                                                                   |
| E: quick access                       | Extension side panel and explicit form-attachment workflow                                                                                                                                   | Bounded permissions, user-selected attachment destination, popup-independent worker lifetime, save fallback                                                                                                        |

General chat and video retain their separate roadmap gates. Existing deterministic conversions do not wait for AI integration.

## Wave A support contracts

PDF inputs retain the current 100MiB/300-page guards and encrypted-document refusal. Reordering must include every page once, or use reverse order; copied pages can affect document-level forms/bookmarks, so no universal structure-preservation promise is made. Page numbers use a standard embedded Latin font and validated positive starting number. Metadata removal covers the standard document-info dictionary and catalogue XMP, not attachments, annotations, embedded images or content text; it is not redaction.

Original image previews inspect JPEG/PNG/WebP headers before decoding, limit decode dimensions, and display only the first selected image. They stay session-local and are released on replacement/navigation. Quick presets populate explicit dimensions, leaving crop/pad choice visible. Maximum-size constraints remain bounded by the existing encoder quality floor.

## Status

Planning and reference comparison completed. Wave A implementation and the available desktop/browser checks are complete; release-wide acceptance gates remain open. See [Wave A evidence](evidence/expansion-wave-a.json). No later-wave feature is marked shipped by this plan. Existing physical-device, spoken screen-reader, privacy lifecycle, offline update/rollback and repeated resource measurements remain required verification work, rather than being silently removed from scope.
