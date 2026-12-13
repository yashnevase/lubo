# Feature catalogue

Research date 13 December 2026. This is the complete proposed capability catalogue. A selected first-release subset is now implemented in 27 tool routes. The authoritative current implementation list and verification limits are in [release verification](release-verification.md) and `src/lib/catalog.ts`. Remaining entries retain their original planning status. The catalogue prioritizes coherent workflows and verified output over advertised tool counts.

## Reading the catalogue

Core targets M3. Expansion targets M4 after an individual feasibility gate. Experimental targets M6 if device, quality, and licensing results justify it. Future covers companions and video. The proposed implementation column distinguishes Lubo logic, native APIs, format libraries, WASM, and AI. Acceptance conditions supplement the common definition of done in the delivery plan.

Browser format support is operation-specific. A format being readable does not imply it is writable. A file extension alone does not establish actual content. Batch availability is decided per operation and constrained by decoded workload and memory.

## Common product capabilities

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| Local search and category navigation | Core | Own static index and DOM controls | Keyboard and touch users can reach every shipped tool |
| Featured, favorite, and recent tools | Core | Own UI and preference storage | No filenames or content enter the preference store |
| File picker and drag/drop | Core | Native File APIs and own validation | Unsupported inputs explain why they cannot proceed |
| Compatible operation chains | Core | Own revision and job controller | User can resize, compress, and convert without selecting the source again |
| Batch queue | Core | Own bounded worker scheduling | One failure preserves other successes and supports retry |
| Before/after preview | Core | Native display and engine output | Reduced previews are distinguished from final export |
| Accessible download experience | Core | Native downloads and host adapter | Final MIME, dimensions or page count, size, and warnings are correct |
| Local project save | Expansion | Own versioned project representation | Reopening restores supported edit state without hidden network access |

## PDF

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| Read, search, thumbnails, properties | Core | PDF.js and own viewer | Render and search match supported sample documents |
| Merge and insert pages | Core | pdf-lib | Order, orientation, and promised annotations/forms survive |
| Split and extract ranges | Core | Own range validation plus pdf-lib | Exact requested pages, including repeated/invalid range handling |
| Delete, reorder, reverse, duplicate | Core | pdf-lib and own page plan | Correct page count and stable visible content |
| Rotate and crop bounds | Core | pdf-lib | Display and exported page geometry agree |
| Resize pages and add margins | Core | pdf-lib with explicit content scaling | Scaling and crop behavior are previewed |
| Images to PDF | Core | Native decode plus PDF writer | Orientation, page size, margins, and image placement are correct |
| PDF pages to PNG/JPEG | Core | PDF.js plus image encoder | Verified dimensions, DPI interpretation, and chosen range |
| Extract selectable text | Core | PDF.js | Reading order limits are visible on complex layouts |
| Text, image, watermark, page numbers | Core | pdf-lib plus own placement UI | Preview/export alignment and embedded fonts checked |
| Draw, shapes, highlight, image signature | Expansion | Own annotation UI plus PDF writer | Coordinates survive zoom and rotation, signature labeled accurately |
| Supported form filling and flattening | Expansion | pdf-lib | Filled appearances reopen correctly and unsupported XFA is identified |
| Structural optimization | Expansion | Validated PDF/qpdf WASM path | Content-preservation assertions pass, savings reported honestly |
| Image-based compression | Core | PDF.js rendering plus PDF generation | Text/link/vector losses explained before export |
| Password protection and decryption | Expansion | Verified qpdf WASM build | Correct-password tests pass, passwords stay local, output reopens independently |
| Metadata editing and removal | Expansion | PDF object library | Supported properties are removed and privacy limits are stated |
| Irreversible redaction | Expansion | Verified raster rebuild or dedicated engine | Covered content is absent from text, objects, attachments, and output metadata as promised |
| Searchable scanned PDF | Expansion | PDF.js, Tesseract.js, PDF text layer | Search coordinates, orientation, and reading order tested |
| Signature-field inspection | Expansion | PDF parser and own reporting | Structural detection is distinguished from cryptographic validation |
| Repair and comparison | Experimental | Dedicated parser/render comparisons | Recoverable cases documented and unrecoverable inputs handled safely |

## Images

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| JPEG, PNG, WebP conversion | Core | Native decode/Canvas, codec when justified | Actual encoded MIME, alpha, orientation, and dimensions checked |
| AVIF conversion | Expansion | Native capability or jSquash WASM | Quality and encode time pass device gate |
| HEIC, TIFF, BMP, ICO imports/exports | Expansion | Selected per-format codec | Separate read/write matrix and artifact licenses verified |
| Animated GIF processing | Expansion | Frame-aware decoder/encoder | Frame timing, loops, disposal, and transparency checked |
| SVG import/export | Expansion | Sanitized SVG and creative scene | External references blocked, raster content disclosed |
| Exact dimensions and aspect ratio | Core | Own math and Canvas | Exported pixels satisfy constraints with explicit crop/pad choice |
| High-quality resize | Core | Native comparison, Pica if justified | Quality corpus and memory comparison support chosen path |
| Crop, fit, fill, pad, straighten | Core | Own geometry and Canvas | Preview geometry matches exported pixels |
| Rotate, flip, mirror | Core | Native Canvas transforms | EXIF orientation and alpha preserved appropriately |
| Compression and maximum file size | Core | Own bounded search plus selected encoder | Final output meets size/quality constraints or explains impossibility |
| Lossless optimization | Expansion | Selected PNG/format optimizer | Decoded-pixel invariants pass where claimed |
| Brightness, contrast, colour, filters | Core | Own Canvas/filter logic | Full-resolution export matches defined preview behavior |
| Blur, pixelation, sharpen | Expansion | Own algorithms or selected shader path | Exported effect coverage and edge behavior tested |
| Text, drawing, shapes, watermark | Core | Own small editor, shared scene when needed | Output positioning, font, and resolution correct |
| Borders, corners, shadows | Expansion | Canvas and shared scene | Alpha and export bounds correct |
| Metadata inspect/remove | Expansion | Selected parser and encode policy | No unsupported claim that every format field is stripped |
| Rename, contact sheet, collage | Core | Own names/layout plus ZIP engine | Collision-safe names, correct order and dimensions |
| Portrait background removal | Expansion | MODNet with Transformers.js | Alpha edges and resource use pass the corpus |
| General background removal | Expansion | BiRefNet Lite ONNX candidate | Difficult subjects, cold load, and phone memory tested |
| Mask refinement and background replacement | Expansion | Own brush/mask composition | Editable alpha mask and full-resolution export agree |
| Watermark layer removal | Expansion | Own editable scene | Only a removable scene element is presented as lossless removal |
| Baked-in mark/object retouch | Experimental | Clone brush or selected inpainting model | Approximation and quality limits visible, model rights checked |
| Denoise and super-resolution | Experimental | Selected local model | Quality gain and memory/latency justify download |

## Creative design

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| Invitations and greeting cards | Expansion | Fabric.js scene and original templates | Text/images editable, export size verified |
| Posters, thumbnails, certificates | Expansion | Shared scene and templates | Presets remain user-adjustable and print intent explained |
| Layers, grouping, lock, ordering | Expansion | Fabric.js with own UI | Keyboard interaction, undo/redo, serialization tested |
| Guides, snapping, align/distribute | Expansion | Own layout rules and scene API | Consistent coordinates at all zoom levels |
| Fonts, shapes, approved illustrations | Expansion | Curated self-hosted assets | Provenance and notices recorded per asset |
| PNG/JPEG/PDF/SVG export | Expansion | Scene renderer and selected writers | Text/vector/raster fidelity declared for each path |
| Import and local project reopening | Expansion | Versioned Lubo scene schema | Missing assets and incompatible versions handled clearly |

## Spreadsheets and Office documents

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| CSV/TSV preview and conversion | Core | Own workflow plus selected parser | Quotes, delimiters, encodings, leading zeros, and dates preserved as configured |
| XLSX preview and CSV export | Core | ExcelJS, SheetJS only for justified formats | Sheet selection and value/type policy explicit |
| Create styled XLSX from data | Core | ExcelJS | Types, styles, width, headers, and generated workbook validated |
| Split/extract sheets and rows | Core | Spreadsheet engine plus own partition rules | Correct sheets/ranges with formula-reference limitations identified |
| Merge compatible tables | Core | Own schema mapping plus spreadsheet engine | Header alignment and incompatible columns reviewed |
| Duplicate/blank cleanup | Core | Own deterministic data rules | Preview of changes and explicit case/whitespace/type policy |
| Select, sort, rename, trim columns | Core | Own data transformations | Stable row associations and no accidental type coercion |
| Readable table PDF | Core | ExcelJS plus jsPDF/AutoTable | Repeated headers, wrapped cells, readable font, and wide-table pagination |
| Supported styled-sheet PDF | Expansion | Explicit style mapping and layout | Supported-cell corpus visually compared with reference |
| Formula recalculation | Experimental | Separately evaluated calculation engine | Formula coverage, rights, and cached-result behavior verified |
| DOCX/text/Markdown extraction | Expansion | AnyDoc WASM, native text parsing | Content and reading order limitations documented |
| DOCX to semantic HTML | Expansion | Mammoth if needed beyond AnyDoc | Sanitized output, blocked remote resources, formatting limits visible |
| DOCX visual preview and PDF | Experimental | docx-preview and tested print/export path | Pagination and table/font coverage passes reference corpus |
| Text/Markdown to PDF/DOCX | Expansion | Sanitized parser, PDF writer, docx | Tables, links, headings, and font wrapping tested |
| Invoice/resume/report generation | Expansion | Own templates and document writers | Inputs validated and every generated page inspected |
| Images/simple content to PPTX | Expansion | PptxGenJS | Slides open independently with intended dimensions and content |
| PPTX text/media extraction | Expansion | AnyDoc or narrowly scoped OOXML reader | Supported content types and original ordering declared |
| Imported PPTX visual PDF export | Experimental | Separately evaluated renderer | Reference layout/font/chart comparisons required |
| Legacy DOC/XLS/PPT, ODF, EPUB | Experimental | Format-specific selected parser | Admit individual transformations and verify format/license scope |

Full Excel layout, arbitrary paragraph editing inside PDF, and faithful Office round trips each require a specific compatibility contract. Do not imply these from successful parsing or document generation.

## OCR and optional AI

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| Image OCR and text correction | Expansion | Tesseract.js and own editor | Accuracy measured against known text |
| Scanned-PDF OCR | Expansion | PDF.js render then sequential OCR | Page order, language data, rotation, and memory checked |
| Text cleanup and reformatting | Expansion | Own deterministic operations | Predictable transformations with preview |
| Local summarization/rewriting | Experimental | WebLLM or selected Transformers model | Useful quality, bounded context, cancel, exact model rights |
| Chat with selected documents | Experimental | Local extraction/retrieval plus model | Source references and answer-quality evaluation |
| Local image generation | Experimental | Selected WebGPU model/runtime | Device-specific cold/warm evidence, memory, and model terms |

## Archives and general file utilities

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| ZIP creation and batch output | Core | zip.js | Independent extraction and matching contents/hashes |
| Browse and selected ZIP extraction | Core | zip.js and own file list | Expanded-byte/entry/time limits and cancellation |
| Password-protected ZIP | Expansion | zip.js | Encryption compatibility and incorrect-password handling |
| GZIP stream compression | Expansion | Native CompressionStream if supported | Valid decoded bytes with compatibility fallback |
| TAR/7z/RAR extraction | Expansion | Reviewed libarchive WASM | Exact build format coverage and bundled notices checked |
| File information and SHA-256 | Core | Own inspection and native Web Crypto | Correct known vectors, input-size memory gate |
| Batch renaming | Core | Own naming rules | Preview, collisions, and archive-safe output names |

RAR creation is outside the proposed scope. Advanced archive compression, huge archives, and nested extraction require separate evaluation.

## Quick access and future video

| Capability | Phase | Proposed implementation | Acceptance condition |
| --- | --- | --- | --- |
| Installed offline entry point | Future M5 | PWA and explicit tool packs | Cache readiness, eviction, update, and cold offline tests |
| Browser quick launcher | Future M5 | MV3 popup and side panel | No heavy job owned by ephemeral popup |
| Form preparation and attachment | Future M5 | Shared engine and permitted content script | Explicit destination attachment, compatibility matrix, save fallback |
| Clipboard/context menus | Future M5 | Host APIs on user action | Least required permissions, formats and origin rules checked |
| Optional floating web view | Future M5 | Document Picture-in-Picture when supported | Opener lifetime and fallback behavior clear |
| Desktop tray/shortcut mini app | Future M6 | Tauri host candidate | Measured footprint, permission limits, Windows/macOS behavior |
| Trim, mute, resize, speed, convert | Future M7 | WebCodecs plus mux/demux or FFmpeg WASM | Exact codec/build support, quality, short-clip device limits |
| Text overlays and simple transitions | Future M7 | Shared preview scene and video renderer | Preview/export consistency and memory gate |
| Captions and audio extraction | Future M7 | Local speech model and media engine | Model rights, timing accuracy, and resource measurements |

## Evidence and admission

The research files provide primary sources for engine capabilities and license candidates. Detailed acceptance procedures are in the benchmark and delivery plans. Phase labels express priority, rather than a guarantee that every candidate will pass. An operation can be narrowed or deferred when output or device evidence fails its contract.

## Deployment implementation status

Vercel import configuration now declares the Astro static build, full build pipeline, matching security headers and fresh service-worker/manifest cache rules. Canonical URLs use the selected deployment origin. These are implementation/configuration checks, not live deployment verification. See [deployment handoff](vercel-deployment.md).

## OCR and optional-model decision update

OCR remains an expansion gate. Benchmark the official PaddleOCR.js mobile/tiny pipeline against Tesseract before choosing the default. Local document embeddings are the first additional model experiment, followed by optional background removal/audio/text generation only after their quality, size, licensing and device gates. See [browser AI review](research/browser-ai.md). No OCR or LLM route was added to the core release.

Offline preparation now exposes saved-resource progress and bounded download failure. The shared page prevents duplicate preparation clicks. Generated-worker protocol checks cover completion and a stalled download without claiming physical-device/offline acceptance.

## Implemented expansion: Wave A

Favourites and recent tool IDs, a bounded first-image original preview, dimension presets and target-size controls are implemented. PDF reorder/reverse requires a complete unique page permutation; page numbering adds positive Latin digits at the displayed bottom centre; metadata removal deletes the standard Info dictionary and catalogue XMP only. It does not remove personal information from page content, annotations or attachments. Existing input/output limits and disposable-worker cancellation apply. See [expansion evidence](evidence/expansion-wave-a.json) and [the delivery plan](next-release-plan.md) for verification and remaining gates.

## Next expansion priority: visual editing

Direct canvas editing and background-removal feasibility now precede further standalone format expansion. The planned workflow combines crop/adjust, text/shapes/layers, undo/redo, foreground selection and mask correction in one workspace. These capabilities are not shipped by this documentation update. Editable watermark-layer deletion and flattened-image retouch remain separate operations. See [supported inputs, prototype limits and acceptance conditions](visual-editor-plan.md).
