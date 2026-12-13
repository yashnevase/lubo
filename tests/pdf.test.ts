import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, PDFName } from "pdf-lib";
import {
  parsePageRange,
  processPdf,
  selectCompressedPdf,
} from "../src/engines/pdf";

const report = () => {};

async function fixture(widths: number[], name = "fixture.pdf"): Promise<File> {
  const document = await PDFDocument.create();
  widths.forEach((width) => document.addPage([width, 500]));
  return new File([(await document.save()).slice().buffer], name, {
    type: "application/pdf",
  });
}

async function reopen(
  operation: string,
  files: File[],
  options: Record<string, string> = {},
): Promise<PDFDocument> {
  const result = await processPdf(operation, files, options, report);
  assert.equal(result.length, 1);
  assert.equal(result[0].blob.type, "application/pdf");
  return PDFDocument.load(await result[0].blob.arrayBuffer());
}

test("page ranges preserve explicit order, deduplicate, and reject impossible ranges", () => {
  assert.deepEqual(parsePageRange("3,1-2,3", 4), [2, 0, 1]);
  assert.deepEqual(parsePageRange("", 3, true), [0, 1, 2]);
  for (const invalid of ["", "0", "2-1", "1-9", "1,,2", "1.5", "one"]) {
    assert.throws(() => parsePageRange(invalid, 3));
  }
});

test("merging preserves file order and source pages", async () => {
  const first = await fixture([100, 200], "first.pdf");
  const second = await fixture([300], "second.pdf");
  const original = await first.arrayBuffer();
  const merged = await reopen("merge-pdf", [first, second]);
  assert.deepEqual(
    merged.getPages().map((page) => page.getWidth()),
    [100, 200, 300],
  );
  assert.deepEqual(await first.arrayBuffer(), original);
});

test("extraction preserves requested order and removal keeps unselected pages", async () => {
  const file = await fixture([100, 200, 300]);
  const extracted = await reopen("split-pdf", [file], { pages: "3,1" });
  assert.deepEqual(
    extracted.getPages().map((page) => page.getWidth()),
    [300, 100],
  );
  const removed = await reopen("remove-pdf-pages", [file], { pages: "2" });
  assert.deepEqual(
    removed.getPages().map((page) => page.getWidth()),
    [100, 300],
  );
  await assert.rejects(
    () => reopen("remove-pdf-pages", [file], { pages: "1-3" }),
    /Keep at least one/,
  );
});

test("rotation affects only selected pages and adds to existing rotation", async () => {
  const file = await fixture([100, 200, 300]);
  const once = await processPdf(
    "rotate-pdf",
    [file],
    { pages: "2", rotation: "90" },
    report,
  );
  const rotatedFile = new File([once[0].blob], "rotated.pdf", {
    type: "application/pdf",
  });
  const twice = await reopen("rotate-pdf", [rotatedFile], {
    pages: "2",
    rotation: "270",
  });
  assert.deepEqual(
    twice.getPages().map((page) => page.getRotation().angle),
    [0, 0, 0],
  );
  await assert.rejects(
    () => reopen("rotate-pdf", [file], { rotation: "45" }),
    /rotation/,
  );
});

test("watermark writes content and a font only on selected pages", async () => {
  const file = await fixture([300, 400]);
  const result = await reopen("watermark-pdf", [file], {
    text: "SAMPLE",
    pages: "2",
  });
  assert.equal(result.getPageCount(), 2);
  assert.equal(result.getPage(0).node.get(PDFName.of("Contents")), undefined);
  assert.ok(result.getPage(1).node.get(PDFName.of("Contents")));
  assert.ok(result.getPage(1).node.Resources()?.get(PDFName.of("Font")));
  await assert.rejects(
    () => reopen("watermark-pdf", [file], { text: "" }),
    /watermark/,
  );
});

test("empty, damaged, and ambiguous inputs fail with useful errors", async () => {
  await assert.rejects(
    () => processPdf("merge-pdf", [], {}, report),
    /Choose files/,
  );
  const valid = await fixture([100]);
  await assert.rejects(
    () => processPdf("merge-pdf", [valid], {}, report),
    /at least two/,
  );
  await assert.rejects(
    () => processPdf("rotate-pdf", [valid, valid], {}, report),
    /one PDF/,
  );
  await assert.rejects(
    () =>
      processPdf(
        "rotate-pdf",
        [new File(["not a pdf"], "fake.pdf")],
        {},
        report,
      ),
    /valid PDF/,
  );
  await assert.rejects(
    () => processPdf("rotate-pdf", [new File([], "empty.pdf")], {}, report),
    /Empty files/,
  );
  await assert.rejects(
    () => processPdf("split-pdf", [valid], { pages: "2" }, report),
    /between 1 and 1/,
  );
});

test("compression retains the exact original when rendering cannot reduce its size", async () => {
  const original = await fixture([300]);
  const larger = new Blob(
    [await original.arrayBuffer(), new Uint8Array(1024)],
    { type: "application/pdf" },
  );
  const result = selectCompressedPdf(original, larger, 1);
  assert.equal(result.blob, original);
  assert.deepEqual(
    await result.blob.arrayBuffer(),
    await original.arrayBuffer(),
  );
  assert.match(result.details, /No reduction.*original retained/);
  assert.equal(selectCompressedPdf(original, original, 1).blob, original);
});

test("smaller compression output advertises its image-only fidelity contract", async () => {
  const small = await fixture([300]);
  const source = new File(
    [await small.arrayBuffer(), new Uint8Array(2048)],
    "large.pdf",
    { type: "application/pdf" },
  );
  const result = selectCompressedPdf(source, small, 1);
  const reopened = await PDFDocument.load(await result.blob.arrayBuffer());
  assert.equal(reopened.getPageCount(), 1);
  assert.equal(reopened.getPage(0).getWidth(), 300);
  assert.match(result.details, /image-based pages/);
  assert.match(
    result.details,
    /text, forms, links, vectors, and accessibility structure removed/,
  );
});

test("compression rejects invalid quality or page subsets before loading its renderer", async () => {
  const original = await fixture([300]);
  for (const quality of ["0", "29", "96", "100", "NaN"]) {
    await assert.rejects(
      () => processPdf("compress-pdf", [original], { quality }, report),
      /between 30 and 95/,
    );
  }
  await assert.rejects(
    () => processPdf("compress-pdf", [original], { pages: "1" }, report),
    /whole document/,
  );
});

test("PDF reordering requires a complete permutation and preserves source bytes", async () => {
  const file = await fixture([100, 200, 300]);
  const source = await file.arrayBuffer();
  const reversed = await reopen("reorder-pdf", [file]);
  assert.deepEqual(
    reversed.getPages().map((page) => page.getWidth()),
    [300, 200, 100],
  );
  const custom = await reopen("reorder-pdf", [file], {
    order: "custom",
    pages: "3,1-2",
  });
  assert.deepEqual(
    custom.getPages().map((page) => page.getWidth()),
    [300, 100, 200],
  );
  for (const pages of ["1,2", "1,2,2", "3,1,2,2", "4,1,2"]) {
    await assert.rejects(
      reopen("reorder-pdf", [file], { order: "custom", pages }),
    );
  }
  assert.deepEqual(await file.arrayBuffer(), source);
});

test("metadata removal clears standard properties and the XMP object without changing page geometry", async () => {
  const { PDFDict } = await import("pdf-lib");
  const document = await PDFDocument.create();
  document.setTitle("Private title marker");
  document.setAuthor("Private author marker");
  document.addPage([420, 590]);
  const xmp = document.context.stream("Private XMP marker", {
    Type: "Metadata",
    Subtype: "XML",
  });
  document.catalog.set(PDFName.of("Metadata"), document.context.register(xmp));
  const source = await document.save();
  const file = new File([source.slice().buffer], "metadata.pdf", {
    type: "application/pdf",
  });
  const [result] = await processPdf("clean-pdf-metadata", [file], {}, report);
  const cleaned = await PDFDocument.load(await result.blob.arrayBuffer(), {
    updateMetadata: false,
  });
  assert.equal(cleaned.context.trailerInfo.Info, undefined);
  assert.equal(cleaned.getTitle(), undefined);
  assert.equal(cleaned.getAuthor(), undefined);
  assert.equal(cleaned.getProducer(), undefined);
  assert.equal(cleaned.catalog.has(PDFName.of("Metadata")), false);
  assert.equal(
    cleaned.context
      .enumerateIndirectObjects()
      .some(
        ([, object]) =>
          object instanceof PDFDict && object.has(PDFName.of("Author")),
      ),
    false,
  );
  assert.deepEqual(cleaned.getPage(0).getSize(), { width: 420, height: 590 });
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), source);
});

test("page numbering keeps rotations and adds text without rebuilding the source pages", async () => {
  const { degrees, PDFArray, PDFRawStream, decodePDFRawStream } =
    await import("pdf-lib");
  const document = await PDFDocument.create();
  for (const rotation of [0, 90, 180, 270]) {
    const page = document.addPage([420, 590]);
    page.setRotation(degrees(rotation));
  }
  const file = new File(
    [(await document.save()).slice().buffer],
    "rotations.pdf",
    { type: "application/pdf" },
  );
  const numbered = await reopen("number-pdf", [file], { start: "5" });
  assert.deepEqual(
    numbered.getPages().map((page) => page.getRotation().angle),
    [0, 90, 180, 270],
  );
  numbered.getPages().forEach((page, index) => {
    const contents = page.node.lookup(PDFName.of("Contents"), PDFArray);
    const text = Array.from({ length: contents.size() }, (_, offset) =>
      new TextDecoder().decode(
        decodePDFRawStream(contents.lookup(offset, PDFRawStream)).decode(),
      ),
    ).join("\n");
    const encodedLabel = String(5 + index)
      .charCodeAt(0)
      .toString(16);
    assert.ok(text.includes(`<${encodedLabel}> Tj`));
  });
  for (const start of ["0", "-1", "1.5", "1000000", "no"]) {
    await assert.rejects(
      reopen("number-pdf", [file], { start }),
      /Start numbering/,
    );
  }
  const cropped = await PDFDocument.create();
  cropped.addPage([420, 590]).setCropBox(40, 60, 300, 400);
  const cropFile = new File(
    [(await cropped.save()).slice().buffer],
    "crop.pdf",
  );
  const cropResult = await reopen("number-pdf", [cropFile]);
  assert.deepEqual(cropResult.getPage(0).getCropBox(), {
    x: 40,
    y: 60,
    width: 300,
    height: 400,
  });
  const streams = cropResult
    .getPage(0)
    .node.lookup(PDFName.of("Contents"), PDFArray);
  const content = new TextDecoder().decode(
    decodePDFRawStream(
      streams.lookup(streams.size() - 1, PDFRawStream),
    ).decode(),
  );
  // The baseline is 20 points above the crop origin, not the hidden media edge.
  assert.match(content, /1 0 0 1 186\.942 80 Tm/);
});
