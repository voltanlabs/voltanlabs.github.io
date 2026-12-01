#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const DATA_DIR = resolve(ROOT, "studio/databytesprites");
const STRICT = process.argv.includes("--strict");

const files = [
  ["species.json", "species"],
  ["moves.json", "moves"],
  ["type-chart.json", "configurations"],
  ["lore.json", "lore"],
  ["abilities.json", "abilities"],
  ["items.json", "items"],
  ["encounters.json", "encounters"]
];
const errors = [];
const warnings = [];
const parsed = {};

for (const [file, collection] of files) {
  try {
    const value = JSON.parse(await readFile(resolve(DATA_DIR, file), "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      errors.push(`${file}: top-level value must be an object`);
      continue;
    }
    if (!value.schemaVersion) warnings.push(`${file}: schemaVersion is missing`);
    if (collection === "configurations") {
      if (!Array.isArray(value.configurations)) errors.push(`${file}: configurations must be an array`);
      parsed[collection] = value.configurations || [];
    } else {
      if (!Array.isArray(value[collection])) errors.push(`${file}: ${collection} must be an array`);
      parsed[collection] = value[collection] || [];
    }
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
  }
}

const ids = new Set();
for (const record of parsed.species || []) {
  if (!record || typeof record !== "object" || !record.id || !record.name) {
    errors.push("species.json: every species requires id and name");
    continue;
  }
  if (ids.has(record.id)) errors.push(`species.json: duplicate id ${record.id}`);
  ids.add(record.id);
}
if ((parsed.species || []).length === 0) errors.push("species.json: no species records found");
if ((parsed.moves || []).length === 0) errors.push("moves.json: no move records found");
if (STRICT && warnings.length) errors.push(...warnings.map(message => `strict: ${message}`));

const report = {
  ok: errors.length === 0,
  strict: STRICT,
  counts: Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, value.length])),
  errors,
  warnings
};
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.ok ? 0 : 1;
