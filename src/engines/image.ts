type Options = Record<string, string>;
type Report = (value: number, label: string) => void;
type Result = { name: string; blob: Blob; details: string };
type Fit = "contain" | "cover" | "stretch";
type Rect = { x: number; y: number; width: number; height: number };

const MAX_PIXELS = 32_000_000;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_BATCH_BYTES = 100 * 1024 * 1024;
const FORMATS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export function parseDimension(
  value: string | undefined,
  fallback: number,
): number {
  if (value === undefined || value.trim() === "") return fallback;
  if (!/^\d+$/.test(value.trim()))
    throw new Error("Dimensions must be whole numbers.");
  const number = Number(value);
  if (number < 1 || number > 16000)
    throw new Error("Dimensions must be between 1 and 16,000 pixels.");
  return number;
}

export function fitRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  fit: Fit,
): Rect {
  if (
    [sourceWidth, sourceHeight, targetWidth, targetHeight].some(
      (value) => !Number.isFinite(value) || value <= 0,
    )
  ) {
    throw new Error("Image dimensions must be positive.");
  }
  if (fit === "stretch")
    return { x: 0, y: 0, width: targetWidth, height: targetHeight };
  const ratio =
    fit === "cover"
      ? Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight)
      : Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = sourceWidth * ratio;
  const height = sourceHeight * ratio;
  return {
    x: (targetWidth - width) / 2,
    y: (targetHeight - height) / 2,
    width,
    height,
  };
}

export function outputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  options: Options,
) {
  const hasWidth = Boolean(options.width?.trim());
  const hasHeight = Boolean(options.height?.trim());
  let width = parseDimension(options.width, sourceWidth);
  let height = parseDimension(options.height, sourceHeight);
  if (hasWidth && !hasHeight)
    height = Math.max(1, Math.round((sourceHeight * width) / sourceWidth));
  if (hasHeight && !hasWidth)
    width = Math.max(1, Math.round((sourceWidth * height) / sourceHeight));
  checkPixels(width, height);
  return { width, height };
}

export function safeStem(name: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() || "file";
  return (
    base
      .replace(/\.[^.]*$/, "")
      .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "-")
      .slice(0, 120) || "file"
  );
}

function checkPixels(width: number, height: number) {
  if (width > 16000 || height > 16000 || width * height > MAX_PIXELS) {
    throw new Error(
      "This image exceeds the limit of 32 million pixels or 16,000 pixels per side.",
    );
  }
}

function numericOption(
  options: Options,
  key: string,
  fallback: number,
  min: number,
  max: number,
) {
  if (options[key] === undefined || options[key].trim() === "") return fallback;
  const value = Number(options[key]);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${key} must be between ${min} and ${max}.`);
  }
  return value;
}

type ImageHeader = { format: string; width: number; height: number };

function checkedHeader(
  format: string,
  width: number,
  height: number,
): ImageHeader {
  if (width < 1 || height < 1)
    throw new Error("The image header has invalid dimensions.");
  checkPixels(width, height);
  return { format, width, height };
}

function readJpegHeader(bytes: Uint8Array): ImageHeader {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const frameMarkers = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
    0xcf,
  ]);
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff)
      throw new Error("The JPEG header contains an invalid marker.");
    while (bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) break;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0 || marker === 0xd8)
      throw new Error("The JPEG header contains an invalid marker.");
    if (offset + 2 > bytes.length) break;
    const length = view.getUint16(offset);
    if (length < 2)
      throw new Error("The JPEG header contains an invalid segment.");
    if (offset + length > bytes.length) break;
    if (frameMarkers.has(marker)) {
      if (length < 8) throw new Error("The JPEG frame header is truncated.");
      const components = bytes[offset + 7];
      if (components < 1 || components > 4 || length !== 8 + components * 3) {
        throw new Error("The JPEG frame header is invalid.");
      }
      return checkedHeader(
        "image/jpeg",
        view.getUint16(offset + 5),
        view.getUint16(offset + 3),
      );
    }
    offset += length;
  }
  throw new Error(
    "The JPEG dimensions are missing, truncated, or beyond the 1 MB header limit.",
  );
}

function readWebpHeader(bytes: Uint8Array, totalBytes: number): ImageHeader {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const declaredSize = view.getUint32(4, true) + 8;
  if (declaredSize < 20 || declaredSize > totalBytes)
    throw new Error("The WebP file is truncated.");
  let offset = 12;
  while (offset + 8 <= bytes.length && offset + 8 <= declaredSize) {
    const chunk = String.fromCharCode(...bytes.slice(offset, offset + 4));
    const length = view.getUint32(offset + 4, true);
    const payload = offset + 8;
    const end = payload + length;
    if (end > declaredSize || end > totalBytes)
      throw new Error("The WebP chunk is truncated.");
    if (chunk === "VP8X") {
      if (length !== 10 || payload + 10 > bytes.length)
        throw new Error("The WebP extended header is invalid.");
      if (
        bytes[payload] & 0xc1 ||
        bytes[payload + 1] ||
        bytes[payload + 2] ||
        bytes[payload + 3]
      ) {
        throw new Error("The WebP extended header has invalid reserved bits.");
      }
      if (bytes[payload] & 0x02)
        throw new Error(
          "Animated WebP is not supported by this image tool. Choose a static image.",
        );
      const width =
        1 +
        bytes[payload + 4] +
        bytes[payload + 5] * 256 +
        bytes[payload + 6] * 65536;
      const height =
        1 +
        bytes[payload + 7] +
        bytes[payload + 8] * 256 +
        bytes[payload + 9] * 65536;
      return checkedHeader("image/webp", width, height);
    }
    if (chunk === "VP8L") {
      if (length < 5 || payload + 5 > bytes.length || bytes[payload] !== 0x2f) {
        throw new Error("The lossless WebP header is invalid.");
      }
      const packed = view.getUint32(payload + 1, true);
      if (packed >>> 29) throw new Error("This WebP version is unsupported.");
      return checkedHeader(
        "image/webp",
        (packed & 0x3fff) + 1,
        ((packed >>> 14) & 0x3fff) + 1,
      );
    }
    if (chunk === "VP8 ") {
      if (
        length < 10 ||
        payload + 10 > bytes.length ||
        bytes[payload] & 1 ||
        bytes[payload + 3] !== 0x9d ||
        bytes[payload + 4] !== 0x01 ||
        bytes[payload + 5] !== 0x2a
      ) {
        throw new Error("The lossy WebP frame header is invalid.");
      }
      return checkedHeader(
        "image/webp",
        view.getUint16(payload + 6, true) & 0x3fff,
        view.getUint16(payload + 8, true) & 0x3fff,
      );
    }
    if (end > bytes.length) break;
    offset = end + (length % 2);
  }
  throw new Error(
    "The WebP dimensions are missing, truncated, or beyond the 1 MB header limit.",
  );
}

export function inspectImageHeader(
  bytes: Uint8Array,
  totalBytes = bytes.length,
): ImageHeader {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return readJpegHeader(bytes);
  if (
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (
      bytes.length < 33 ||
      view.getUint32(8) !== 13 ||
      String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR"
    ) {
      throw new Error("The PNG image header is missing or truncated.");
    }
    return checkedHeader("image/png", view.getUint32(16), view.getUint32(20));
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return readWebpHeader(bytes, totalBytes);
  }
  throw new Error("Choose a valid JPEG, PNG, or WebP image.");
}

async function imageFormat(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer());
  const { format } = inspectImageHeader(bytes, file.size);
  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    file.type !== format
  ) {
    throw new Error("The image content does not match its declared format.");
  }
  return format;
}

async function decode(file: File) {
  if (file.size > MAX_IMAGE_BYTES)
    throw new Error("Each image must be smaller than 20 MB.");
  const format = await imageFormat(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      "This image could not be decoded. Try another JPEG, PNG, or WebP file.",
    );
  }
  try {
    checkPixels(bitmap.width, bitmap.height);
  } catch (error) {
    bitmap.close();
    throw error;
  }
  return { bitmap, format };
}

function cropBounds(bitmap: ImageBitmap, options: Options): Rect {
  const x = numericOption(options, "cropX", 0, 0, bitmap.width - 1);
  const y = numericOption(options, "cropY", 0, 0, bitmap.height - 1);
  const width = numericOption(
    options,
    "cropWidth",
    bitmap.width - x,
    1,
    bitmap.width - x,
  );
  const height = numericOption(
    options,
    "cropHeight",
    bitmap.height - y,
    1,
    bitmap.height - y,
  );
  return { x, y, width, height };
}

function adjustments(
  context: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  options: Options,
) {
  const brightness = numericOption(options, "brightness", 100, 0, 200) / 100;
  const contrast = numericOption(options, "contrast", 100, 0, 200) / 100;
  const saturation = numericOption(options, "saturation", 100, 0, 200) / 100;
  if (brightness === 1 && contrast === 1 && saturation === 1) return;
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const red = ((pixels[i] - 128) * contrast + 128) * brightness;
    const green = ((pixels[i + 1] - 128) * contrast + 128) * brightness;
    const blue = ((pixels[i + 2] - 128) * contrast + 128) * brightness;
    const gray = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    pixels[i] = gray + (red - gray) * saturation;
    pixels[i + 1] = gray + (green - gray) * saturation;
    pixels[i + 2] = gray + (blue - gray) * saturation;
  }
  context.putImageData(image, 0, 0);
}

async function encode(
  canvas: OffscreenCanvas,
  format: string,
  quality: number,
) {
  const blob = await canvas.convertToBlob({ type: format, quality });
  if (blob.type !== format)
    throw new Error(
      "Your browser cannot export the selected image format. Choose PNG or JPEG.",
    );
  if (blob.size === 0)
    throw new Error("The image encoder returned an empty file.");
  return blob;
}

export async function encodeWithinTarget(
  encodeQuality: (quality: number) => Promise<Blob>,
  format: string,
  quality: number,
  targetBytes?: number,
): Promise<Blob> {
  const initial = await encodeQuality(quality);
  if (targetBytes === undefined || initial.size <= targetBytes) return initial;
  if (!Number.isFinite(targetBytes) || targetBytes < 1)
    throw new Error("The maximum file size must be positive.");
  if (format === "image/png") {
    throw new Error(
      "This PNG cannot meet the maximum size. Reduce its dimensions or choose JPEG or WebP.",
    );
  }
  const minimumQuality = 0.1;
  const smallest = await encodeQuality(minimumQuality);
  if (smallest.size > targetBytes) {
    throw new Error(
      "This image cannot meet the maximum size at the quality floor. Reduce its dimensions or choose another format.",
    );
  }
  let result = smallest;
  let low = minimumQuality;
  let high = quality;
  for (let attempt = 0; attempt < 8; attempt++) {
    const midpoint = (low + high) / 2;
    const candidate = await encodeQuality(midpoint);
    if (candidate.size <= targetBytes) {
      result = candidate;
      low = midpoint;
    } else {
      high = midpoint;
    }
  }
  return result;
}

async function transform(
  file: File,
  operation: string,
  options: Options,
): Promise<Result> {
  const { bitmap, format: inputFormat } = await decode(file);
  let canvas: OffscreenCanvas | undefined;
  try {
    const source = cropBounds(bitmap, options);
    const rotation = numericOption(options, "rotation", 0, 0, 270);
    if (![0, 90, 180, 270].includes(rotation))
      throw new Error("Rotation must be 0, 90, 180, or 270 degrees.");
    const turned = rotation === 90 || rotation === 270;
    const sourceWidth = turned ? source.height : source.width;
    const sourceHeight = turned ? source.width : source.height;
    const { width, height } = outputDimensions(
      sourceWidth,
      sourceHeight,
      options,
    );
    const fit =
      options.fit || (operation === "crop-image" ? "cover" : "contain");
    if (!["contain", "cover", "stretch"].includes(fit))
      throw new Error("Choose contain, cover, or stretch.");
    const format = options.format || inputFormat;
    if (!FORMATS.has(format))
      throw new Error("Choose JPEG, PNG, or WebP for export.");
    const flip = options.flip || "none";
    if (!["none", "horizontal", "vertical"].includes(flip))
      throw new Error("Choose a supported flip direction.");
    canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Image processing is unavailable in this browser.");
    if (format === "image/jpeg" || options.background === "white") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    const target = fitRect(
      sourceWidth,
      sourceHeight,
      width,
      height,
      fit as Fit,
    );
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(target.width / sourceWidth, target.height / sourceHeight);
    context.scale(flip === "horizontal" ? -1 : 1, flip === "vertical" ? -1 : 1);
    context.rotate((rotation * Math.PI) / 180);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      bitmap,
      source.x,
      source.y,
      source.width,
      source.height,
      -source.width / 2,
      -source.height / 2,
      source.width,
      source.height,
    );
    context.restore();
    adjustments(context, width, height, options);
    if (operation === "watermark-image") {
      const text = (options.text || "Lubo").trim();
      if (!text || text.length > 200)
        throw new Error("Enter a watermark of 1 to 200 characters.");
      const fontSize = Math.max(12, Math.round(Math.min(width, height) * 0.05));
      const padding = Math.max(8, Math.round(width * 0.025));
      context.font = `600 ${fontSize}px sans-serif`;
      context.textAlign = "right";
      context.textBaseline = "bottom";
      context.fillStyle = "rgba(0,0,0,0.75)";
      context.fillText(
        text,
        width - padding + 1,
        height - padding + 1,
        Math.max(1, width - padding * 2),
      );
      context.fillStyle = "rgba(255,255,255,0.95)";
      context.fillText(
        text,
        width - padding,
        height - padding,
        Math.max(1, width - padding * 2),
      );
    }
    const quality = numericOption(options, "quality", 85, 10, 100) / 100;
    const targetKB = numericOption(options, "targetKB", 0, 0, 100_000);
    const blob = await encodeWithinTarget(
      (value) => encode(canvas!, format, value),
      format,
      quality,
      targetKB > 0 ? Math.floor(targetKB * 1024) : undefined,
    );
    return {
      name: `${safeStem(file.name)}-lubo.${FORMATS.get(format)}`,
      blob,
      details: `${width} × ${height} pixels · ${FORMATS.get(format)?.toUpperCase()} · ${Math.ceil(blob.size / 1024)} KB`,
    };
  } finally {
    bitmap.close();
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }
}

async function contactSheet(files: File[], report: Report): Promise<Result[]> {
  const columns = Math.min(3, files.length);
  const width = columns * 320;
  const height = Math.ceil(files.length / columns) * 260;
  const canvas = new OffscreenCanvas(width, height);
  try {
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Image processing is unavailable in this browser.");
    context.fillStyle = "#f3f5fa";
    context.fillRect(0, 0, width, height);
    for (let index = 0; index < files.length; index++) {
      const { bitmap } = await decode(files[index]);
      try {
        const target = fitRect(
          bitmap.width,
          bitmap.height,
          296,
          216,
          "contain",
        );
        const left = (index % columns) * 320 + 12;
        const top = Math.floor(index / columns) * 260 + 12;
        context.drawImage(
          bitmap,
          left + target.x,
          top + target.y,
          target.width,
          target.height,
        );
        context.fillStyle = "#202735";
        context.font = "13px sans-serif";
        context.fillText(files[index].name.slice(0, 40), left, top + 237, 296);
        report(
          Math.round(((index + 1) / files.length) * 90),
          "Arranging images",
        );
      } finally {
        bitmap.close();
      }
    }
    const blob = await encode(canvas, "image/jpeg", 0.9);
    return [
      {
        name: "lubo-contact-sheet.jpg",
        blob,
        details: `${files.length} images · ${width} × ${height} pixels`,
      },
    ];
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

export async function processImage(
  operation: string,
  files: File[],
  options: Options,
  report: Report,
): Promise<Result[]> {
  if (!files.length) throw new Error("Choose at least one file.");
  const maximumFiles =
    operation === "rename-files" || operation === "file-hash" ? 300 : 30;
  if (files.length > maximumFiles)
    throw new Error(`Choose up to ${maximumFiles} files per batch.`);
  if (files.reduce((total, file) => total + file.size, 0) > MAX_BATCH_BYTES) {
    throw new Error("Choose a batch smaller than 100 MB.");
  }
  if (files.some((file) => file.size === 0))
    throw new Error("An empty file cannot be processed.");
  if (operation === "rename-files") {
    const prefix = safeStem(options.prefix?.trim() || "lubo");
    return files.map((file, index) => {
      const extension = file.name.match(/\.([a-zA-Z0-9]{1,12})$/)?.[1];
      const name = `${prefix}-${String(index + 1).padStart(3, "0")}${extension ? `.${extension}` : ""}`;
      return { name, blob: file, details: "Original file contents preserved" };
    });
  }
  const results: Result[] = [];
  if (operation === "file-hash") {
    for (const [index, file] of files.entries()) {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        await file.arrayBuffer(),
      );
      const hex = Array.from(new Uint8Array(digest), (value) =>
        value.toString(16).padStart(2, "0"),
      ).join("");
      results.push({
        name: `${safeStem(file.name)}.sha256.txt`,
        blob: new Blob([`${hex}  ${file.name.replace(/[\r\n]/g, "_")}\n`], {
          type: "text/plain",
        }),
        details: "SHA-256 checksum",
      });
      report(
        Math.round(((index + 1) / files.length) * 100),
        "Calculating checksums",
      );
    }
    return results;
  }
  if (
    typeof OffscreenCanvas === "undefined" ||
    typeof createImageBitmap === "undefined"
  ) {
    throw new Error(
      "This tool needs OffscreenCanvas and image decoding support. Use a current Chrome, Edge, Firefox, or Safari browser.",
    );
  }
  if (operation === "contact-sheet") return contactSheet(files, report);
  if (
    ![
      "resize-image",
      "compress-image",
      "convert-image",
      "crop-image",
      "adjust-image",
      "watermark-image",
    ].includes(operation)
  ) {
    throw new Error("Unknown image operation.");
  }
  for (const [index, file] of files.entries()) {
    report(
      Math.round((index / files.length) * 100),
      `Processing image ${index + 1} of ${files.length}`,
    );
    results.push(await transform(file, operation, options));
  }
  report(100, "Images ready");
  return results;
}
