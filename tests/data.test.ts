import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { PDFDocument } from "pdf-lib";
import ExcelJS from "exceljs";
import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter,
  configure,
} from "@zip.js/zip.js";
import {
  parseDelimited,
  processData,
  stringifyDelimited,
  consumeZipEntry,
} from "../src/engines/data.ts";

const report = () => undefined;

test("ZIP writable quota counts decompressed bytes and stops before retaining an oversized chunk", async () => {
  configure({ useWebWorkers: false });
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  await writer.add(
    "compressed.txt",
    new BlobReader(new Blob(["x".repeat(4096)])),
  );
  const archive = await writer.close();
  const reader = new ZipReader(new BlobReader(archive));
  try {
    const [entry] = await reader.getEntries();
    assert.equal(entry.directory, false);
    if (entry.directory) throw new Error("Expected a file entry.");
    assert.ok(entry.compressedSize < 2048);
    let retained = 0;
    await assert.rejects(
      consumeZipEntry(entry, 2048, (chunk) => {
        retained += chunk.byteLength;
      }),
      /supported memory limit/,
    );
    assert.ok(retained <= 2048);
    let accepted = 0;
    const count = await consumeZipEntry(entry, 4096, (chunk) => {
      accepted += chunk.byteLength;
    });
    assert.equal(count, 4096);
    assert.equal(accepted, 4096);
  } finally {
    await reader.close();
  }
});

test("XLSX rejects oversized declared internal files before loading the workbook", async () => {
  configure({ useWebWorkers: false });
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  await writer.add(
    "xl/worksheets/sheet1.xml",
    new BlobReader(new Blob(["small"])),
  );
  const archive = new Uint8Array(await (await writer.close()).arrayBuffer());
  const view = new DataView(archive.buffer);
  for (let offset = 0; offset + 46 <= archive.length; offset++) {
    if (view.getUint32(offset, true) === 0x02014b50) {
      view.setUint32(offset + 24, 16 * 1024 * 1024 + 1, true);
      break;
    }
  }
  await assert.rejects(
    processData(
      "xlsx-to-csv",
      [new File([archive], "oversized.xlsx")],
      {},
      report,
    ),
    /30 MB total and 16 MB per internal file/,
  );
});

test("ExcelJS browser bundle loads and round trips a workbook without window or document", async () => {
  assert.equal(typeof window, "undefined");
  assert.equal(typeof document, "undefined");
  const BrowserExcelJS = createRequire(import.meta.url)(
    "exceljs/dist/exceljs.min.js",
  ) as typeof ExcelJS;
  const original = new BrowserExcelJS.Workbook();
  original.addWorksheet("Browser").addRows([["id"], ["001"]]);
  const bytes = await original.xlsx.writeBuffer();
  const reopened = new BrowserExcelJS.Workbook();
  await reopened.xlsx.load(bytes);
  assert.equal(reopened.worksheets[0].getCell("A2").value, "001");
});

test("CSV preserves quoted delimiters, escaped quotes, line breaks, BOM, and leading zeros", () => {
  const rows = parseDelimited(
    '\uFEFFid,name,note\r\n001,"A, B","two\nlines"\r\n002,"""Quoted""",0\r\n',
  );
  assert.deepEqual(rows, [
    ["id", "name", "note"],
    ["001", "A, B", "two\nlines"],
    ["002", '"Quoted"', "0"],
  ]);
  assert.deepEqual(parseDelimited(stringifyDelimited(rows)), rows);
  assert.deepEqual(parseDelimited("id\tname\n001\tA\n"), [
    ["id", "name"],
    ["001", "A"],
  ]);
});

test("malformed quoted fields and oversized tables fail before exporting", () => {
  assert.throws(() => parseDelimited('a,b\n"unclosed,b'), /unclosed/);
  assert.throws(
    () => parseDelimited('a,b\n"quoted"tail,b'),
    /incorrectly quoted/,
  );
  assert.throws(
    () => parseDelimited(Array(101).fill("a").join(",")),
    /100-column/,
  );
});

test("CSV cleanup removes exact duplicates and blanks while preserving distinct case", async () => {
  const file = new File(
    ["id,name\n001,A\n001,A\n001,a\n,\n002,B\n"],
    "records.csv",
  );
  const [result] = await processData("clean-csv", [file], {}, report);
  assert.deepEqual(parseDelimited(await result.blob.text()), [
    ["id", "name"],
    ["001", "A"],
    ["001", "a"],
    ["002", "B"],
  ]);
});

test("CSV creates an independently readable XLSX with text values", async () => {
  const file = new File(
    ['id,value\n001,0\n002,"hello, there"\n'],
    "records.csv",
  );
  const [result] = await processData("csv-to-xlsx", [file], {}, report);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await result.blob.arrayBuffer());
  assert.equal(workbook.worksheets[0].getCell("A2").value, "001");
  assert.equal(workbook.worksheets[0].getCell("B2").value, "0");
  assert.equal(workbook.worksheets[0].getCell("B3").value, "hello, there");
  const [csv] = await processData(
    "xlsx-to-csv",
    [new File([result.blob], "records.xlsx")],
    {},
    report,
  );
  assert.deepEqual(parseDelimited(await csv.blob.text()), [
    ["id", "value"],
    ["001", "0"],
    ["002", "hello, there"],
  ]);
});

test("XLSX refuses a formula missing a saved result and exports cached zero correctly", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Data");
  sheet.addRow(["value"]);
  sheet.getCell("A2").value = { formula: "1-1", result: 0 };
  let bytes = await workbook.xlsx.writeBuffer();
  let [result] = await processData(
    "xlsx-to-csv",
    [new File([new Uint8Array(bytes)], "formulas.xlsx")],
    {},
    report,
  );
  assert.equal(parseDelimited(await result.blob.text())[1][0], "0");
  sheet.getCell("A2").value = { formula: "1+1" };
  bytes = await workbook.xlsx.writeBuffer();
  await assert.rejects(
    processData(
      "xlsx-to-csv",
      [new File([new Uint8Array(bytes)], "formulas.xlsx")],
      {},
      report,
    ),
    /no saved result/,
  );
});

test("table PDF paginates long input and reopens as a valid PDF", async () => {
  const rows = [
    ["id", "description"],
    ...Array.from({ length: 200 }, (_, index) => [
      String(index),
      "A long table description that must remain readable.",
    ]),
  ];
  const [result] = await processData(
    "spreadsheet-to-pdf",
    [new File([stringifyDelimited(rows)], "long.csv")],
    {},
    report,
  );
  const doc = await PDFDocument.load(await result.blob.arrayBuffer());
  assert.ok(doc.getPageCount() > 1);
  assert.ok(doc.getPages().every((page) => page.getWidth() > page.getHeight()));
});

test("wide tables split horizontally while retaining portrait page geometry", async () => {
  const headers = Array.from({ length: 20 }, (_, column) => `Column ${column}`);
  const rows = [
    headers,
    headers.map(
      (_, column) =>
        `A long value in column ${column} that must wrap inside its cell.`,
    ),
  ];
  const [result] = await processData(
    "spreadsheet-to-pdf",
    [new File([stringifyDelimited(rows)], "wide.csv")],
    { orientation: "portrait" },
    report,
  );
  const doc = await PDFDocument.load(await result.blob.arrayBuffer());
  assert.ok(doc.getPageCount() > 1);
  assert.ok(doc.getPages().every((page) => page.getHeight() > page.getWidth()));
});

test("ZIP round trip preserves data and resolves duplicate names safely", async () => {
  const files = [
    new File(["first"], "note.txt"),
    new File(["second"], "note.txt"),
  ];
  const [archive] = await processData("create-zip", files, {}, report);
  const outputs = await processData(
    "extract-zip",
    [new File([archive.blob], "files.zip")],
    {},
    report,
  );
  assert.deepEqual(
    outputs.map((output) => output.name),
    ["note.txt", "note-2.txt"],
  );
  assert.deepEqual(
    await Promise.all(outputs.map((output) => output.blob.text())),
    ["first", "second"],
  );
  const reader = new ZipReader(new BlobReader(archive.blob));
  assert.equal((await reader.getEntries()).length, 2);
  await reader.close();
});

test("ZIP extraction flattens traversal paths and rejects empty/corrupt archives", async () => {
  configure({ useWebWorkers: false });
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  await writer.add("nested/hello.txt", new BlobReader(new Blob(["safe"])));
  const archive = await writer.close();
  const [result] = await processData(
    "extract-zip",
    [new File([archive], "paths.zip")],
    {},
    report,
  );
  assert.equal(result.name, "hello.txt");
  assert.equal(await result.blob.text(), "safe");
  const emptyWriter = new ZipWriter(new BlobWriter("application/zip"));
  const emptyArchive = await emptyWriter.close();
  await assert.rejects(
    processData(
      "extract-zip",
      [new File([emptyArchive], "empty.zip")],
      {},
      report,
    ),
    /no files/,
  );
  const unsafeWriter = new ZipWriter(new BlobWriter("application/zip"));
  await unsafeWriter.add("../hello.txt", new BlobReader(new Blob(["unsafe"])));
  const unsafeArchive = await unsafeWriter.close();
  await assert.rejects(
    processData(
      "extract-zip",
      [new File([unsafeArchive], "unsafe.zip")],
      {},
      report,
    ),
    /Unsafe filename/,
  );
  await assert.rejects(
    processData(
      "extract-zip",
      [new File(["broken"], "broken.zip")],
      {},
      report,
    ),
  );
});

test("table PDF refuses scripts the bundled standard font cannot represent", async () => {
  await assert.rejects(
    processData(
      "spreadsheet-to-pdf",
      [new File(["name\n你好\n"], "unicode.csv")],
      {},
      report,
    ),
    /preserve other scripts/,
  );
});

test("input selection and unknown operations fail clearly", async () => {
  await assert.rejects(
    processData("clean-csv", [], {}, report),
    /Choose a file/,
  );
  await assert.rejects(
    processData("unknown", [new File(["x"], "x.csv")], {}, report),
    /unavailable/,
  );
  await assert.rejects(
    processData("xlsx-to-csv", [new File(["x"], "x.csv")], {}, report),
    /Choose an XLSX/,
  );
});
