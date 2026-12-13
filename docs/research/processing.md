# Processing research

Reviewed 13 December 2026. This document records documentation-backed capabilities and proposed choices. No candidate has been benchmarked for Lubo. Package versions, transitive dependencies, bundled codecs, fonts, and model artifacts require admission checks before implementation.

## Build or reuse

Build Lubo's operation planning, constraints, previews, job queue, result validation, undo recipes, and shared interfaces. Reuse established parsers, encoders, document writers, OCR, and inference runtimes. A native implementation earns preference when it meets the same quality, compatibility, and performance criteria as the library alternative.

| Operation | Proposed implementation | Reason and remaining gate |
| --- | --- | --- |
| Crop, pad, rotate, flip, shapes, simple adjustments | Own Canvas-based logic | Small code surface. Verify orientation, transparency, colour, dimensions, and export consistency. |
| Image decode and common export | Native decode and Canvas initially | Detect actual output MIME because unsupported export types can fall back to PNG. |
| High-quality downscaling | Compare native resizing with Pica | Admit Pica only if image-quality or performance comparisons justify its footprint. |
| Deterministic codec options and AVIF | Per-format jSquash WASM | Load the chosen encoder on demand. Browser-native quality settings are implementation-dependent. |
| Exact file constraints | Own bounded optimization loop | Validate the final bytes, format, and dimensions. Report an unsatisfied target explicitly. |
| PDF viewing | PDF.js | Existing parser, renderer, text extraction, and worker support. |
| PDF page operations, forms, overlays | pdf-lib | Reuse PDF serialization and object handling. |
| Generated PDF and table layout | jsPDF and AutoTable | Reuse PDF writing and pagination. Build spreadsheet interpretation and export controls. |
| Structured creative editing | Fabric.js | Reuse object selection, transforms, grouping, drawing, and serialization. |
| XLSX parsing and writing | ExcelJS for styled XLSX | Add SheetJS CE only when broader input support justifies another parser. |
| Document extraction | AnyDoc WASM candidate | Local text/Markdown extraction. Disable all hosted OCR paths. |
| ZIP creation and extraction | zip.js | Streams, workers, ZIP64, and password support are established capabilities. |
| OCR and background removal | Dedicated worker plus selected model/runtime | Expensive, optional downloads need separate performance gates. |

Canvas requires PNG export support, while optional output types depend on the implementation. jSquash explicitly targets browsers and workers. Pica is a specialized resizing candidate. [Canvas export](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob), [jSquash](https://github.com/jamsinclair/jSquash), [Pica](https://github.com/nodeca/pica)

## Execution and compatibility

Use feature detection for OffscreenCanvas, native decoders, codec configurations, WebGPU, and save destinations. Prefer a worker owning the expensive operation, with bounded progress updates and transferable buffers. OffscreenCanvas allows rendering outside the main thread. Unsupported paths need a tested fallback or a clear capability explanation. A worker improves responsiveness but does not reduce the underlying workload automatically. [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)

WebGL can accelerate preview effects. WebGPU is useful for supported compute and AI workloads. Neither API establishes support for a file format or supplies a document layout engine. Future video should evaluate WebCodecs and a matching demux/mux layer before loading an FFmpeg WASM fallback. Available codecs and hardware acceleration vary. [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API), [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API)

## PDF boundaries

The initial PDF engine can support merge, split, extract, delete, rotate, reorder, page resizing, text placement, image signatures, watermarks, form filling, and flattening. PDF.js supplies preview and text extraction. General rewriting of existing page text and encryption are outside pdf-lib's documented APIs. Those require separately validated engines. A visible text cover is not irreversible redaction. [pdf-lib limitations](https://github.com/Hopding/pdf-lib#limitations), [PDF.js](https://github.com/mozilla/pdf.js)

Offer structural optimization and image-based compression as distinct options with clear output consequences. Structural rewriting cannot guarantee substantial reductions. Rasterizing pages can reduce scanned-document size but changes text selection, links, vectors, and accessibility. Keep the original available and show output size and representative previews. Password operations may use a verified qpdf WASM build later. [qpdf](https://qpdf.readthedocs.io/en/stable/overview.html)

## Spreadsheet and Office boundaries

Clean table PDF export is practical through AutoTable. Build range selection, minimum font size, text wrapping, repeated headers, orientation, margins, horizontal sections, repeated identifier columns, and preview. AutoTable provides horizontal page breaks and row-break controls. Workbook visual fidelity additionally requires font mapping, supported styles, merged cells, drawing placement, and chart rendering. [AutoTable options](https://github.com/simonbengtsson/jsPDF-AutoTable#options)

ExcelJS supports browser document workbooks, but its streaming reader/writer is excluded from the browser build. Formula results must be supplied because the library does not calculate them. Missing cached results must trigger a visible choice or limitation. Large-workbook support therefore needs tests based on cells, styles, and expanded size, as well as compressed file size. [ExcelJS browser support and formulas](https://github.com/exceljs/exceljs)

Use Mammoth for semantic DOCX extraction only when needed beyond AnyDoc. Its output requires sanitization and it documents complex-formatting limitations. docx-preview is a candidate for visual DOCX previews, with documented pagination limitations. The docx writer and PptxGenJS can generate documents and presentations. They do not establish faithful rendering of arbitrary imported Office documents. [Mammoth](https://github.com/mwilliamson/mammoth.js), [docx-preview](https://github.com/VolodymyrBaydalka/docxjs), [docx](https://github.com/dolanmiu/docx), [PptxGenJS](https://gitbrent.github.io/PptxGenJS/)

## OCR and AI

Tesseract.js recognizes images and does not directly support PDF input. Render scanned pages sequentially through PDF.js, recognize them, and optionally assemble a searchable PDF with a tested text layer. Extract existing text first. Preserve coordinates and rotation, show confidence where useful, and offer text correction. [Tesseract.js scope](https://github.com/naptha/tesseract.js#project-scope)

MODNet's ONNX card declares Apache-2.0 licensing and targets portraits. BiRefNet Lite ONNX declares MIT and is a broader segmentation candidate. Compare them on hair, products, fine edges, transparent objects, and difficult backgrounds. Select one default only after measuring download size, cold start, warm inference, peak memory, and quality. Track exact weight revisions and upstream terms. [MODNet](https://huggingface.co/Xenova/modnet), [BiRefNet Lite](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX)

Transformers.js provides WASM and WebGPU execution paths, subject to model support. WebLLM specifically requires a compatible WebGPU environment. Chat and summarization should be optional modules with bounded context, cancellation, and explicit downloads. Small models need quality evaluation against actual tasks. Browser diffusion demonstrates feasibility, while a seconds-level generation promise requires hardware-specific measurements. Model licenses remain separate from runtime licenses. [Transformers.js](https://github.com/huggingface/transformers.js), [WebLLM](https://webllm.mlc.ai/docs/user/get_started.html), [browser diffusion](https://github.com/mlc-ai/web-stable-diffusion)

## Archives and memory

Admit zip.js as the primary archive engine. Native CompressionStream handles supported compressed streams but does not supply a ZIP directory/container implementation. Treat libarchive.js as an additional extraction candidate for TAR, 7z, and RAR. Verify each format against its exact WASM build and bundled notices. RAR creation is outside the proposed scope. [zip.js](https://github.com/gildas-lormeau/zip.js), [CompressionStream](https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream), [libarchive.js](https://github.com/nika-begiashvili/libarchivejs)

Apply entry-count, expanded-byte, nested-archive, time, and path limits during extraction. Process batches sequentially by default. Decoded image memory scales with pixels, while PDF render surfaces, workbook objects, model tensors, and duplicated WASM buffers add overhead. A 6000 by 4000 RGBA buffer alone needs 96 million bytes. Release image bitmaps, canvases, object URLs, frames, and worker-owned state after use. Compressed input size is insufficient for predicting memory.

## Benchmark gate

Record device, OS, browser version, candidate revision, input fixture hash, cold/warm cache state, output correctness, elapsed time, responsiveness, supported memory observations, and failures. Use repeated runs with a stated aggregation method. Cover ordinary Android and iPhone hardware and desktop browsers before setting limits. Browser memory APIs are incomplete and differ across products, so label measurements and unavailable values honestly. No throughput, maximum-file-size, cross-browser-fidelity, or low-memory claim is approved by this research alone.

## Updated OCR/AI candidate review

PaddleOCR.js now has an official browser SDK and is prioritized alongside Tesseract for the OCR benchmark. This updates the earlier Tesseract-first suggestion without claiming OCR is shipped. Selected browser-model artifacts, source inspection and privacy/CSP gates are recorded in [browser AI review](browser-ai.md).
