import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const inventory = [];
const notices = [
  "This inventory includes installed runtime and build dependencies. Inclusion records attribution and does not mean every package is delivered as executable browser code. Build tools can contribute helper code to emitted assets. Optional platform packages absent from this installation are excluded.\n",
];
for (const [path, info] of Object.entries(lock.packages)) {
  if (!path) continue;
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(path, "package.json"), "utf8"));
  } catch {
    continue;
  }
  const entries = await readdir(path);
  const licenseFiles = entries.filter((name) =>
    /^(license|licence|copying|notice)(\.|$|-|_)/i.test(name),
  );
  inventory.push({
    name: manifest.name,
    version: manifest.version,
    usage: info.dev ? "build-or-development" : "runtime-candidate",
    license: manifest.license || info.license || "SEE LICENSE FILE",
    source: manifest.repository,
    notices: licenseFiles,
  });
  notices.push(
    `\n${"=".repeat(65)}\n${manifest.name} ${manifest.version}\nDeclared license ${JSON.stringify(manifest.license || info.license)}\n`,
  );
  for (const file of licenseFiles) {
    try {
      notices.push(`\n${file}\n${await readFile(join(path, file), "utf8")}\n`);
    } catch {}
  }
}
for (const folder of ["standard_fonts", "wasm"]) {
  const directory = join("node_modules/pdfjs-dist", folder);
  for (const file of await readdir(directory)) {
    if (!/^LICENSE/.test(file)) continue;
    notices.push(
      `\nPDF.js bundled component ${folder}/${file}\n${await readFile(join(directory, file), "utf8")}\n`,
    );
  }
}
await mkdir("dist/licenses", { recursive: true });
await writeFile(
  "dist/licenses/inventory.json",
  JSON.stringify(inventory, null, 2),
);
await writeFile("dist/licenses/notices.txt", notices.join("\n"));
console.log(
  `Generated notices for ${inventory.length} installed packages, including build-tool attribution.`,
);
