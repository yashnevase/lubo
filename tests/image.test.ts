import test from "node:test";
import assert from "node:assert/strict";
import {
  encodeWithinTarget,
  fitRect,
  outputDimensions,
  parseDimension,
  processImage,
  safeStem,
  inspectImageHeader,
} from "../src/engines/image.ts";

test("contain pads and cover crops without changing the image aspect ratio", () => {
  assert.deepEqual(fitRect(800, 400, 600, 600, "contain"), {
    x: 0,
    y: 150,
    width: 600,
    height: 300,
  });
  assert.deepEqual(fitRect(800, 400, 600, 600, "cover"), {
    x: -300,
    y: 0,
    width: 1200,
    height: 600,
  });
  assert.deepEqual(fitRect(800, 400, 600, 600, "stretch"), {
    x: 0,
    y: 0,
    width: 600,
    height: 600,
  });
});

test("one configured dimension preserves the aspect ratio and guards decoded output size", () => {
  assert.deepEqual(outputDimensions(1200, 800, { width: "600" }), {
    width: 600,
    height: 400,
  });
  assert.deepEqual(outputDimensions(1200, 800, { height: "400" }), {
    width: 600,
    height: 400,
  });
  assert.throws(
    () => outputDimensions(800, 400, { width: "16000", height: "16000" }),
    /32 million/,
  );
  assert.throws(() => parseDimension("600px", 1), /whole numbers/);
  assert.throws(() => parseDimension("0", 1), /between/);
});

test("maximum-size encoding returns a result within the requested limit", async () => {
  const encoded = await encodeWithinTarget(
    async (quality) => new Blob([new Uint8Array(Math.round(quality * 10000))]),
    "image/jpeg",
    0.9,
    4500,
  );
  assert.ok(encoded.size <= 4500);
  assert.ok(encoded.size > 4400);
});

test("impossible file targets fail instead of silently exceeding constraints", async () => {
  const encode = async () => new Blob([new Uint8Array(5000)]);
  await assert.rejects(
    () => encodeWithinTarget(encode, "image/jpeg", 0.9, 1000),
    /cannot meet/,
  );
  await assert.rejects(
    () => encodeWithinTarget(encode, "image/png", 0.9, 1000),
    /Reduce its dimensions/,
  );
});

test("renaming preserves bytes and gives distinct safe batch filenames", async () => {
  const file = new File(["original bytes"], "old.jpg", { type: "image/jpeg" });
  const results = await processImage(
    "rename-files",
    [file, file],
    { prefix: "../photos" },
    () => {},
  );
  assert.deepEqual(
    results.map((result) => result.name),
    ["photos-001.jpg", "photos-002.jpg"],
  );
  assert.equal(await results[0].blob.text(), "original bytes");
  assert.equal(safeStem("x\\unsafe?.png"), "unsafe-");
});

test("SHA-256 output matches the independent standard vector", async () => {
  const results = await processImage(
    "file-hash",
    [new File(["abc"], "abc.txt")],
    {},
    () => {},
  );
  assert.equal(
    await results[0].blob.text(),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  abc.txt\n",
  );
});

test("empty and excessive batches fail before work begins", async () => {
  await assert.rejects(
    () => processImage("rename-files", [], {}, () => {}),
    /at least one/,
  );
  const file = new File(["x"], "file.txt");
  await assert.rejects(
    () => processImage("rename-files", Array(301).fill(file), {}, () => {}),
    /up to 300/,
  );
});

test("image headers validate pixel limits before decoding", async () => {
  const { readFile } = await import("node:fs/promises");
  const png = new Uint8Array(
    await readFile(new URL("./fixtures/sample.png", import.meta.url)),
  );
  assert.deepEqual(inspectImageHeader(png), {
    format: "image/png",
    width: 800,
    height: 600,
  });
  const oversized = png.slice();
  new DataView(oversized.buffer).setUint32(16, 16000);
  new DataView(oversized.buffer).setUint32(20, 16000);
  assert.throws(() => inspectImageHeader(oversized), /32 million/);
  assert.throws(() => inspectImageHeader(png.slice(0, 24)), /truncated/);
  const jpeg = new Uint8Array([
    255, 216, 255, 192, 0, 11, 8, 1, 44, 2, 88, 1, 1, 17, 0,
  ]);
  assert.deepEqual(inspectImageHeader(jpeg), {
    format: "image/jpeg",
    width: 600,
    height: 300,
  });
  assert.throws(() => inspectImageHeader(jpeg.slice(0, 10)), /truncated/);
  for (const variant of ["VP8X", "VP8L", "VP8 "]) {
    const header = new Uint8Array(30);
    const view = new DataView(header.buffer);
    header.set(new TextEncoder().encode("RIFF"), 0);
    view.setUint32(4, 22, true);
    header.set(new TextEncoder().encode("WEBP" + variant), 8);
    view.setUint32(16, 10, true);
    if (variant === "VP8X") {
      header[24] = 99;
      header[27] = 49;
    }
    if (variant === "VP8L") {
      header[20] = 0x2f;
      view.setUint32(21, 99 + (49 << 14), true);
    }
    if (variant === "VP8 ") {
      header.set([0x9d, 1, 0x2a], 23);
      view.setUint16(26, 100, true);
      view.setUint16(28, 50, true);
    }
    assert.deepEqual(inspectImageHeader(header), {
      format: "image/webp",
      width: 100,
      height: 50,
    });
    assert.throws(() => inspectImageHeader(header.slice(0, 24)), /truncated/);
  }
  const renamed = await processImage(
    "rename-files",
    Array(31).fill(new File(["x"], "x.txt")),
    {},
    () => {},
  );
  assert.equal(renamed.length, 31);
});
