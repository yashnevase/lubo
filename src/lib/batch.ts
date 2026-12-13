export type Output = { name: string; blob: Blob; details: string };
export type Failure = { name: string; message: string };
export type BatchResult = { results: Output[]; failures: Failure[] };
export type Progress = (value: number, label: string) => void;
type Process = (files: File[], report: Progress) => Promise<Output[]>;

const MAX_INPUT_BYTES = 100 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 200 * 1024 * 1024;
const MAX_OUTPUTS = 1000;
const COMBINED = new Set([
  "merge-pdf",
  "images-to-pdf",
  "contact-sheet",
  "create-zip",
  "rename-files",
]);

function messageOf(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "This file could not be processed.";
}

export async function runBatch(
  operation: string,
  files: File[],
  process: Process,
  report: Progress,
): Promise<BatchResult> {
  if (!files.length) throw new Error("Choose at least one file.");
  if (files.length > 300) throw new Error("Choose up to 300 files per job.");
  if (files.reduce((total, file) => total + file.size, 0) > MAX_INPUT_BYTES) {
    throw new Error("Choose a batch smaller than 100 MB.");
  }

  const groups = COMBINED.has(operation)
    ? [files]
    : files.map((file) => [file]);
  const results: Output[] = [];
  const failures: Failure[] = [];
  let outputBytes = 0;

  for (const [index, group] of groups.entries()) {
    const name = group.length === 1 ? group[0].name : "Combined files";
    const progress: Progress = (value, label) => {
      const bounded = Number.isFinite(value)
        ? Math.max(0, Math.min(100, value))
        : 0;
      report(
        Math.round(((index + bounded / 100) / groups.length) * 100),
        label,
      );
    };
    report(
      Math.round((index / groups.length) * 100),
      `Processing ${index + 1} of ${groups.length}`,
    );

    let outputs: Output[];
    try {
      outputs = await process(group, progress);
    } catch (error) {
      failures.push({ name, message: messageOf(error) });
      continue;
    }

    for (const output of outputs) {
      if (
        results.length >= MAX_OUTPUTS ||
        outputBytes + output.blob.size > MAX_OUTPUT_BYTES
      ) {
        const message =
          "The job reached its limit of 1,000 output files or 200 MB. Additional outputs were discarded and later files were skipped.";
        failures.push({ name, message });
        for (const remaining of groups.slice(index + 1)) {
          failures.push({
            name: remaining.length === 1 ? remaining[0].name : "Combined files",
            message: "Not processed because the job reached its output limit.",
          });
        }
        report(100, "Output limit reached");
        return { results, failures };
      }
      results.push(output);
      outputBytes += output.blob.size;
    }
  }

  report(
    100,
    failures.length ? "Processing finished with errors" : "Files ready",
  );
  return { results, failures };
}
