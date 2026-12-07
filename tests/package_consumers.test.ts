/**
 * @file tests/package_consumers.test.ts
 * @description End-to-end packed npm tarball compatibility tests across npm, pnpm,
 *              Bun, Deno, Vite, and TypeScript (bundler & nodenext).
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadChartplus } from "../src/index.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(HERE, "..");
const REQUIRE_ALL_RUNTIMES = process.env.REQUIRE_ALL_RUNTIMES === "1";

function hasCommand(cmd: string): boolean {
    const res = spawnSync(cmd, ["--version"], { stdio: "ignore" });
    return res.status === 0;
}

function runCmd(
    cmd: string,
    args: string[],
    cwd: string,
    extraEnv?: Record<string, string>,
): string {
    return execFileSync(cmd, args, {
        cwd,
        encoding: "utf8",
        env: { ...process.env, ...extraEnv },
        stdio: ["ignore", "pipe", "pipe"],
    });
}

const HAS_PNPM = hasCommand("pnpm");
const HAS_BUN = hasCommand("bun");
const HAS_DENO = hasCommand("deno");

const CONSUMER_ESM_SCRIPT = `
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { loadChartplus, LineChart, FrameList } from "chartplusjs";

const rt = await loadChartplus();
const chart = new LineChart(rt, { title: "Consumer ESM", theme: "midnight-pro" });
chart.addSeries({ name: "S1", mode: "area" }, new Float64Array([0, 1, 1, 4, 2, 2]));
const frame = new FrameList(rt);
chart.renderFrame(frame, { width: 640, height: 360 });
const cmds = frame.getBufferView().commandCount;
if (cmds <= 5) throw new Error("Expected >5 draw commands, got " + cmds);
frame.dispose();
chart.dispose();
rt.dispose();

// Verify wasmBinary and locateFile hooks are honored by Emscripten
const req = createRequire(import.meta.url);
const wasmPath = req.resolve("chartplusjs/wasm");
const wasmBytes = new Uint8Array(await readFile(wasmPath));
const rtBin = await loadChartplus({ wasmBinary: wasmBytes });
if (rtBin.layout.length !== 220) throw new Error("Unexpected layout length: " + rtBin.layout.length);
rtBin.dispose();

let locateHit = false;
const rtLoc = await loadChartplus({
    locateFile: (p) => {
        locateHit = true;
        return p.endsWith(".wasm") ? wasmPath : p;
    },
});
if (!locateHit) throw new Error("locateFile was not invoked by Emscripten loader");
rtLoc.dispose();

console.log(JSON.stringify({ ok: true, cmds, locateHit }));
`;

const CONSUMER_CJS_SCRIPT = `
const { loadChartplus, LineChart } = require("chartplusjs");
loadChartplus().then((rt) => {
    const chart = new LineChart(rt, { title: "Consumer CJS" });
    chart.addSeries({ name: "S1" }, [{ x: 0, y: 2 }, { x: 1, y: 5 }]);
    const cmds = chart.buildFrame({ width: 640, height: 360 }).getBufferView().commandCount;
    if (cmds <= 5) throw new Error("Expected >5 draw commands, got " + cmds);
    chart.dispose();
    rt.dispose();
    console.log(JSON.stringify({ ok: true, cmds }));
});
`;

const DENO_SCRIPT = `
import { loadChartplus, LineChart, FrameList } from "chartplusjs";

const rt = await loadChartplus();
const chart = new LineChart(rt, { title: "Consumer Deno", theme: "nordic-slate" });
chart.addSeries({ name: "S1", mode: "line" }, new Float64Array([0, 10, 1, 20, 2, 15]));
const frame = new FrameList(rt);
chart.renderFrame(frame, { width: 640, height: 360 });
const cmds = frame.getBufferView().commandCount;
if (cmds <= 5) throw new Error("Expected >5 draw commands, got " + cmds);
frame.dispose();
chart.dispose();
rt.dispose();
console.log(JSON.stringify({ ok: true, cmds }));
`;

describe("Packed npm tarball consumer compatibility (npm, pnpm, bun, deno, vite)", () => {
    let workDir = "";
    let tarballPath = "";

    beforeAll(() => {
        workDir = mkdtempSync(join(tmpdir(), "chartplusjs-consumers-"));
        const packOut = runCmd("npm", ["pack", "--pack-destination", workDir], PKG_ROOT);
        const tgzName = packOut
            .trim()
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.endsWith(".tgz"))
            .pop();
        if (!tgzName) {
            throw new Error(`npm pack did not report a .tgz filename:\n${packOut}`);
        }
        tarballPath = join(workDir, tgzName);
    }, 60_000);

    afterAll(() => {
        if (workDir) {
            rmSync(workDir, { recursive: true, force: true });
        }
    });

    it("installs and runs in npm (ESM, CJS, wasmBinary, locateFile, and TS bundler/nodenext)", () => {
        const dir = join(workDir, "npm-consumer");
        runCmd("mkdir", ["-p", dir], workDir);
        writeFileSync(
            join(dir, "package.json"),
            JSON.stringify({ name: "npm-consumer", private: true, type: "module" }, null, 2),
        );
        runCmd("npm", ["install", "--no-audit", "--no-fund", tarballPath], dir);

        writeFileSync(join(dir, "esm.mjs"), CONSUMER_ESM_SCRIPT);
        const esmOut = JSON.parse(runCmd("node", ["esm.mjs"], dir).trim()) as {
            ok: boolean;
            cmds: number;
            locateHit: boolean;
        };
        expect(esmOut.ok).toBe(true);
        expect(esmOut.cmds).toBeGreaterThan(5);
        expect(esmOut.locateHit).toBe(true);

        writeFileSync(join(dir, "cjs.cjs"), CONSUMER_CJS_SCRIPT);
        const cjsOut = JSON.parse(runCmd("node", ["cjs.cjs"], dir).trim()) as {
            ok: boolean;
            cmds: number;
        };
        expect(cjsOut.ok).toBe(true);
        expect(cjsOut.cmds).toBeGreaterThan(5);

        // Verify TypeScript consumers under both NodeNext and Bundler moduleResolution
        writeFileSync(
            join(dir, "types-check.ts"),
            `import { loadChartplus, LineChart, CpThemePreset, type ChartConfig } from "chartplusjs";
const cfg: ChartConfig = { title: "Typed", themePreset: CpThemePreset.MIDNIGHT_PRO };
export async function check() {
    const rt = await loadChartplus();
    const chart = new LineChart(rt, cfg);
    chart.dispose();
    rt.dispose();
}
`,
        );
        const tscBin = join(PKG_ROOT, "node_modules", ".bin", "tsc");
        for (const mode of ["bundler", "nodenext"] as const) {
            writeFileSync(
                join(dir, `tsconfig.${mode}.json`),
                JSON.stringify(
                    {
                        compilerOptions: {
                            target: "ES2022",
                            module: mode === "nodenext" ? "NodeNext" : "ESNext",
                            moduleResolution: mode === "nodenext" ? "NodeNext" : "Bundler",
                            strict: true,
                            noEmit: true,
                            skipLibCheck: true,
                        },
                        include: ["types-check.ts"],
                    },
                    null,
                    2,
                ),
            );
            runCmd(tscBin, ["-p", `tsconfig.${mode}.json`], dir);
        }
    }, 60_000);

    it("bundles cleanly with Vite (including emitted .wasm asset and ?url import)", () => {
        const dir = join(workDir, "vite-consumer");
        runCmd("mkdir", ["-p", dir], workDir);
        writeFileSync(
            join(dir, "package.json"),
            JSON.stringify({ name: "vite-consumer", private: true, type: "module" }, null, 2),
        );
        writeFileSync(
            join(dir, "index.html"),
            `<!doctype html><html><body><canvas id="c"></canvas><script type="module" src="/main.js"></script></body></html>\n`,
        );
        writeFileSync(
            join(dir, "main.js"),
            `import wasmUrl from "chartplusjs/wasm?url";
import { loadChartplus, LineChart, ChartCanvasHost } from "chartplusjs";

async function boot() {
    const rt = await loadChartplus({ wasmUrl });
    const chart = new LineChart(rt, { title: "Vite App" });
    chart.addSeries({ name: "Voltage", mode: "area" }, new Float64Array([0, 1, 1, 2]));
    const canvas = document.getElementById("c");
    if (canvas) {
        new ChartCanvasHost(canvas, chart);
    }
}
boot();
`,
        );
        runCmd("npm", ["install", "--no-audit", "--no-fund", tarballPath], dir);

        const viteBin = join(PKG_ROOT, "node_modules", ".bin", "vite");
        runCmd(viteBin, ["build"], dir, {
            NODE_PATH: join(PKG_ROOT, "node_modules"),
        });

        const assets = readdirSync(join(dir, "dist", "assets"));
        const wasmAssets = assets.filter((f) => f.endsWith(".wasm"));
        const jsAssets = assets.filter((f) => f.endsWith(".js"));
        expect(wasmAssets.length).toBeGreaterThanOrEqual(1);
        expect(jsAssets.length).toBeGreaterThanOrEqual(1);

        const wasmBytes = readFileSync(join(dir, "dist", "assets", wasmAssets[0]!));
        expect(wasmBytes.byteLength).toBeGreaterThan(100_000);
    }, 60_000);

    it("supports Deno's globalThis.Deno.readFile loader path without Node globals", async () => {
        const origDeno = (globalThis as Record<string, unknown>).Deno;
        let denoReadCalled = false;
        (globalThis as Record<string, unknown>).Deno = {
            readFile: async (url: URL) => {
                denoReadCalled = true;
                return new Uint8Array(readFileSync(url));
            },
        };
        try {
            using rt = await loadChartplus();
            expect(denoReadCalled).toBe(true);
            expect(rt.layout.length).toBe(220);
        } finally {
            if (origDeno === undefined) {
                delete (globalThis as Record<string, unknown>).Deno;
            } else {
                (globalThis as Record<string, unknown>).Deno = origDeno;
            }
        }
    });

    it.skipIf(!HAS_PNPM && !REQUIRE_ALL_RUNTIMES)(
        "installs and runs in pnpm (ESM & CJS)",
        () => {
            expect(HAS_PNPM, "pnpm must be installed when REQUIRE_ALL_RUNTIMES=1").toBe(true);
            const dir = join(workDir, "pnpm-consumer");
            runCmd("mkdir", ["-p", dir], workDir);
            writeFileSync(
                join(dir, "package.json"),
                JSON.stringify({ name: "pnpm-consumer", private: true, type: "module" }, null, 2),
            );
            runCmd("pnpm", ["add", tarballPath], dir);

            writeFileSync(join(dir, "esm.mjs"), CONSUMER_ESM_SCRIPT);
            const esmOut = JSON.parse(runCmd("node", ["esm.mjs"], dir).trim()) as {
                ok: boolean;
                cmds: number;
            };
            expect(esmOut.ok).toBe(true);
            expect(esmOut.cmds).toBeGreaterThan(5);

            writeFileSync(join(dir, "cjs.cjs"), CONSUMER_CJS_SCRIPT);
            const cjsOut = JSON.parse(runCmd("node", ["cjs.cjs"], dir).trim()) as {
                ok: boolean;
                cmds: number;
            };
            expect(cjsOut.ok).toBe(true);
        },
        60_000,
    );

    it.skipIf(!HAS_BUN && !REQUIRE_ALL_RUNTIMES)(
        "installs and runs in Bun",
        () => {
            expect(HAS_BUN, "bun must be installed when REQUIRE_ALL_RUNTIMES=1").toBe(true);
            const dir = join(workDir, "bun-consumer");
            runCmd("mkdir", ["-p", dir], workDir);
            writeFileSync(
                join(dir, "package.json"),
                JSON.stringify({ name: "bun-consumer", private: true, type: "module" }, null, 2),
            );
            runCmd("bun", ["add", tarballPath], dir);

            writeFileSync(join(dir, "esm.mjs"), CONSUMER_ESM_SCRIPT);
            const out = JSON.parse(runCmd("bun", ["run", "esm.mjs"], dir).trim()) as {
                ok: boolean;
                cmds: number;
            };
            expect(out.ok).toBe(true);
            expect(out.cmds).toBeGreaterThan(5);
        },
        60_000,
    );

    it.skipIf(!HAS_DENO && !REQUIRE_ALL_RUNTIMES)(
        "installs and runs in Deno",
        () => {
            expect(HAS_DENO, "deno must be installed when REQUIRE_ALL_RUNTIMES=1").toBe(true);
            const dir = join(workDir, "deno-consumer");
            runCmd("mkdir", ["-p", dir], workDir);
            writeFileSync(
                join(dir, "package.json"),
                JSON.stringify(
                    {
                        name: "deno-consumer",
                        private: true,
                        type: "module",
                    },
                    null,
                    2,
                ),
            );
            // Deno requires --node-modules-dir=manual when importing local file: npm tarballs
            runCmd("npm", ["install", "--no-audit", "--no-fund", tarballPath], dir);
            writeFileSync(
                join(dir, "deno.json"),
                JSON.stringify({ nodeModulesDir: "manual" }, null, 2),
            );
            writeFileSync(join(dir, "main.ts"), DENO_SCRIPT);

            const out = JSON.parse(
                runCmd(
                    "deno",
                    ["run", "--node-modules-dir=manual", "--allow-read", "main.ts"],
                    dir,
                ).trim(),
            ) as { ok: boolean; cmds: number };
            expect(out.ok).toBe(true);
            expect(out.cmds).toBeGreaterThan(5);
        },
        60_000,
    );
});
