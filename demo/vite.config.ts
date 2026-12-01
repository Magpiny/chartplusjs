// demo/vite.config.ts
// SPDX-License-Identifier: Apache-2.0

import { resolve } from "node:path";
import { defineConfig } from "vite";

const DEMO_DIR = resolve(__dirname);
const PKG_ROOT = resolve(__dirname, "..");

export default defineConfig({
    root: DEMO_DIR,
    resolve: {
        alias: [
            {
                find: /^chartplusjs\/wasm(\?.*)?$/,
                replacement: `${resolve(PKG_ROOT, "wasm-dist/chartplus_wasm.wasm")}$1`,
            },
            {
                find: /^chartplusjs\/wasm-loader(\?.*)?$/,
                replacement: `${resolve(PKG_ROOT, "wasm-dist/chartplus_wasm.js")}$1`,
            },
            {
                find: /^chartplusjs$/,
                replacement: resolve(PKG_ROOT, "src/index.ts"),
            },
        ],
    },
    server: {
        port: 5173,
        fs: {
            allow: [PKG_ROOT],
        },
    },
    build: {
        outDir: resolve(DEMO_DIR, "dist"),
        emptyOutDir: true,
    },
    optimizeDeps: {
        exclude: ["chartplusjs", "chartplus_wasm"],
    },
});
