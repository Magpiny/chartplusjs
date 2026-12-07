/**
 * @file src/wasm_module.ts
 * @description Universal WebAssembly module loader keeping `../wasm-dist/` at depth 1
 *              for Node ESM/CJS, Vite, Webpack, Bun, and Deno compatibility.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { EmscriptenModuleFactory } from "./abi/exports.js";

const WASM_RELATIVE_PATH = "../wasm-dist/chartplus_wasm.wasm";

interface DenoLike {
    readFile?: (path: URL) => Promise<Uint8Array>;
}

/**
 * Loads the Emscripten WASM module factory from `../wasm-dist/chartplus_wasm.js`.
 * Kept at package depth 1 (`src/`) so the relative specifier is identical from
 * both `src/` (Vitest/tsc) and `dist/` (tsup ESM/CJS bundles).
 */
export async function importDefaultWasmFactory(): Promise<EmscriptenModuleFactory> {
    const mod = await import("../wasm-dist/chartplus_wasm.js");
    return mod.default as EmscriptenModuleFactory;
}

/**
 * In Deno (where neither `window` nor `process.versions.node` may be exposed),
 * reads the sibling `chartplus_wasm.wasm` via `Deno.readFile` so Emscripten
 * receives `wasmBinary` directly without falling back to `readAsync`.
 */
export async function tryLoadDenoWasmBinary(): Promise<Uint8Array | undefined> {
    const deno = (globalThis as { Deno?: DenoLike }).Deno;
    if (typeof deno?.readFile !== "function") {
        return undefined;
    }
    const baseUrl = typeof import.meta.url === "string" ? import.meta.url : "";
    if (!baseUrl.startsWith("file:")) {
        return undefined;
    }
    return deno.readFile(new URL(WASM_RELATIVE_PATH, baseUrl));
}
