import { tools, type Category } from "../lib/catalog";
import { readToolIds, writeToolIds } from "../lib/preferences";
let cleanupWorkspace: (() => void) | undefined;
function mountWorkspace(initialFiles: File[] = []) {
  cleanupWorkspace?.();
  type Output = { name: string; blob: Blob; details: string };
  const root = document.querySelector<HTMLElement>(".workspace")!;
  const operation = root.dataset.operation!;
  const category = root.dataset.category as Category;
  writeToolIds(
    "lubo-recent",
    [
      operation,
      ...readToolIds("lubo-recent").filter((id) => id !== operation),
    ].slice(0, 8),
  );
  const fileInput = document.querySelector<HTMLInputElement>("#files")!;
  const fileList = document.querySelector<HTMLOListElement>("#file-list")!;
  const run = document.querySelector<HTMLButtonElement>("#run")!;
  const form = document.querySelector<HTMLFormElement>("#options")!;
  const progress = document.querySelector<HTMLProgressElement>("#progress")!;
  const errorBox = document.querySelector<HTMLElement>("#error")!;
  const resultsElement = document.querySelector<HTMLElement>("#results")!;
  let files: File[] = initialFiles;
  let outputs: Output[] = [];
  let worker: Worker | undefined;
  let busy = false;
  let packing = false;
  let navigating = false;
  const urls: string[] = [];
  let previewFile: File | undefined;
  let previewUrl: string | undefined;
  let previewGeneration = 0;
  async function updateOriginalPreview() {
    const section = document.querySelector<HTMLElement>("#source-preview");
    if (!section || files[0] === previewFile) return;
    const generation = ++previewGeneration;
    previewFile = files[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
    section.hidden = true;
    if (!previewFile) return;
    const file = previewFile;
    let bitmap: ImageBitmap | undefined;
    try {
      const { inspectImageHeader } = await import("../engines/image");
      const header = inspectImageHeader(
        new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer()),
        file.size,
      );
      const scale = Math.min(1, 960 / header.width, 600 / header.height);
      bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
        resizeWidth: Math.max(1, Math.round(header.width * scale)),
        resizeHeight: Math.max(1, Math.round(header.height * scale)),
      });
      const surface = document.createElement("canvas");
      surface.width = bitmap.width;
      surface.height = bitmap.height;
      const context = surface.getContext("2d");
      if (!context) return;
      context.drawImage(bitmap, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        surface.toBlob(resolve, "image/png"),
      );
      surface.width = surface.height = 1;
      if (!blob || generation !== previewGeneration) return;
      previewUrl = URL.createObjectURL(blob);
      document.querySelector<HTMLImageElement>("#source-image")!.src =
        previewUrl;
      document.querySelector("#source-facts")!.textContent =
        `${header.width} × ${header.height} source pixels · ${bytes(file.size)}`;
      section.hidden = false;
    } catch {
      // Unsupported previews do not prevent the worker from reporting its
      // own supported-input error when the user processes the file.
    } finally {
      bitmap?.close();
    }
  }
  const bytes = (size: number) =>
    size < 1024
      ? `${size} B`
      : size < 1024 * 1024
        ? `${(size / 1024).toFixed(1)} KB`
        : `${(size / (1024 * 1024)).toFixed(1)} MB`;
  function error(message: string) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }
  function releaseOutputs() {
    document.querySelector("#result-status")!.textContent = "";
    urls.forEach(URL.revokeObjectURL);
    urls.length = 0;
    outputs = [];
    resultsElement.hidden = true;
    document.querySelector("#output-list")!.replaceChildren();
  }
  function refresh(focus?: { index: number; action: number }) {
    void updateOriginalPreview();
    fileList.replaceChildren();
    document.querySelector<HTMLElement>("#file-section")!.hidden =
      files.length === 0;
    document.querySelector("#file-count")!.textContent = `(${files.length})`;
    files.forEach((file, index) => {
      const row = document.createElement("li");
      const meta = document.createElement("div");
      meta.className = "file-meta";
      const badge = document.createElement("span");
      badge.className = "file-type";
      badge.textContent =
        file.name.split(".").pop()?.slice(0, 5).toUpperCase() || "FILE";
      row.append(badge);
      const name = document.createElement("strong");
      name.textContent = file.name;
      const size = document.createElement("small");
      size.textContent = bytes(file.size);
      meta.append(name, size);
      row.append(meta);
      const controls = document.createElement("div");
      controls.className = "file-controls";
      const actions = [
        {
          label: `Move ${file.name} up`,
          text: "↑",
          disabled: index === 0,
          action: () => {
            [files[index - 1], files[index]] = [files[index], files[index - 1]];
            refresh({ index: index - 1, action: 0 });
            document.querySelector("#result-status")!.textContent =
              `${file.name} moved to position ${index} of ${files.length}.`;
          },
        },
        {
          label: `Move ${file.name} down`,
          text: "↓",
          disabled: index === files.length - 1,
          action: () => {
            [files[index], files[index + 1]] = [files[index + 1], files[index]];
            refresh({ index: index + 1, action: 1 });
            document.querySelector("#result-status")!.textContent =
              `${file.name} moved to position ${index + 2} of ${files.length}.`;
          },
        },
        {
          label: `Remove ${file.name}`,
          text: "×",
          disabled: false,
          action: () => {
            files.splice(index, 1);
            refresh({ index: Math.min(index, files.length - 1), action: 2 });
            document.querySelector("#result-status")!.textContent =
              `${file.name} removed. ${files.length} file${files.length === 1 ? "" : "s"} selected.`;
          },
        },
      ];
      actions.forEach((item) => {
        const button = document.createElement("button");
        button.textContent = item.text;
        button.ariaLabel = item.label;
        button.disabled = busy || navigating || item.disabled;
        button.addEventListener("click", () => {
          releaseOutputs();
          item.action();
        });
        controls.append(button);
      });
      row.append(controls);
      fileList.append(row);
    });
    root
      .querySelectorAll<HTMLButtonElement>(".continue-action")
      .forEach((button) => {
        button.disabled = busy || navigating;
      });
    document.querySelector<HTMLButtonElement>("#download-all")!.disabled =
      busy || navigating;
    run.disabled = busy || navigating || files.length === 0;
    run.textContent = busy
      ? "Working on your device…"
      : files.length
        ? "Process files"
        : "Choose files to start";
    fileInput.disabled = busy || navigating;
    document.querySelector<HTMLButtonElement>("#clear-files")!.disabled =
      busy || navigating;
    document.querySelector<HTMLButtonElement>("#add-files")!.disabled =
      busy || navigating;
    form
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select")
      .forEach((input) => {
        input.disabled = busy || navigating;
      });
    if (focus) {
      const controls =
        fileList.children[focus.index]?.querySelectorAll<HTMLButtonElement>(
          "button",
        );
      const preferred = controls?.[focus.action];
      const target =
        preferred && !preferred.disabled
          ? preferred
          : Array.from(controls || []).find((button) => !button.disabled);
      (target || fileInput).focus();
    }
  }
  document
    .querySelector<HTMLSelectElement>("#size-preset")
    ?.addEventListener("change", (event) => {
      const [width, height] = (
        event.currentTarget as HTMLSelectElement
      ).value.split("x");
      if (!width || !height) return;
      (form.elements.namedItem("width") as HTMLInputElement).value = width;
      (form.elements.namedItem("height") as HTMLInputElement).value = height;
      releaseOutputs();
    });
  form
    .querySelectorAll<HTMLInputElement>(
      'input[name="width"],input[name="height"]',
    )
    .forEach((field) => {
      field.addEventListener("input", () => {
        const preset =
          document.querySelector<HTMLSelectElement>("#size-preset");
        if (preset) preset.value = "";
      });
    });
  function add(selected: File[]) {
    if (busy || navigating) return;
    errorBox.hidden = true;
    if (
      files.length + selected.length > 300 ||
      [...files, ...selected].reduce((n, f) => n + f.size, 0) >
        100 * 1024 * 1024
    ) {
      error(
        "Choose at most 300 files and 100 MB in total. Images have additional decoded-size limits.",
      );
      return;
    }
    files.push(...selected);
    fileInput.value = "";
    releaseOutputs();
    refresh();
  }
  fileInput.addEventListener("change", () =>
    add(Array.from(fileInput.files || [])),
  );
  document
    .querySelector("#add-files")!
    .addEventListener("click", () => fileInput.click());
  document.querySelector("#clear-files")!.addEventListener("click", () => {
    files = [];
    errorBox.hidden = true;
    releaseOutputs();
    refresh();
  });
  const drop = document.querySelector<HTMLElement>("#dropzone")!;
  drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    drop.classList.add("dragging");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("dragging"));
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("dragging");
    add(Array.from(event.dataTransfer?.files || []));
  });
  function finish() {
    packing = false;
    const packButton =
      document.querySelector<HTMLButtonElement>("#download-all")!;
    packButton.disabled = false;
    packButton.textContent = "Download all as ZIP";
    worker?.terminate();
    worker = undefined;
    busy = false;
    document.querySelector<HTMLElement>("#progress-section")!.hidden = true;
    refresh();
  }
  function showResults(next: Output[]) {
    outputs = next;
    const list = document.querySelector("#output-list")!;
    next.forEach((output) => {
      const item = document.createElement("article");
      item.className = "output-card";
      const url = URL.createObjectURL(output.blob);
      urls.push(url);
      if (output.blob.type.startsWith("image/")) {
        const img = document.createElement("img");
        img.src = url;
        img.alt = `Processed preview of ${output.name}`;
        img.className = "output-preview";
        img.loading = "lazy";
        img.decoding = "async";
        item.append(img);
      }
      const meta = document.createElement("div");
      meta.className = "output-meta";
      const name = document.createElement("h3");
      name.textContent = output.name;
      const details = document.createElement("p");
      details.textContent = `${bytes(output.blob.size)} · ${output.details}`;
      const link = document.createElement("a");
      link.href = url;
      link.download = output.name;
      link.className = "button primary small";
      link.textContent = "Download";
      meta.append(name, details, link);
      const nextTools = tools.filter(
        (tool) =>
          tool.id !== operation &&
          (output.blob.type.startsWith("image/")
            ? tool.category === "Images" || tool.id === "images-to-pdf"
            : output.blob.type === "application/pdf"
              ? tool.category === "PDF" && tool.id !== "images-to-pdf"
              : output.name.endsWith(".csv")
                ? ["csv-to-xlsx", "clean-csv", "spreadsheet-to-pdf"].includes(
                    tool.id,
                  )
                : false),
      );
      if (nextTools.length) {
        const label = document.createElement("label");
        label.className = "continue-label";
        label.textContent = "Continue with this result";
        const select = document.createElement("select");
        select.ariaLabel = "Next operation";
        nextTools.forEach((tool) => {
          const option = document.createElement("option");
          option.value = tool.id;
          option.textContent = tool.name;
          select.append(option);
        });
        const next = document.createElement("button");
        next.className = "button secondary small";
        next.textContent = "Use result";
        next.classList.add("continue-action");
        next.addEventListener("click", async () => {
          if (busy || navigating) return;
          navigating = true;
          refresh();
          try {
            const path = `/tools/${select.value}/`;
            const response = await fetch(path);
            if (!response.ok)
              throw new Error(
                "Could not load the next tool. Download the result and try again.",
              );
            const page = new DOMParser().parseFromString(
              await response.text(),
              "text/html",
            );
            const content = page.querySelector("#main");
            if (!content) throw new Error("The next tool is unavailable.");
            const file = new File([output.blob], output.name, {
              type: output.blob.type,
            });
            releaseOutputs();
            document
              .querySelector("#main")!
              .replaceChildren(...Array.from(content.childNodes));
            document.title = page.title;
            history.pushState({}, "", path);
            mountWorkspace([file]);
            window.scrollTo({ top: 0, behavior: "instant" });
          } catch (cause) {
            error(
              cause instanceof Error
                ? cause.message
                : "Could not open the next tool.",
            );
            navigating = false;
            refresh();
          }
        });
        label.append(select);
        meta.append(label, next);
      }
      item.append(meta);
      list.append(item);
    });
    resultsElement.hidden = false;
    document.querySelector<HTMLButtonElement>("#download-all")!.hidden =
      next.length < 2;
    resultsElement.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "nearest",
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity() || !files.length || busy || navigating) return;
    errorBox.hidden = true;
    releaseOutputs();
    busy = true;
    const options = Object.fromEntries(new FormData(form).entries()) as Record<
      string,
      string
    >;
    refresh();
    document.querySelector<HTMLElement>("#progress-section")!.hidden = false;
    progress.value = 0;
    document.querySelector("#progress-label")!.textContent =
      "Preparing your files…";
    try {
      worker = new Worker(new URL("./processor.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      finish();
      error("The local engine could not start. Reload the page and retry.");
      return;
    }
    worker.onmessage = (event) => {
      if (event.data.type === "progress") {
        progress.value = event.data.value;
        document.querySelector("#progress-label")!.textContent =
          event.data.label;
      }
      if (event.data.type === "result") {
        const next = event.data.results as Output[];
        finish();
        showResults(next);
        const failures = event.data.failures as {
          name: string;
          message: string;
        }[];
        if (failures?.length) {
          document.querySelector(".result-heading h2")!.textContent =
            "Your successful files are ready.";
          error(
            failures
              .map((failure) => `${failure.name}: ${failure.message}`)
              .join("\n"),
          );
        } else
          document.querySelector(".result-heading h2")!.textContent =
            "All sorted.";
        document.querySelector("#result-status")!.textContent =
          `${next.length} processed file${next.length === 1 ? "" : "s"} ready to download${failures?.length ? `. ${failures.length} file${failures.length === 1 ? "" : "s"} could not be processed.` : "."}`;
      }
      if (event.data.type === "error") {
        finish();
        error(event.data.message);
      }
    };
    worker.onerror = () => {
      finish();
      error(
        "The processing engine could not finish. Try fewer or smaller files, then retry.",
      );
    };
    try {
      worker.postMessage({ operation, category, files, options });
    } catch {
      finish();
      error(
        "The selected files could not be sent to the local engine. Try again.",
      );
    }
  });
  document.querySelector("#cancel")!.addEventListener("click", () => {
    finish();
    error("Processing cancelled. Your selected files are ready to try again.");
  });
  document.querySelector("#download-all")!.addEventListener("click", () => {
    if (packing || busy || navigating) return;
    const snapshot = outputs.map(
      (output) =>
        new File([output.blob], output.name, { type: output.blob.type }),
    );
    packing = true;
    busy = true;
    refresh();
    const button = document.querySelector<HTMLButtonElement>("#download-all")!;
    button.disabled = true;
    button.textContent = "Preparing ZIP…";
    document.querySelector<HTMLElement>("#progress-section")!.hidden = false;
    try {
      worker = new Worker(new URL("./processor.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      packing = false;
      finish();
      error("The ZIP engine could not start.");
      return;
    }
    const done = () => {
      packing = false;
      finish();
      button.disabled = false;
      button.textContent = "Download all as ZIP";
    };
    worker.onmessage = (event) => {
      if (event.data.type === "progress") {
        progress.value = event.data.value;
        document.querySelector("#progress-label")!.textContent =
          event.data.label;
      }
      if (event.data.type === "error") {
        error(event.data.message);
        done();
      }
      if (event.data.type === "result") {
        const output = event.data.results[0] as Output;
        const url = URL.createObjectURL(output.blob);
        urls.push(url);
        const link = document.createElement("a");
        link.href = url;
        link.download = "lubo-results.zip";
        link.click();
        done();
      }
    };
    worker.onerror = () => {
      error("Could not create the ZIP. Download files individually.");
      done();
    };
    worker.postMessage({
      operation: "create-zip",
      category: "Files",
      files: snapshot,
      options: {},
    });
  });
  const beforeUnload = (event: BeforeUnloadEvent) => {
    if (busy) {
      event.preventDefault();
      event.returnValue = "";
    }
  };
  const pageHide = () => {
    previewGeneration++;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    worker?.terminate();
    urls.forEach(URL.revokeObjectURL);
  };
  const pageShow = (event: PageTransitionEvent) => {
    if (event.persisted) location.reload();
  };
  window.addEventListener("beforeunload", beforeUnload);
  window.addEventListener("pagehide", pageHide);
  window.addEventListener("pageshow", pageShow);
  cleanupWorkspace = () => {
    pageHide();
    window.removeEventListener("beforeunload", beforeUnload);
    window.removeEventListener("pagehide", pageHide);
    window.removeEventListener("pageshow", pageShow);
  };
  refresh();
}
mountWorkspace();
window.addEventListener("popstate", () => location.reload());
