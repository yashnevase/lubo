import type { Category } from "../lib/catalog";
import { runBatch } from "../lib/batch";
type Message = {
  operation: string;
  category: Category;
  files: File[];
  options: Record<string, string>;
};
self.onmessage = async (event: MessageEvent<Message>) => {
  const { operation, category, files, options } = event.data;
  const report = (value: number, label: string) =>
    self.postMessage({ type: "progress", value, label });
  try {
    report(0, "Loading the local processing engine…");
    if (category === "Images" && files.length > 30)
      throw new Error("Choose up to 30 images per batch.");
    let process;
    if (category === "PDF") {
      const { processPdf } = await import("../engines/pdf");
      process = processPdf;
    } else if (
      category === "Images" ||
      ["rename-files", "file-hash"].includes(operation)
    ) {
      const { processImage } = await import("../engines/image");
      process = processImage;
    } else {
      const { processData } = await import("../engines/data");
      process = processData;
    }
    const outcome = await runBatch(
      operation,
      files,
      (selection, progress) => process(operation, selection, options, progress),
      report,
    );
    if (!outcome.results.length)
      throw new Error(
        outcome.failures
          .map((failure) => `${failure.name}: ${failure.message}`)
          .join("\n"),
      );
    self.postMessage({ type: "result", ...outcome });
  } catch (error) {
    self.postMessage({
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "This file could not be processed. Try a different file.",
    });
  }
};
