import { cp, mkdir, readFile, rm } from "node:fs/promises";
const { version } = JSON.parse(
  await readFile("node_modules/pdfjs-dist/package.json", "utf8"),
);
if (version !== "6.5.438")
  throw new Error("Update the PDF engine asset version before building.");
await rm("public/pdfjs", { recursive: true, force: true });
await mkdir(`public/pdfjs/${version}`, { recursive: true });
for (const folder of ["wasm", "standard_fonts", "cmaps"]) {
  await cp(
    `node_modules/pdfjs-dist/${folder}`,
    `public/pdfjs/${version}/${folder}`,
    {
      recursive: true,
    },
  );
}
