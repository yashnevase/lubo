# Browser OCR and AI admission review

Reviewed on 13 December 2026. This is a candidate review, not a deployed capability or inference benchmark. Lubo currently extracts selectable PDF text but ships no OCR or chat model. No production dependency or model weights were added by this review.

## OCR decision

Prioritize a comparison of PaddleOCR's mobile/tiny text-detection and recognition pipeline with Tesseract.js. PaddleOCR.js is an official browser SDK, so browser integration no longer requires assuming the Python pipeline can run unchanged in JavaScript. Do not replace one unmeasured default with another. Keep engine selection behind a common OCR result contract containing text, polygons, confidence, language/model identifiers and warnings.

The inspected npm package @paddleocr/paddleocr-js 0.4.2 declares Apache-2.0 and depends on ONNX Runtime Web, OpenCV.js, js-yaml and clipper-lib. It supports worker execution and explicit WASM/WebGPU selection. Its automatic backend attempts WebGPU and then WASM. The inspected built-in v5 language map covers English, Chinese, traditional Chinese and Japanese through its preset pair. This does not establish browser support for every language advertised by the larger PaddleOCR ecosystem. Other scripts require a validated recognition model/dictionary and end-to-end benchmark.

The package includes v5 mobile and v6 small/tiny preset names. Select the actual model artifacts after comparing supported scripts and output quality. Do not assume the version name determines the best browser default. Custom models use uncompressed tar archives with matching model names and ONNX/config files. Pin artifact hashes and revisions before admission.

[PaddleOCR browser documentation](https://www.paddleocr.ai/latest/en/version3.x/inference_deployment/cross_platform/browser.html), [SDK source](https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js), [published package metadata](https://registry.npmjs.org/@paddleocr%2fpaddleocr-js/0.4.2).

Tesseract.js 7.0.0 remains a useful comparison/fallback candidate. It is an Apache-2.0 WASM wrapper for Tesseract and accepts images rather than PDFs directly. Render bounded PDF pages sequentially through the existing PDF engine for either OCR candidate. Compare clean scans, screenshots, rotated text, receipts and mixed-layout pages using exact fixture transcriptions. Tesseract language packs and Paddle recognition dictionaries are separate asset/license inputs.

[Tesseract scope](https://github.com/naptha/tesseract.js#project-scope), [local asset configuration](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md).

## Integration findings

The inspected Paddle package is about 23.8 MB unpacked, including source maps; that is not the browser transfer size. Its emitted worker is 11,341,486 bytes before compression, with OpenCV code, and model/runtime assets are additional. Package defaults reference external model hosting and a CDN WASM fallback. Lubo must explicitly self-host/version selected models, runtime WASM and workers, with no silent remote-model fallback.

The emitted worker contains three new Function calls. Their presence is a compatibility signal, not proof that those branches execute. Test against the current CSP before admission. Prefer a compatible build over adding unsafe-eval to the whole product. WASM threading may need cross-origin isolation, which also needs a separate compatibility test. Do not enable more threads merely because an SDK example does so.

Run OCR in a disposable worker, one bounded page/image at a time. Offer an explicit engine download with total bytes and cancellation. A model-cache action may store weights after consent; it must not persist user content. Verify cold/warm timings, actual memory, character error rate, reading order, cancellation and offline operation before adding a public tool route.

## Other useful local models

Artifact sizes below come from model repository metadata at the revisions in [candidate evidence](../evidence/browser-ai-candidates.json). They are selected weight files, not total download or runtime-memory requirements. No inference was run during this review.

| Task | Candidate | Selected artifact size | Admission decision |
| --- | --- | --- | --- |
| Semantic search over local text | Xenova/all-MiniLM-L6-v2, int8 | 22,972,370 bytes | Strong first experiment for local document search; it does not generate answers |
| Short rewriting or extraction suggestions | HuggingFaceTB/SmolLM2-360M-Instruct, q4f16 | 272,737,275 bytes | Optional experiment on eligible devices, with user review of generated content |
| Larger small-chat experiment | onnx-community/Qwen3-0.6B-ONNX, q4f16 | 569,789,750 bytes | Higher download/memory budget; converted repository license metadata is absent and needs explicit provenance/license review |
| English audio transcription | Xenova/whisper-tiny.en, quantized encoder + merged decoder | 40,852,295 bytes combined | Separate opt-in audio experiment with its own accuracy and long-audio limits |
| Background removal | onnx-community/BiRefNet_lite-ONNX, fp16 | 114,538,221 bytes | Separate alpha-edge/quality and memory experiment |

The inspected MiniLM, SmolLM2 and Whisper cards declare Apache-2.0. BiRefNet Lite declares MIT. Qwen's upstream card declares Apache-2.0, which is not a substitute for checking converted artifacts and included notices. Model-card metadata is preliminary, not a completed redistribution audit.

[MiniLM](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [SmolLM2](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct), [Qwen ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX), [Qwen upstream](https://huggingface.co/Qwen/Qwen3-0.6B), [Whisper](https://huggingface.co/Xenova/whisper-tiny.en), [BiRefNet Lite](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX).

Transformers.js is a runtime for multiple task types, not a single model. Quantization availability and supported operators vary by artifact. WebGPU eligibility must be checked per device, with WASM where practical. WebLLM is another candidate for a dedicated chat experience, with a separate model format and WebGPU requirements. Start with one runtime per task family and avoid downloading duplicate runtimes to the home page.

[Transformers.js](https://huggingface.co/docs/transformers.js), [quantization](https://huggingface.co/docs/transformers.js/guides/dtypes), [local model settings](https://huggingface.co/docs/transformers.js/api/env), [WebLLM](https://github.com/mlc-ai/web-llm).

Free/open weights fit Lubo only when redistribution rights, browser output quality, device eligibility and asset hosting all fit. Inference uses the visitor's memory and compute, while initial downloads still cost bandwidth/storage. Ordinary resize, compression, archive and structural PDF operations remain deterministic and do not need an LLM.
