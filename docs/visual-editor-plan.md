# Visual editor: next product milestone

Priority accepted from the user's 13 December 2026 request: make direct editing and background removal the next expansion, ahead of additional standalone converters. This is an implementation contract and delivery sequence, not a shipped-feature announcement or a calendar commitment. Existing release acceptance gates remain open.

## Experience

Open a local image directly into a central canvas. Use a compact tool rail, contextual controls, a layer list, visible undo/redo, zoom/fit and one export action. Mobile uses a bottom tool strip and a settings sheet. Keep common tasks understandable without learning a professional desktop editor. Reuse the existing file/job engine, privacy boundary and bounded export validation.

The first coherent workflow is open image → crop/adjust or select foreground → refine → choose transparent/solid/image background → export at explicit dimensions and byte constraints. A comparison view distinguishes original from edited output. Original bytes remain available. No model downloads occur on the landing page.

## Ordered slices

| Slice                    | Deliverable                                                                                                                                                                | Admission checks                                                                                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1: direct image editor  | One static JPEG/PNG/WebP, interactive crop/rotate/flip, existing adjustments, movable text/shapes, layer selection/order/delete, undo/redo, zoom/fit, PNG/JPEG/WebP export | Pointer and keyboard manipulation; preview/export coordinates at multiple zooms; EXIF/alpha fixtures; original preserved; mobile layout; cancel/retry; resource measurement             |
| V2: foreground workspace | Browser-local background removal, erase/restore mask brush, transparent or replacement background, edge inspection and comparison                                          | Pinned model/runtime and license review; hair/product/clutter fixtures; cold/warm load and memory; worker cancellation; failed model download; CSP/offline and no-content-egress checks |
| V3: retouch              | Remove an editable watermark/text layer; clone/heal tools for flattened marks; evaluate local inpainting separately                                                        | Clone sampling/brush alignment and undo at export resolution; approximation clearly stated; inpainting model is admitted only after its own quality/resource/license checks             |
| V4: document workspaces  | PDF page thumbnails, overlays/annotations, supported form filling, then bounded DOCX/text editing                                                                          | Existing PDF text is not promised freely reflowable; scanned text requires OCR; DOCX layout and font fidelity are declared and tested per supported path                                |

V1 and the V2 model feasibility investigation can advance together. A failed model admission does not stop direct editing. No tool is listed as available until its own checks pass.

## Initial proposed support and resource contract

These are conservative prototype limits, to be confirmed by measurements before public release:

- One static JPEG/PNG/WebP source, at most 20MiB and 12 million decoded pixels; unsupported animation and formats are refused explicitly.
- Canvas preview has at most 1600 pixels on its longest side. Exports render from source pixels and scene commands, rather than upscaling the preview.
- Up to ten overlay layers in V1. History stores bounded edit commands, not a full-resolution bitmap for every step. Measure and choose a separate mask-history cap before V2 admission.
- Explicit output pixel dimensions and supported MIME. JPEG flattens alpha against a chosen background. Native re-encoding does not promise retention of original colour profiles or metadata.
- Original and scene state remain session-local. Persistence requires an explicit future project-save action. The source remains intact on failure or cancellation; partial export is never presented as successful.
- Background-removal inference may use a smaller model input and resample its predicted mask onto the source; fine-edge loss must be visible and documented. Device eligibility and final image limits require actual inference results.

## Candidate review

[Fabric.js](https://www.fabricjs.com/docs/) provides a candidate interactive object/canvas layer. It must be version-pinned, dependency-inspected and measured before admission; no package is added by this plan. Keep scene/geometry commands independent of host UI and share export algorithms with the existing image engine.

[BiRefNet Lite ONNX](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX) advertises Transformers.js image-segmentation use and an MIT license. The earlier pinned-artifact review records a roughly114.5MB fp16 weight file, excluding runtime assets and inference memory. This makes it a feasibility candidate, not a promise of phone performance. Validate the selected conversion, exact runtime/model hashes, preprocessing/postprocessing, redistribution notices and self-hosting. See [the candidate review](research/browser-ai.md) and [benchmark protocol](benchmarks.md).

## Watermark behavior

A watermark that is still an editable scene layer can be deleted without changing the underlying image. A flattened watermark covers source pixels: clone/heal/inpainting produces an approximation and cannot promise recovery of the original detail. These are separate capabilities with separate labels and acceptance evidence.

## Completion evidence

Retain fixture identifiers/hashes, exact dependency/model/browser versions, individual cold/warm trials, memory-observation method, output comparisons, cancellation/retry results, keyboard/mobile observations, request inspection and notices. The public editor must not claim Canva/Photopea/CapCut feature parity. Those products inform ease of use; each advertised Lubo behavior needs its own evidence.
