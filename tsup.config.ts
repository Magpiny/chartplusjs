// tsup.config.ts
// SPDX-License-Identifier: Apache-2.0

import { defineConfig } from "tsup";

export default defineConfig({
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    minify: true,
    treeshake: true,
    sourcemap: false,
    shims: true,
    clean: true,
    target: "es2022",
    external: ["../wasm-dist/chartplus_wasm.js"],
    esbuildOptions(options) {
        options.legalComments = "none";
        options.banner = {
            js: "/* chartplusjs v1.9.2 | Apache-2.0 | https://github.com/Magpiny/chartplusjs */",
        };
    },
});
