#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = resolve(fileURLToPath(new URL(".", import.meta.url)));
const REPO_ROOT = resolve(HERE, "../..");
const SOURCE_FILE = resolve(REPO_ROOT, "studio/databytesprites/type-chart.json");
const OUTPUT_FILE = resolve(REPO_ROOT, "three-battle/data/type-chart.generated.js");
const CHECK_ONLY = process.argv.includes("--check");

const source = JSON.parse(await readFile(SOURCE_FILE, "utf8"));
const chart = {
  schemaVersion: source.schemaVersion,
  configurations: source.configurations
};
const generated = [
  "// Generated runtime fallback from studio/databytesprites/type-chart.json.",
  "// Do not edit manually; regenerate from the Studio source before packaging.",
  "export const EMBEDDED_CONFIGURATION_CHART = Object.freeze(" +
    JSON.stringify(chart, null, 2) +
    ");",
  ""
].join("\n");

let current = "";
try {
  current = await readFile(OUTPUT_FILE, "utf8");
} catch {
  // The output may not exist on the first build.
}

if (CHECK_ONLY) {
  if (current !== generated) {
    console.error("Embedded runtime type chart is out of date.");
    process.exitCode = 2;
  } else {
    console.log("Embedded runtime type chart is current.");
  }
} else {
  await writeFile(OUTPUT_FILE, generated, "utf8");
  console.log("Embedded runtime type chart generated.");
}
