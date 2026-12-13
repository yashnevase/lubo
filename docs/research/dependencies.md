# Dependency and licensing research

Researched on 2026-12-13. Status is candidate evaluation. No dependencies were installed or executed. Registry manifests and selected upstream license files were read over HTTPS. This document records evidence and admission requirements for a future implementation.

## Selection policy

Prefer native browser APIs when their measured quality and compatibility meet the tool's requirements. Select one library per capability where practical. Prefer MIT, BSD, Apache-2.0, and similarly permissive terms, preserving the notices they require. A library's headline license covers only the material to which that license applies. Compiled codecs, optional packages, model weights, fonts, templates, and build tooling need separate records.

Own JavaScript avoids adding a third-party implementation for that operation. Own WebAssembly can still incorporate upstream source and linked libraries with their own terms. Free access and a noncommercial launch do not establish redistribution or public-hosting permission for a model. Evaluate the actual terms and artifact.

## Direct candidate snapshot

These are versions returned by npm's `latest` metadata on the research date. They are evidence identifiers, not approved production pins. Package Node engine requirements also differ from browser runtime support.

| Package | Observed version | Declared license | Important admission detail |
| --- | --- | --- | --- |
| pdf-lib | 1.17.1 | MIT | Four runtime dependency ranges |
| pdfjs-dist | 6.5.438 | Apache-2.0 | Optional `@napi-rs/canvas ^1.0.13` |
| @jsquash/webp | 1.5.0 | Apache-2.0 | WASM codec and feature detector |
| pica | 10.0.3 | MIT | Two runtime dependency ranges |
| @zip.js/zip.js | 2.25.1 | BSD-3-Clause | No declared npm dependencies in inspected manifest |
| exceljs | 4.4.0 | MIT | Includes ZIP, XML, CSV, stream, and archive dependencies |
| jspdf | 4.2.1 | MIT | Optional HTML/SVG rendering helpers |
| jspdf-autotable | 5.0.9 | MIT | Peer dependency accepts jsPDF major versions 2, 3, or 4 |
| fabric | 7.4.0 | MIT | Optional `jsdom ^26.1.0` and `canvas ^3.2.0` |
| tesseract.js | 7.0.0 | Apache-2.0 | Separate core, workers, and language-data artifacts |
| @huggingface/transformers | 4.3.2 | Apache-2.0 | Browser and native runtime dependencies |
| @mlc-ai/web-llm | 0.2.89 | Apache-2.0 | Separate MLC runtime, grammar, and tokenizer packages |

Registry metadata supplies exact manifests for independent inspection. The remaining rows can be inspected through the same package/version endpoint pattern. [PDF.js manifest](https://registry.npmjs.org/pdfjs-dist/6.5.438), [zip.js manifest](https://registry.npmjs.org/@zip.js%2fzip.js/2.25.1), [ExcelJS manifest](https://registry.npmjs.org/exceljs/4.4.0), [Fabric manifest](https://registry.npmjs.org/fabric/7.4.0), [WebLLM manifest](https://registry.npmjs.org/@mlc-ai%2fweb-llm/0.2.89)

SheetJS Community Edition declares Apache-2.0, while Pro has separate terms. Select an official CE release source during dependency admission and record its exact artifact and provenance. No SheetJS package version was selected during this research. [SheetJS license](https://docs.sheetjs.com/docs/miscellany/license/)

## Five sampled dependency chains

The following samples inspect actual version manifests. Versions chosen to satisfy ranges illustrate the chain. A package manager has not resolved a graph, so these samples cannot establish the final installed versions or complete license closure.

1. **PDF manipulation.** `pdf-lib 1.17.1` declares `pako ^1.0.11`, `tslib ^1.11.1`, `@pdf-lib/upng ^1.0.1`, and `@pdf-lib/standard-fonts ^1.0.0`. Inspected versions `pako 1.0.11` declare `MIT AND Zlib`, `tslib 1.11.1` declares Apache-2.0, and the two PDF-lib packages at 1.0.1 and 1.0.0 declare MIT. Both latter packages also reference pako. Font data and bundled source notices still need artifact inspection. [Root manifest](https://registry.npmjs.org/pdf-lib/1.17.1), [pako manifest](https://registry.npmjs.org/pako/1.0.11), [font package](https://registry.npmjs.org/@pdf-lib%2fstandard-fonts/1.0.0)

2. **Image resizing.** `pica 10.0.3` declares `glur ^2.0.0` and `multimath ^3.0.0`. Inspected `glur 2.0.0` and `multimath 3.0.0` both declare MIT. Multimath also references glur. These compact dependency relationships make Pica a useful benchmark candidate, without establishing its delivered bundle size. [Pica manifest](https://registry.npmjs.org/pica/10.0.3), [multimath manifest](https://registry.npmjs.org/multimath/3.0.0)

3. **WebP encoding.** `@jsquash/webp 1.5.0` declares `wasm-feature-detect ^1.2.11`. Inspected compatible version 1.8.0 declares Apache-2.0. jSquash's root license is Apache-2.0, but the WASM file contains a compiled codec whose source, linked components, and notices require inspection. npm dependency metadata cannot expose every component compiled into a binary. [Package manifest](https://registry.npmjs.org/@jsquash%2fwebp/1.5.0), [detector manifest](https://registry.npmjs.org/wasm-feature-detect/1.8.0), [upstream license](https://github.com/jamsinclair/jSquash/blob/main/LICENSE)

4. **Generated PDFs.** `jspdf 4.2.1` declares `fflate ^0.8.1`, `fast-png ^6.2.0`, and `@babel/runtime ^7.28.6`. Inspected fflate 0.8.1 and fast-png 6.2.0 declare MIT. Fast-png declares pako, iobuffer, and type-package ranges, so further traversal is required. Optional canvg, core-js, DOMPurify, and html2canvas need inclusion decisions. DOMPurify 3.3.1 declares `MPL-2.0 OR Apache-2.0`, permitting selection of its Apache alternative subject to those terms. [jsPDF manifest](https://registry.npmjs.org/jspdf/4.2.1), [PNG manifest](https://registry.npmjs.org/fast-png/6.2.0), [DOMPurify manifest](https://registry.npmjs.org/dompurify/3.3.1)

5. **Browser AI.** `@huggingface/transformers 4.3.2` declares sharp, onnxruntime-node, ONNX Runtime Web, Jinja, and tokenizers. The web runtime is pinned to `1.31.0-dev.20260914-8d85527a0`, which declares MIT and further dependency ranges. The inspected sharp 0.35.4 manifest declares Apache-2.0 and platform-specific optional binaries. Verify browser exports and produced chunks to establish which artifacts are actually shipped. Native package presence in a manifest alone does not prove browser delivery. [Transformers manifest](https://registry.npmjs.org/@huggingface%2ftransformers/4.3.2), [web-runtime manifest](https://registry.npmjs.org/onnxruntime-web/1.31.0-dev.20260914-8d85527a0), [sharp manifest](https://registry.npmjs.org/sharp/0.35.4)

Tesseract.js 7.0.0 and inspected core 7.0.0 both declare Apache-2.0. Language-data files remain separate audit inputs. ExcelJS's JSZip dependency is dual-licensed, with inspected JSZip 3.10.1 declaring `MIT OR GPL-3.0-or-later`. Record selection of the MIT alternative if used. [OCR manifest](https://registry.npmjs.org/tesseract.js/7.0.0), [JSZip manifest](https://registry.npmjs.org/jszip/3.10.1)

## Models, fonts, and creative assets

BiRefNet Lite ONNX declares MIT and Xenova MODNet declares Apache-2.0. Pin the exact model revision, processor configuration, exported weights, tokenizer where applicable, and upstream terms. Record download sizes and hashes after choosing artifacts. A model-card badge is preliminary evidence, with provenance and file contents still requiring admission review. [BiRefNet model](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX), [MODNet model](https://huggingface.co/Xenova/modnet)

An inspected Inter license file uses SIL OFL 1.1. Preserve its license when bundling font files and review any reserved font names before modification. Keep fonts self-hosted. Curate original templates and selected CC0 assets with source, creator, license, retrieval date, and modification records. Search-site metadata alone cannot establish permission for every asset. [Inter license](https://github.com/rsms/inter/blob/master/LICENSE.txt), [Openclipart policy](https://openclipart.org/faq), [Openverse limitations](https://openverse.org/about)

## Admission and release acceptance

Before implementation dependencies are admitted, produce a resolved lockfile, inspect package contents and lifecycle scripts, and generate a full dependency inventory. Record required license texts, notices, selected dual-license alternatives, modifications, artifact hashes, advisories, and browser build evidence. Separate development-only tools from distributed JavaScript, workers, WASM, models, fonts, and templates.

Before release, compare the production bundle against the inventory, verify worker and offline assets, review security advisories with affected-version evidence, and test interoperability and performance. Each dependency upgrade repeats the relevant checks. Remaining gaps are the unresolved transitive graph, compiled-code notices, optional-package inclusion, selected model revisions, security-advisory audit, actual browser compatibility, and measured size or speed.
