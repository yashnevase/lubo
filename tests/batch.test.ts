import test from "node:test";
import assert from "node:assert/strict";
import { runBatch, type Output } from "../src/lib/batch.ts";

const fixtures = ["first", "broken", "last"].map(
  (name) => new File([name], `${name}.txt`),
);
const output = (name: string, blob = new Blob(["result"])): Output => ({
  name,
  blob,
  details: "Test output",
});

test("batch processing is sequential and preserves successes around a failure", async () => {
  const calls: string[] = [];
  let active = 0;
  const result = await runBatch(
    "convert-image",
    fixtures,
    async ([file], progress) => {
      assert.equal(active, 0);
      active++;
      calls.push(file.name);
      await Promise.resolve();
      progress(50, "Working");
      active--;
      if (file.name === "broken.txt") throw new Error("Invalid input");
      return [output(file.name)];
    },
    () => {},
  );
  assert.deepEqual(
    calls,
    fixtures.map((file) => file.name),
  );
  assert.deepEqual(
    result.results.map((file) => file.name),
    ["first.txt", "last.txt"],
  );
  assert.deepEqual(result.failures, [
    { name: "broken.txt", message: "Invalid input" },
  ]);
});

test("combined operations invoke their processor once with the complete ordered batch", async () => {
  for (const operation of [
    "merge-pdf",
    "images-to-pdf",
    "contact-sheet",
    "create-zip",
    "rename-files",
  ]) {
    let count = 0;
    const result = await runBatch(
      operation,
      fixtures,
      async (files) => {
        count++;
        assert.deepEqual(files, fixtures);
        return [output("combined")];
      },
      () => {},
    );
    assert.equal(count, 1);
    assert.equal(result.results.length, 1);
  }
});

test("all failures are returned without inventing a successful output", async () => {
  const result = await runBatch(
    "test",
    fixtures,
    async () => {
      throw new Error("Unsupported");
    },
    () => {},
  );
  assert.equal(result.results.length, 0);
  assert.equal(result.failures.length, 3);
});

test("item progress is scaled into whole-job progress", async () => {
  const values: number[] = [];
  await runBatch(
    "test",
    fixtures.slice(0, 2),
    async ([file], report) => {
      report(50, "Half");
      return [output(file.name)];
    },
    (value) => values.push(value),
  );
  assert.deepEqual(values, [0, 25, 50, 75, 100]);
});

test("output count is capped and later inputs are skipped", async () => {
  let calls = 0;
  const result = await runBatch(
    "test",
    fixtures,
    async () => {
      calls++;
      return Array.from({ length: 1001 }, (_, index) =>
        output(`result-${index}`),
      );
    },
    () => {},
  );
  assert.equal(calls, 1);
  assert.equal(result.results.length, 1000);
  assert.equal(result.failures.length, 3);
  assert.match(result.failures[0].message, /1,000/);
  assert.match(result.failures[1].message, /Not processed/);
});

test("oversized output is rejected before it joins retained results", async () => {
  class OversizedBlob extends Blob {
    get size() {
      return 201 * 1024 * 1024;
    }
  }
  const result = await runBatch(
    "test",
    fixtures,
    async () => [output("too-large", new OversizedBlob())],
    () => {},
  );
  assert.equal(result.results.length, 0);
  assert.equal(result.failures.length, fixtures.length);
  assert.match(result.failures[0].message, /200 MB/);
});

test("selection limits fail before processing starts", async () => {
  let called = false;
  const process = async () => {
    called = true;
    return [];
  };
  await assert.rejects(
    () => runBatch("test", [], process, () => {}),
    /at least one/,
  );
  await assert.rejects(
    () => runBatch("test", Array(301).fill(fixtures[0]), process, () => {}),
    /300/,
  );
  class OversizedFile extends File {
    get size() {
      return 101 * 1024 * 1024;
    }
  }
  await assert.rejects(
    () => runBatch("test", [new OversizedFile([], "large")], process, () => {}),
    /100 MB/,
  );
  assert.equal(called, false);
});
