#!/usr/bin/env node

/**
 * DataByteSprites Game Data Manifest Generator
 *
 * Usage:
 *   node studio/tools/generate-game-data.mjs
 *   node studio/tools/generate-game-data.mjs --check
 *   node studio/tools/generate-game-data.mjs --strict
 *
 * No external dependencies are required.
 */

import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

/**
 * Canonical entry point for the recovered deterministic generator.
 * Keep the public command stable while the implementation lives in the
 * reviewed recovery module until it is folded back into this file.
 */
await import("./generate-game-data.reconstructed.v2.mjs");
