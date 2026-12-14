// tsup.config.ts
// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

/**
 * esbuild plugin that inlines `LayoutIdx.*` and `Cp*.*` numeric constants inside `src/`
 * so `dist/index.js` and `dist/index.cjs` tree-shake the 220-entry `LayoutIdx` table
 * completely while preserving the standalone `chartplusjs/abi` export and all public enums.
 */
function inlineLayoutIdxPlugin() {
    const layoutSrc = readFileSync("src/abi/layout-indices.ts", "utf8");
    const layoutMap = new Map<string, string>();
    for (const [, key, val] of layoutSrc.matchAll(/\b((?:SIZE|OFF)_[A-Z0-9_]+):\s*(\d+)/g)) {
        layoutMap.set(key!, val!);
    }
    const re = /\bLayoutIdx\.((?:SIZE|OFF)_[A-Z0-9_]+)\b/g;
    return {
        name: "inline-layout-idx",
        setup(build: {
            onLoad: (
                opts: { filter: RegExp },
                cb: (args: { path: string }) => { contents: string; loader: "ts" } | undefined,
            ) => void;
        }) {
            build.onLoad({ filter: /[/\\]src[/\\].*\.ts$/ }, (args) => {
                if (args.path.endsWith("layout-indices.ts")) {
                    return undefined;
                }
                const source = readFileSync(args.path, "utf8");
                if (!source.includes("LayoutIdx.")) {
                    return undefined;
                }
                return {
                    contents: source.replace(re, (full, key: string) => layoutMap.get(key) ?? full),
                    loader: "ts",
                };
            });
        },
    };
}

export default defineConfig({
    entry: {
        index: "src/index.ts",
        abi: "src/abi/layout-indices.ts",
    },
    format: ["esm", "cjs"],
    dts: true,
    minify: true,
    treeshake: true,
    splitting: false,
    sourcemap: false,
    shims: false,
    clean: true,
    target: "es2022",
    external: ["../wasm-dist/chartplus_wasm.js"],
    esbuildPlugins: [inlineLayoutIdxPlugin()],
    esbuildOptions(options) {
        options.legalComments = "none";
        options.banner = {
            js: "/* chartplusjs v0.2.4 | Apache-2.0 | https://github.com/Magpiny/chartplusjs */",
        };
    },
});
