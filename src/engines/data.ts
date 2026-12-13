import type { FileEntry } from "@zip.js/zip.js";

export interface DataOutput {
  name: string;
  blob: Blob;
  details: string;
}

type Options = Record<string, string>;
type Report = (progress: number, label: string) => void;

const MAX_INPUT_BYTES = 100 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 200 * 1024 * 1024;
const MAX_WORKBOOK_BYTES = 30 * 1024 * 1024;
const MAX_WORKBOOK_ENTRY_BYTES = 16 * 1024 * 1024;
const MAX_ROWS = 10_000;
const MAX_COLUMNS = 100;
const MAX_CELLS = 250_000;
const MAX_ENTRIES = 1_000;

function validateTable(rows: string[][]): void {
  if (!rows.length || !rows.some((row) => row.some((value) => value !== ""))) {
    throw new Error(
      "The table is empty. Choose a file containing headers and data.",
    );
  }
  const columns = Math.max(...rows.map((row) => row.length));
  if (
    rows.length > MAX_ROWS ||
    columns > MAX_COLUMNS ||
    rows.length * columns > MAX_CELLS
  ) {
    throw new Error(
      "Use a table with at most 10,000 rows, 100 columns, and 250,000 cells.",
    );
  }
}

function delimiterFor(text: string): string {
  let quoted = false;
  let commas = 0;
  let tabs = 0;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') index++;
      else quoted = !quoted;
    } else if (!quoted) {
      if (character === "\r" || character === "\n") break;
      if (character === ",") commas++;
      if (character === "\t") tabs++;
    }
  }
  return tabs > commas ? "\t" : ",";
}

/** Parse quoted CSV/TSV while preserving strings, leading zeros, and embedded newlines. */
export function parseDelimited(
  input: string,
  delimiter = delimiterFor(input.replace(/^\uFEFF/, "")),
): string[][] {
  if (delimiter !== "," && delimiter !== "\t")
    throw new Error("Choose comma or tab as the separator.");
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;

  function finishField(): void {
    row.push(field);
    if (row.length > MAX_COLUMNS)
      throw new Error("The table exceeds the 100-column limit.");
    field = "";
    closedQuote = false;
  }

  function finishRow(): void {
    finishField();
    rows.push(row);
    if (rows.length > MAX_ROWS)
      throw new Error("The table exceeds the 10,000-row limit.");
    row = [];
  }

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else field += character;
    } else if (character === delimiter) finishField();
    else if (character === "\r" || character === "\n") {
      finishRow();
      if (character === "\r" && text[index + 1] === "\n") index++;
    } else if (character === '"' && field === "" && !closedQuote) quoted = true;
    else {
      if (closedQuote || character === '"')
        throw new Error("The CSV contains an incorrectly quoted field.");
      field += character;
    }
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  if (field !== "" || row.length || closedQuote) finishRow();
  validateTable(rows);
  return rows;
}

export function stringifyDelimited(rows: string[][]): string {
  return (
    rows
      .map((row) =>
        row
          .map((value) =>
            /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value,
          )
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}

function outputStem(file: File): string {
  return safeName(file.name).replace(/\.[^.]+$/, "") || "table";
}

function safeName(name: string): string {
  return (
    name
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.replace(/[\u0000-\u001f<>:"|?*]/g, "_")
      .replace(/^\.+$/, "_") || "file"
  );
}

function uniqueName(name: string, used: Set<string>): string {
  const safe = safeName(name);
  const extensionAt = safe.lastIndexOf(".");
  const stem = extensionAt > 0 ? safe.slice(0, extensionAt) : safe;
  const extension = extensionAt > 0 ? safe.slice(extensionAt) : "";
  let result = safe;
  let suffix = 2;
  while (used.has(result.toLowerCase()))
    result = `${stem}-${suffix++}${extension}`;
  used.add(result.toLowerCase());
  return result;
}

async function zipModule() {
  const zip = await import("@zip.js/zip.js");
  zip.configure({ useWebWorkers: false });
  return zip;
}

/** Count decompressed bytes at the writable boundary, before retaining them. */
export async function consumeZipEntry(
  entry: FileEntry,
  maxBytes: number,
  consume: (chunk: Uint8Array) => void,
): Promise<number> {
  if (!entry.getData) throw new Error("This ZIP entry cannot be extracted.");
  let bytes = 0;
  let limitError: Error | undefined;
  const writable = new WritableStream<Uint8Array>({
    write(chunk) {
      bytes += chunk.byteLength;
      if (bytes > maxBytes) {
        limitError = new Error(
          "The decompressed entry exceeds the supported memory limit.",
        );
        throw limitError;
      }
      consume(chunk);
    },
  });
  try {
    await entry.getData(writable, { checkSignature: true });
  } catch (cause) {
    // Some stream implementations report a later close error instead of the
    // sink's original rejection. Keep the actionable quota error when known.
    throw limitError || cause;
  }
  return bytes;
}

async function checkWorkbookExpansion(file: File): Promise<void> {
  const { BlobReader, ZipReader } = await zipModule();
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entries = await reader.getEntries();
    const bytes = entries.reduce(
      (total, entry) => total + entry.uncompressedSize,
      0,
    );
    if (
      entries.length > MAX_ENTRIES ||
      !Number.isSafeInteger(bytes) ||
      bytes > MAX_WORKBOOK_BYTES ||
      entries.some((entry) => entry.uncompressedSize > MAX_WORKBOOK_ENTRY_BYTES)
    ) {
      throw new Error(
        "Use an XLSX workbook that expands to at most 30 MB total and 16 MB per internal file. Export a smaller sheet as CSV.",
      );
    }
    let actualBytes = 0;
    for (const entry of entries) {
      if (entry.directory) continue;
      if (entry.encrypted)
        throw new Error("Password-protected workbooks are unsupported.");
      actualBytes += await consumeZipEntry(
        entry,
        Math.min(MAX_WORKBOOK_ENTRY_BYTES, MAX_WORKBOOK_BYTES - actualBytes),
        () => {},
      );
    }
  } finally {
    await reader.close();
  }
}

function cellString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== "object") return String(value);
  const object = value as Record<string, unknown>;
  if ("formula" in object || "sharedFormula" in object) {
    if (object.result === undefined || object.result === null) {
      throw new Error(
        "A formula has no saved result. Recalculate and save the workbook in Excel, then try again.",
      );
    }
    return cellString(object.result);
  }
  if (Array.isArray(object.richText)) {
    return object.richText
      .map((part) => String((part as { text?: unknown }).text ?? ""))
      .join("");
  }
  if ("text" in object) return String(object.text ?? "");
  if ("error" in object) return String(object.error);
  throw new Error(
    "This sheet contains an unsupported cell value. Export it as CSV first.",
  );
}

async function readTable(
  file: File,
  options: Options,
): Promise<{ rows: string[][]; sheet: string }> {
  if (/\.(csv|tsv|txt)$/i.test(file.name)) {
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
    } catch {
      throw new Error(
        "Save this text file as UTF-8 CSV or TSV, then try again.",
      );
    }
    return {
      rows: parseDelimited(text, /\.tsv$/i.test(file.name) ? "\t" : undefined),
      sheet: "Table",
    };
  }
  if (!/\.xlsx$/i.test(file.name))
    throw new Error("Choose an XLSX, UTF-8 CSV, or TSV file.");
  await checkWorkbookExpansion(file);
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const worksheet = options.sheet
    ? workbook.getWorksheet(options.sheet)
    : workbook.worksheets[0];
  if (!worksheet)
    throw new Error(
      "The selected sheet was not found. Enter its exact name or leave the name empty for the first sheet.",
    );
  if (
    worksheet.rowCount > MAX_ROWS ||
    worksheet.columnCount > MAX_COLUMNS ||
    worksheet.rowCount * worksheet.columnCount > MAX_CELLS
  ) {
    throw new Error(
      "Use a sheet with at most 10,000 rows, 100 columns, and 250,000 cells.",
    );
  }
  const rows: string[][] = [];
  for (let rowIndex = 1; rowIndex <= worksheet.rowCount; rowIndex++) {
    const row: string[] = [];
    for (let column = 1; column <= worksheet.columnCount; column++) {
      const cell = worksheet.getRow(rowIndex).getCell(column);
      // ExcelJS's value getter omits falsy formula results. The result getter preserves zero and false.
      const value =
        cell.type === ExcelJS.ValueType.Formula
          ? { formula: "", result: cell.result }
          : cell.value;
      row.push(cellString(value));
    }
    rows.push(row);
  }
  validateTable(rows);
  return { rows, sheet: worksheet.name };
}

async function createZip(files: File[], report: Report): Promise<DataOutput[]> {
  const { BlobReader, BlobWriter, ZipWriter } = await zipModule();
  const writer = new ZipWriter(new BlobWriter("application/zip"));
  const used = new Set<string>();
  try {
    for (let index = 0; index < files.length; index++) {
      await writer.add(
        uniqueName(files[index].name, used),
        new BlobReader(files[index]),
      );
      report(Math.round(((index + 1) / files.length) * 95), "Packing files");
    }
    const blob = await writer.close();
    return [
      {
        name: "lubo-files.zip",
        blob,
        details: `${files.length} files. Duplicate names are numbered safely.`,
      },
    ];
  } catch (error) {
    await writer.close().catch(() => undefined);
    throw error;
  }
}

async function extractZip(file: File, report: Report): Promise<DataOutput[]> {
  const { BlobReader, ZipReader } = await zipModule();
  const reader = new ZipReader(new BlobReader(file));
  try {
    const allEntries = await reader.getEntries();
    if (allEntries.length > MAX_ENTRIES)
      throw new Error(
        "This ZIP contains more than 1,000 entries. Choose a smaller archive.",
      );
    const entries = allEntries.filter((entry) => !entry.directory);
    if (!entries.length) throw new Error("This ZIP contains no files.");
    const expectedSize = entries.reduce(
      (sum, entry) => sum + entry.uncompressedSize,
      0,
    );
    if (
      !Number.isSafeInteger(expectedSize) ||
      expectedSize > MAX_EXPANDED_BYTES
    ) {
      throw new Error("This ZIP expands beyond the 200 MB supported limit.");
    }
    const outputs: DataOutput[] = [];
    const used = new Set<string>();
    let extractedBytes = 0;
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];
      if (entry.encrypted)
        throw new Error(
          "Password-protected ZIP extraction is not supported in this release.",
        );
      const chunks: ArrayBuffer[] = [];
      extractedBytes += await consumeZipEntry(
        entry,
        MAX_EXPANDED_BYTES - extractedBytes,
        (chunk) => chunks.push(chunk.slice().buffer),
      );
      const blob = new Blob(chunks);
      outputs.push({
        name: uniqueName(entry.filename, used),
        blob,
        details:
          "Extracted locally. Folder paths are flattened for safe downloads.",
      });
      report(
        Math.round(((index + 1) / entries.length) * 95),
        "Extracting files",
      );
    }
    return outputs;
  } finally {
    await reader.close();
  }
}

export async function processData(
  operation: string,
  files: File[],
  options: Options,
  report: Report,
): Promise<DataOutput[]> {
  if (!files.length) throw new Error("Choose a file to continue.");
  if (
    files.length > MAX_ENTRIES ||
    files.reduce((sum, file) => sum + file.size, 0) > MAX_INPUT_BYTES
  ) {
    throw new Error(
      "Choose at most 1,000 files with a combined size below 100 MB.",
    );
  }
  report(5, "Preparing local tools");
  if (operation === "create-zip") return createZip(files, report);
  if (files.length !== 1)
    throw new Error("Choose one file for this operation.");
  const file = files[0];
  if (operation === "extract-zip") return extractZip(file, report);
  if (
    !["spreadsheet-to-pdf", "csv-to-xlsx", "xlsx-to-csv", "clean-csv"].includes(
      operation,
    )
  ) {
    throw new Error("This data operation is unavailable.");
  }
  if (operation === "csv-to-xlsx" && /\.xlsx$/i.test(file.name))
    throw new Error("Choose a CSV or TSV file to create an XLSX workbook.");
  if (operation === "xlsx-to-csv" && !/\.xlsx$/i.test(file.name))
    throw new Error("Choose an XLSX workbook to export a sheet.");
  const { rows, sheet } = await readTable(file, options);
  const name = outputStem(file);
  report(40, "Preparing table");

  if (operation === "clean-csv") {
    const seen = new Set<string>();
    const cleaned = rows.filter((row, index) => {
      if (index === 0) return true;
      if (row.every((value) => value === "")) return false;
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [
      {
        name: `${name}-clean.csv`,
        blob: new Blob(["\uFEFF", stringifyDelimited(cleaned)], {
          type: "text/csv;charset=utf-8",
        }),
        details: `${rows.length - cleaned.length} duplicate or empty rows removed. The first row is kept as the header. Values remain strings.`,
      },
    ];
  }

  if (operation === "xlsx-to-csv") {
    return [
      {
        name: `${name}-${safeName(sheet)}.csv`,
        blob: new Blob(["\uFEFF", stringifyDelimited(rows)], {
          type: "text/csv;charset=utf-8",
        }),
        details: `${rows.length} rows from ${sheet}. Saved values are exported. Formatting and formulas are omitted.`,
      },
    ];
  }

  if (operation === "csv-to-xlsx") {
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Table");
    worksheet.addRows(rows);
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF263D35" },
    };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.columns.forEach((column) => {
      column.width = 22;
    });
    const bytes = await workbook.xlsx.writeBuffer();
    return [
      {
        name: `${name}.xlsx`,
        blob: new Blob([new Uint8Array(bytes).slice().buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        details: `${rows.length} rows. Values remain text, including leading zeros. The first row is styled as a header.`,
      },
    ];
  }

  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  if (rows.some((row) => row.some((value) => /[^\u0000-\u00ff]/.test(value)))) {
    throw new Error(
      "Table PDF export currently supports Latin-1 text. Export this table as XLSX or CSV to preserve other scripts.",
    );
  }
  const doc = new jsPDF({
    orientation: options.orientation === "portrait" ? "portrait" : "landscape",
    unit: "pt",
    format: "a4",
  });
  const columns = Math.max(...rows.map((row) => row.length));
  const normalized = rows.map((row) =>
    Array.from({ length: columns }, (_, index) => row[index] ?? ""),
  );
  const columnWidth = Math.min(
    220,
    Math.max(
      85,
      (doc.internal.pageSize.getWidth() - 64) / Math.min(columns, 8),
    ),
  );
  doc.setFontSize(12);
  doc.text(/[^\u0000-\u00ff]/.test(sheet) ? "Table" : sheet, 32, 28);
  autoTable(doc, {
    head: [normalized[0]],
    body: normalized.slice(1),
    startY: 40,
    margin: { top: 32, bottom: 32, left: 32, right: 32 },
    styles: {
      fontSize: 9,
      cellPadding: 5,
      overflow: "linebreak",
      cellWidth: columnWidth,
    },
    headStyles: { fillColor: [38, 61, 53] },
    rowPageBreak: "avoid",
    showHead: "everyPage",
    horizontalPageBreak: true,
    horizontalPageBreakRepeat: columns > 1 ? 0 : undefined,
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.text(
        `Page ${doc.getNumberOfPages()}`,
        32,
        doc.internal.pageSize.getHeight() - 16,
      );
    },
  });
  report(95, "Finishing PDF");
  return [
    {
      name: `${name}.pdf`,
      blob: doc.output("blob"),
      details: `${rows.length} rows across ${doc.getNumberOfPages()} page${doc.getNumberOfPages() === 1 ? "" : "s"}. Table values are exported with repeated headers. Workbook styling and charts are omitted. This PDF export supports Latin-1 text.`,
    },
  ];
}
