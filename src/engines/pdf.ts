import type { PDFDocument, PDFPage } from "pdf-lib";

type Report = (value: number, label: string) => void;
type Result = { name: string; blob: Blob; details: string };
type DrawingCanvas = HTMLCanvasElement | OffscreenCanvas;
type CanvasEntry = {
  canvas: DrawingCanvas | null;
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
};

const MAX_BYTES = 100 * 1024 * 1024;
const MAX_PAGES = 300;
const MAX_RENDER_PAGES = 50;
// Match the exact pdfjs-dist pin and the asset directory produced by prepare.
const PDFJS_ASSET_BASE = "/pdfjs/6.5.438/";
const MAX_IMAGE_PIXELS = 24_000_000;
const A4 = [595.28, 841.89] as const;

/** Page numbers are one-based at the interface and zero-based in the engine. */
export function parsePageRange(
  value: string,
  pageCount: number,
  allowAll = false,
): number[] {
  const input = value.trim();
  if (!input) {
    if (allowAll) return Array.from({ length: pageCount }, (_, index) => index);
    throw new Error("Enter page numbers, for example 1-3, 5.");
  }
  const pages = new Set<number>();
  for (const part of input.split(",")) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match)
      throw new Error("Use page numbers and ranges, for example 1-3, 5.");
    const first = Number(match[1]);
    const last = Number(match[2] ?? match[1]);
    if (first < 1 || last < first || last > pageCount) {
      throw new Error(
        `Choose pages between 1 and ${pageCount}, with each range in ascending order.`,
      );
    }
    for (let page = first; page <= last; page++) pages.add(page - 1);
  }
  return [...pages];
}

function filename(file: File, suffix: string, extension = "pdf"): string {
  return `${file.name.replace(/\.[^.]+$/, "") || "document"}-${suffix}.${extension}`;
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}

function checkPages(count: number): void {
  if (!count) throw new Error("This PDF has no pages.");
  if (count > MAX_PAGES)
    throw new Error(`Use a document with at most ${MAX_PAGES} pages.`);
}

async function readPdf(
  file: File,
  library: typeof import("pdf-lib"),
): Promise<PDFDocument> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = new TextDecoder().decode(bytes.subarray(0, 1024));
  if (!signature.includes("%PDF-"))
    throw new Error("Choose a valid PDF document.");
  try {
    const document = await library.PDFDocument.load(bytes, {
      updateMetadata: false,
    });
    checkPages(document.getPageCount());
    return document;
  } catch (error) {
    if (error instanceof Error && /encrypt/i.test(error.message)) {
      throw new Error(
        "Password-protected PDFs need to be decrypted before using this tool.",
      );
    }
    throw new Error(
      error instanceof Error && /at most|no pages/.test(error.message)
        ? error.message
        : "This PDF could not be read. It may be damaged or use an unsupported feature.",
    );
  }
}

function canvas(width: number, height: number): DrawingCanvas {
  if (typeof OffscreenCanvas !== "undefined")
    return new OffscreenCanvas(width, height);
  if (typeof document === "undefined")
    throw new Error("Image rendering is unavailable in this browser.");
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return element;
}

// PDF.js creates temporary surfaces while rendering images and transparency.
// Its default DOM factory cannot run inside our dedicated processing worker.
class LocalCanvasFactory {
  create(width: number, height: number): CanvasEntry {
    if (width <= 0 || height <= 0 || width * height > MAX_IMAGE_PIXELS) {
      throw new Error("A PDF drawing surface is too large to render safely.");
    }
    const surface = canvas(width, height);
    return {
      canvas: surface,
      context: surface.getContext("2d") as CanvasEntry["context"],
    };
  }

  reset(entry: CanvasEntry, width: number, height: number): void {
    if (!entry.canvas || width <= 0 || height <= 0)
      throw new Error("Invalid PDF render surface.");
    entry.canvas.width = width;
    entry.canvas.height = height;
  }

  destroy(entry: CanvasEntry): void {
    if (entry.canvas) entry.canvas.width = entry.canvas.height = 0;
    entry.canvas = null;
    entry.context = null;
  }

  getNoAlphaContext(surface: DrawingCanvas): CanvasEntry["context"] {
    return surface.getContext("2d", { alpha: false }) as CanvasEntry["context"];
  }
}

// Returning "none" selects PDF.js's software transfer-map and mask fallbacks,
// following its no-DOM filter contract rather than creating SVG filter nodes.
class LocalFilterFactory {
  addFilter(): string {
    return "none";
  }
  addHCMFilter(): string {
    return "none";
  }
  addAlphaFilter(): string {
    return "none";
  }
  addLuminosityFilter(): string {
    return "none";
  }
  addKnockoutFilter(): string {
    return "none";
  }
  addHighlightHCMFilter(): string {
    return "none";
  }
  addSelectionHCMFilter(): string {
    return "none";
  }
  addSelectionFilter(): string {
    return "none";
  }
  createSelectionStyle(): null {
    return null;
  }
  destroy(): void {}
}

async function toBlob(
  surface: DrawingCanvas,
  type = "image/png",
  quality = 0.9,
): Promise<Blob> {
  if (
    typeof OffscreenCanvas !== "undefined" &&
    surface instanceof OffscreenCanvas
  ) {
    return surface.convertToBlob({ type, quality });
  }
  const element = surface as HTMLCanvasElement;
  return new Promise((resolve, reject) =>
    element.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("The browser could not export this image.")),
      type,
      quality,
    ),
  );
}

async function imagePages(files: File[], report: Report): Promise<Result[]> {
  const library = await import("pdf-lib");
  const output = await library.PDFDocument.create();
  for (const [index, file] of files.entries()) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Images to PDF accepts JPEG, PNG, and WebP images.");
    }
    if (typeof createImageBitmap === "undefined")
      throw new Error("This browser does not support local image decoding.");
    const { inspectImageHeader } = await import("./image");
    const header = inspectImageHeader(
      new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer()),
      file.size,
    );
    if (header.width * header.height > MAX_IMAGE_PIXELS)
      throw new Error(
        "Resize images larger than 24 megapixels before making a PDF.",
      );
    const image = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    let surface: DrawingCanvas | undefined;
    try {
      if (image.width * image.height > MAX_IMAGE_PIXELS) {
        throw new Error(
          "Resize images larger than 24 megapixels before making a PDF.",
        );
      }
      surface = canvas(image.width, image.height);
      const context = surface.getContext("2d") as
        CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (!context)
        throw new Error("Image rendering is unavailable in this browser.");
      context.drawImage(image, 0, 0);
      const encoded = await toBlob(surface);
      const embedded = await output.embedPng(await encoded.arrayBuffer());
      const landscape = image.width > image.height;
      const [width, height] = landscape ? [A4[1], A4[0]] : A4;
      const page = output.addPage([width, height]);
      const scale = Math.min(
        (width - 48) / image.width,
        (height - 48) / image.height,
      );
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;
      page.drawImage(embedded, {
        x: (width - drawWidth) / 2,
        y: (height - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
      report(
        Math.round(((index + 1) / files.length) * 90),
        `Added image ${index + 1} of ${files.length}`,
      );
    } finally {
      image.close();
      if (surface) surface.width = surface.height = 1;
    }
  }
  return [
    {
      name: "images.pdf",
      blob: pdfBlob(await output.save()),
      details: `${files.length} A4 pages · images fitted with margins`,
    },
  ];
}

async function renderOrExtract(
  operation: string,
  file: File,
  options: Record<string, string>,
  report: Report,
): Promise<Result[]> {
  const compressing = operation === "compress-pdf";
  const quality = Number(options.quality ?? "65");
  if (
    compressing &&
    (!Number.isFinite(quality) || quality < 30 || quality > 95)
  ) {
    throw new Error("Choose PDF image quality between 30 and 95.");
  }
  if (compressing && options.pages?.trim()) {
    throw new Error(
      "Compress PDF processes the whole document. Extract selected pages first if needed.",
    );
  }
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  if (typeof Worker === "undefined")
    throw new Error("This browser cannot start the local PDF renderer.");
  // Supplying the parser port avoids PDF.js's default worker initializer,
  // which consults window.location and cannot run in a dedicated worker.
  const parserWorker = new Worker(worker.default, { type: "module" });
  pdfjs.GlobalWorkerOptions.workerPort = parserWorker;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: new URL(`${PDFJS_ASSET_BASE}wasm/`, globalThis.location.href).href,
    standardFontDataUrl: new URL(
      `${PDFJS_ASSET_BASE}standard_fonts/`,
      globalThis.location.href,
    ).href,
    cMapUrl: new URL(`${PDFJS_ASSET_BASE}cmaps/`, globalThis.location.href)
      .href,
    cMapPacked: true,
    useWorkerFetch: true,
    CanvasFactory: LocalCanvasFactory,
    FilterFactory: LocalFilterFactory,
    disableWorkerRendering: true,
    stopAtErrors: true,
    useSystemFonts: false,
    disableFontFace: true,
  });
  const pdf = await task.promise.catch(async () => {
    await task.destroy();
    pdfjs.GlobalWorkerOptions.workerPort = null;
    parserWorker.terminate();
    throw new Error(
      "This PDF could not be opened. Check that it is valid and has no password.",
    );
  });
  const results: Result[] = [];
  const text: string[] = [];
  try {
    checkPages(pdf.numPages);
    const pages = parsePageRange(options.pages ?? "", pdf.numPages, true);
    if (
      (operation === "pdf-to-images" || compressing) &&
      pages.length > MAX_RENDER_PAGES
    ) {
      throw new Error(
        compressing
          ? "Compress a PDF with at most 50 pages. Split a larger document first."
          : "Export at most 50 PDF pages to images at a time. Choose a smaller page range.",
      );
    }
    const compressedPdf = compressing
      ? await (await import("pdf-lib")).PDFDocument.create()
      : null;
    let outputBytes = 0;
    for (const [index, number] of pages.entries()) {
      const page = await pdf.getPage(number + 1);
      if (operation === "text-from-pdf") {
        const content = await page.getTextContent();
        const lines = content.items
          .map((item) =>
            "str" in item ? `${item.str}${item.hasEOL ? "\n" : " "}` : "",
          )
          .join("");
        text.push(`Page ${number + 1}\n${lines.trim()}`);
      } else {
        const viewport = page.getViewport({ scale: compressing ? 1.2 : 1.5 });
        const width = Math.ceil(viewport.width);
        const height = Math.ceil(viewport.height);
        if (width * height > MAX_IMAGE_PIXELS)
          throw new Error(
            "A page is too large to render safely. Try a smaller page size.",
          );
        const surface = canvas(width, height);
        try {
          const context = surface.getContext(
            "2d",
          ) as CanvasRenderingContext2D | null;
          if (!context)
            throw new Error("Page rendering is unavailable in this browser.");
          await page.render({
            canvasContext: context,
            canvas: surface as HTMLCanvasElement,
            viewport,
          }).promise;
          const blob = await toBlob(
            surface,
            compressing ? "image/jpeg" : "image/png",
            quality / 100,
          );
          outputBytes += blob.size;
          if (outputBytes > MAX_BYTES)
            throw new Error(
              "The rendered images exceed 100 MB. Export a smaller page range.",
            );
          if (compressedPdf) {
            if (blob.type !== "image/jpeg")
              throw new Error(
                "This browser cannot encode JPEG pages for PDF compression.",
              );
            const embedded = await compressedPdf.embedJpg(
              await blob.arrayBuffer(),
            );
            const dimensions = page.getViewport({ scale: 1 });
            const compressedPage = compressedPdf.addPage([
              dimensions.width,
              dimensions.height,
            ]);
            compressedPage.drawImage(embedded, {
              x: 0,
              y: 0,
              width: dimensions.width,
              height: dimensions.height,
            });
          } else {
            results.push({
              name: filename(file, `page-${number + 1}`, "png"),
              blob,
              details: `${width} × ${height} px · page ${number + 1}`,
            });
          }
        } finally {
          surface.width = surface.height = 1;
        }
      }
      page.cleanup();
      report(
        Math.round(((index + 1) / pages.length) * 95),
        `Processed page ${index + 1} of ${pages.length}`,
      );
    }
    if (operation === "text-from-pdf") {
      const meaningful = text.some((value) =>
        value.replace(/^Page \d+\n/, "").trim(),
      );
      if (!meaningful)
        throw new Error(
          "No selectable text was found. Scanned pages need OCR, which is outside this release.",
        );
      results.push({
        name: filename(file, "text", "txt"),
        blob: new Blob([text.join("\n\n")], {
          type: "text/plain;charset=utf-8",
        }),
        details: `${pages.length} pages · selectable text, reading order may vary`,
      });
    }
    if (compressedPdf) {
      report(98, "Checking the compressed result");
      return [
        selectCompressedPdf(
          file,
          pdfBlob(await compressedPdf.save()),
          pages.length,
        ),
      ];
    }
    return results;
  } finally {
    await task.destroy();
    pdfjs.GlobalWorkerOptions.workerPort = null;
    parserWorker.terminate();
  }
}

export function selectCompressedPdf(
  original: File,
  candidate: Blob,
  pageCount: number,
): Result {
  if (candidate.size >= original.size) {
    return {
      name: filename(original, "original-retained"),
      blob: original,
      details:
        "No reduction at this quality · original retained with its existing content",
    };
  }
  const reduction = Math.round((1 - candidate.size / original.size) * 100);
  return {
    name: filename(original, "compressed"),
    blob: candidate,
    details: `${pageCount} image-based pages · ${reduction}% smaller · selectable text, forms, links, vectors, and accessibility structure removed`,
  };
}

export async function processPdf(
  operation: string,
  files: File[],
  options: Record<string, string>,
  report: Report,
): Promise<Result[]> {
  if (!files.length) throw new Error("Choose files before processing.");
  if (files.some((file) => !file.size))
    throw new Error("Empty files cannot be processed.");
  if (files.reduce((size, file) => size + file.size, 0) > MAX_BYTES)
    throw new Error("Choose files totaling at most 100 MB.");
  if (files.length > MAX_PAGES) throw new Error("Choose at most 300 files.");
  report(0, "Loading the local PDF engine");
  if (operation === "images-to-pdf") return imagePages(files, report);
  if (operation !== "merge-pdf" && files.length !== 1)
    throw new Error("Choose one PDF for this operation.");
  if (
    operation === "pdf-to-images" ||
    operation === "text-from-pdf" ||
    operation === "compress-pdf"
  )
    return renderOrExtract(operation, files[0], options, report);

  const library = await import("pdf-lib");
  if (operation === "merge-pdf") {
    if (files.length < 2) throw new Error("Choose at least two PDFs to merge.");
    const merged = await library.PDFDocument.create();
    for (const [index, file] of files.entries()) {
      const input = await readPdf(file, library);
      if (merged.getPageCount() + input.getPageCount() > MAX_PAGES)
        throw new Error("The merged result must contain at most 300 pages.");
      const copied = await merged.copyPages(input, input.getPageIndices());
      copied.forEach((page) => merged.addPage(page));
      report(
        Math.round(((index + 1) / files.length) * 90),
        `Merged PDF ${index + 1} of ${files.length}`,
      );
    }
    return [
      {
        name: "merged.pdf",
        blob: pdfBlob(await merged.save()),
        details: `${merged.getPageCount()} pages · file order preserved`,
      },
    ];
  }

  const input = await readPdf(files[0], library);
  let output = input;
  let suffix: string;
  let details: string;
  if (operation === "split-pdf" || operation === "remove-pdf-pages") {
    const selected = parsePageRange(options.pages ?? "", input.getPageCount());
    const keep =
      operation === "split-pdf"
        ? selected
        : input.getPageIndices().filter((page) => !selected.includes(page));
    if (!keep.length)
      throw new Error("Keep at least one page in the document.");
    output = await library.PDFDocument.create();
    const copied = await output.copyPages(input, keep);
    copied.forEach((page) => output.addPage(page));
    suffix = operation === "split-pdf" ? "extracted" : "pages-removed";
    details = `${keep.length} pages · source document preserved`;
  } else if (operation === "reorder-pdf") {
    const mode = options.order || "reverse";
    if (!["reverse", "custom"].includes(mode))
      throw new Error("Choose reverse or custom page order.");
    const order =
      mode === "reverse"
        ? input.getPageIndices().reverse()
        : (options.pages || "")
            .split(",")
            .flatMap((part) => parsePageRange(part, input.getPageCount()));
    if (
      order.length !== input.getPageCount() ||
      new Set(order).size !== order.length
    ) {
      throw new Error("Include every page exactly once, for example 3, 1-2.");
    }
    output = await library.PDFDocument.create();
    (await output.copyPages(input, order)).forEach((page) =>
      output.addPage(page),
    );
    suffix = "reordered";
    details = `${order.length} pages in the requested order · document-level forms and bookmarks may change`;
  } else if (operation === "clean-pdf-metadata") {
    if (input.context.trailerInfo.Info) {
      const info = input.context.trailerInfo.Info;
      if (info instanceof library.PDFRef) input.context.delete(info);
      input.context.trailerInfo.Info = undefined;
    }
    const xmp = input.catalog.get(library.PDFName.of("Metadata"));
    if (xmp instanceof library.PDFRef) input.context.delete(xmp);
    input.catalog.delete(library.PDFName.of("Metadata"));
    suffix = "metadata-removed";
    details =
      "Document-info properties and catalogue XMP removed · content, annotations and attachments are not redacted";
  } else if (operation === "number-pdf") {
    const start = Number(options.start || "1");
    if (!Number.isSafeInteger(start) || start < 1 || start > 999999)
      throw new Error("Start numbering between 1 and 999999.");
    const font = await input.embedFont(library.StandardFonts.Helvetica);
    input.getPages().forEach((page, index) => {
      const label = `${start + index}`;
      const rotation = ((page.getRotation().angle % 360) + 360) % 360;
      const { x: originX, y: originY, width, height } = page.getCropBox();
      const displayWidth = rotation === 90 || rotation === 270 ? height : width;
      const displayHeight =
        rotation === 90 || rotation === 270 ? width : height;
      const size = 11;
      const textWidth = font.widthOfTextAtSize(label, size);
      if (displayWidth < textWidth + 16 || displayHeight < 40)
        throw new Error("A page is too small for readable numbering.");
      const x = (displayWidth - textWidth) / 2;
      const y = 20;
      const position =
        rotation === 90
          ? { x: width - y, y: x }
          : rotation === 180
            ? { x: width - x, y: height - y }
            : rotation === 270
              ? { x: y, y: height - x }
              : { x, y };
      page.drawText(label, {
        x: originX + position.x,
        y: originY + position.y,
        size,
        font,
        rotate: library.degrees(rotation),
        color: library.rgb(0.12, 0.12, 0.12),
      });
    });
    suffix = "numbered";
    details = `${input.getPageCount()} pages numbered from ${start} · bottom centre of displayed page`;
  } else if (operation === "rotate-pdf") {
    const rotation = Number(options.rotation ?? "90");
    if (![90, 180, 270].includes(rotation))
      throw new Error("Choose a rotation of 90, 180, or 270 degrees.");
    const pages = parsePageRange(
      options.pages ?? "",
      input.getPageCount(),
      true,
    );
    pages.forEach((number) => {
      const page = input.getPage(number);
      page.setRotation(
        library.degrees((page.getRotation().angle + rotation) % 360),
      );
    });
    suffix = "rotated";
    details = `${pages.length} pages rotated ${rotation}° clockwise`;
  } else if (operation === "watermark-pdf") {
    const text = (options.text ?? "").trim();
    if (!text || text.length > 100)
      throw new Error("Enter a watermark of 1–100 characters.");
    const font = await input.embedFont(library.StandardFonts.HelveticaBold);
    try {
      font.widthOfTextAtSize(text, 12);
    } catch {
      throw new Error(
        "This watermark font supports Latin characters. Use a Latin-character watermark.",
      );
    }
    const pages = parsePageRange(
      options.pages ?? "",
      input.getPageCount(),
      true,
    );
    pages.forEach((number) => {
      const page: PDFPage = input.getPage(number);
      const { width, height } = page.getSize();
      const baseWidth = font.widthOfTextAtSize(text, 1);
      const size = Math.min(48, (width * 0.7) / baseWidth);
      page.drawText(text, {
        x: width * 0.15,
        y: height * 0.4,
        size,
        font,
        opacity: 0.2,
        color: library.rgb(0.25, 0.25, 0.3),
        rotate: library.degrees(25),
      });
    });
    suffix = "watermarked";
    details = `${pages.length} pages watermarked · Latin-character font`;
  } else {
    throw new Error("This PDF operation is unavailable.");
  }
  report(95, "Saving the completed PDF");
  return [
    {
      name: filename(files[0], suffix),
      blob: pdfBlob(await output.save()),
      details,
    },
  ];
}
