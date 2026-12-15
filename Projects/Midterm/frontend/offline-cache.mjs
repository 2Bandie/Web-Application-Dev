// Vite fingerprints JS, fonts and CSS. Change the worker when the build changes.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "index.html",
  ...readdirSync("dist/assets").map((name) => "assets/" + name),
];
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync("dist/" + file));
writeFileSync(
  "dist/sw.js",
  `const version="${hash.digest("hex")}";
const files=${JSON.stringify(files)};
` + readFileSync("worker.js", "utf8"),
);
