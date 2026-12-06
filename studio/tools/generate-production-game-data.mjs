#!/usr/bin/env node
import { readFile, writeFile, access, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const root = fileURLToPath(new URL("../../", import.meta.url));
const output = resolve(root,"studio/databytesprites/game-data.production.json");
const manifest = {
  "schemaVersion": "1.0.0",
  "id": "production-game-data",
  "name": "Production Game Data Contract",
  "scope": "production-source-descriptors",
  "entry": "/three-battle/index.html",
  "rulebook": "/three-battle/THREE-BATTLE-RULEBOOK.md",
  "ownership": "/three-battle/OWNERSHIP-MAP.md",
  "description": "Source references only; not a second gameplay database or execution certification.",
  "sources": [
    {
      "id": "species",
      "name": "species",
      "path": "/three-battle/data/species.json",
      "role": "catalog",
      "relatedRuntime": "/three-battle/roster-loader.js"
    },
    {
      "id": "species-fallback",
      "name": "species-fallback",
      "path": "/three-battle/data/runtime-data.js",
      "role": "bundled-input",
      "relatedRuntime": "/three-battle/roster-loader.js"
    },
    {
      "id": "moves",
      "name": "moves",
      "path": "/three-battle/data/moves.json",
      "role": "catalog",
      "relatedRuntime": "/three-battle/roster-loader.js"
    },
    {
      "id": "authored-moves",
      "name": "authored-moves",
      "path": "/three-battle/authored-moves.js",
      "role": "runtime-input",
      "relatedRuntime": "/three-battle/move-catalog.js"
    },
    {
      "id": "move-catalog",
      "name": "move-catalog",
      "path": "/three-battle/move-catalog.js",
      "role": "runtime-composition",
      "relatedRuntime": "/three-battle/main.js"
    },
    {
      "id": "configurations",
      "name": "configurations",
      "path": "/studio/databytesprites/type-chart.json",
      "role": "authored-source",
      "relatedRuntime": "/three-battle/battle-rules.js"
    },
    {
      "id": "configuration-fallback",
      "name": "configuration-fallback",
      "path": "/three-battle/data/type-chart.generated.js",
      "role": "generated-fallback",
      "relatedRuntime": "/three-battle/battle-rules.js"
    },
    {
      "id": "alignments",
      "name": "alignments",
      "path": "/three-battle/battle-rules.js",
      "role": "runtime-rules",
      "relatedRuntime": "/three-battle/main.js"
    },
    {
      "id": "items",
      "name": "items",
      "path": "/three-battle/inventory.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/main.js"
    },
    {
      "id": "encounters",
      "name": "encounters",
      "path": "/three-battle/region-encounters.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/session.js"
    },
    {
      "id": "regions",
      "name": "regions",
      "path": "/three-battle/regions.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/region-encounters.js"
    },
    {
      "id": "progression",
      "name": "progression",
      "path": "/three-battle/species-progression.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/region-encounters.js"
    },
    {
      "id": "version-upgrade-transaction",
      "name": "version-upgrade-transaction",
      "path": "/three-battle/evolution-gate.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/instance-storage.js"
    },
    {
      "id": "species-gameplay-audit",
      "name": "species-gameplay-audit",
      "path": "/studio/databytesprites/species-gameplay-audit.json",
      "role": "static-audit",
      "relatedRuntime": "/three-battle/move-catalog.js"
    },
    {
      "id": "version-upgrade-audit",
      "name": "version-upgrade-audit",
      "path": "/studio/databytesprites/version-upgrade-audit.json",
      "role": "static-audit",
      "relatedRuntime": "/three-battle/species-progression.js"
    },
    {
      "id": "capture",
      "name": "capture",
      "path": "/three-battle/capture-control.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/main.js"
    },
    {
      "id": "status",
      "name": "status",
      "path": "/three-battle/status-effects.js",
      "role": "runtime-implementation",
      "relatedRuntime": "/three-battle/battle-status.js"
    }
  ],
  "notes": [
    "Species runtime merges bundled and catalog records; catalog count is not effective roster count.",
    "Move catalog combines authored and generated entries; effective move count not certified.",
    "Alignment and configuration remain independent.",
    "Items and encounters are runtime implementations, not legacy Studio data owners."
  ]
};
const args = process.argv.slice(2);
if (args.some(x=>x!=="--check")) throw new Error("Only --check is supported");
for (const path of [manifest.entry,manifest.rulebook,manifest.ownership,...manifest.sources.flatMap(x=>[x.path,x.relatedRuntime])]) await access(resolve(root,path.slice(1)));
const species=JSON.parse(await readFile(resolve(root,"three-battle/data/species.json"),"utf8"));
const moves=JSON.parse(await readFile(resolve(root,"three-battle/data/moves.json"),"utf8"));
const chart=JSON.parse(await readFile(resolve(root,"studio/databytesprites/type-chart.json"),"utf8"));
for(const [label,records] of [["species",species.species],["moves",moves.moves],["configurations",chart.configurations]]) {
 if(!Array.isArray(records)||!records.length||records.some(x=>!x?.id)||new Set(records.map(x=>x.id)).size!==records.length) throw new Error("Invalid "+label+" catalog");
}
const content=JSON.stringify(manifest,null,2)+"\n";
if(args.includes("--check")) { if(await readFile(output,"utf8")!==content) throw new Error("Production manifest out of date"); }
else {const temp=output+".tmp-"+process.pid;await writeFile(temp,content);await rename(temp,output);}
console.log("Production source contract verified; runtime execution not tested.");
