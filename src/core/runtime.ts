// src/core/runtime.ts
// SPDX-License-Identifier: Apache-2.0

import {
    CpChartScaleMode,
    CpLiveWindowMode,
    CpRenderDimension,
    CpScaleType,
    CpStatus,
    CpThemePreset,
} from "../types/enums.js";
import type { ChartplusWasmExports, EmscriptenModuleFactory } from "../abi/exports.js";
import { LayoutIdx, type StructLayoutTable } from "../abi/layout-indices.js";
import { ScratchArena } from "../abi/scratch-arena.js";
import type {
    AxisScaleConfig,
    ChartConfig,
    Extrusion3DConfig,
    LiveStreamConfig,
} from "../types/chart_config.js";
import type {
    AbiVersion,
    ColorInput,
    ColorRgba,
    ResolvedViewport,
    Viewport,
} from "../types/common.js";
import { importDefaultWasmFactory, tryLoadDenoWasmBinary } from "../wasm_module.js";
import { ChartplusError, checkCpStatus } from "./error.js";

export interface LoadChartplusOptions {
    /** Raw `.wasm` bytes (bypasses `fetch` / filesystem loading). */
    wasmBinary?: Uint8Array;
    /** Explicit URL or path to `chartplus_wasm.wasm` (useful with Vite `?url` or custom CDNs). */
    wasmUrl?: string;
    /** Custom Emscripten `locateFile` hook. */
    locateFile?: (path: string, prefix: string) => string;
    /** Custom Emscripten `instantiateWasm` hook (useful for strict CSP or precompiled `WebAssembly.Module`). */
    instantiateWasm?: (
        imports: WebAssembly.Imports,
        receiveInstance: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void,
    ) => Record<string, unknown> | void;
    /** Optional pre-imported Emscripten module factory override. */
    factory?: EmscriptenModuleFactory;
}

export function rgba(r: number, g: number, b: number, a = 255): Required<ColorRgba> {
    return { r: r & 0xff, g: g & 0xff, b: b & 0xff, a: a & 0xff };
}

export function hexToRgba(hex: string, alpha = 255): Required<ColorRgba> {
    const clean = hex.trim().replace(/^#/, "");
    if (clean.length === 3 || clean.length === 4) {
        const r = Number.parseInt(clean[0]! + clean[0]!, 16);
        const g = Number.parseInt(clean[1]! + clean[1]!, 16);
        const b = Number.parseInt(clean[2]! + clean[2]!, 16);
        const a = clean.length === 4 ? Number.parseInt(clean[3]! + clean[3]!, 16) : alpha;
        return rgba(r, g, b, a);
    }
    const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
    const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
    const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
    const a = clean.length >= 8 ? Number.parseInt(clean.slice(6, 8), 16) : alpha;
    return rgba(r, g, b, a);
}

export class ChartplusRuntime implements Disposable {
    public readonly exports: ChartplusWasmExports;
    public readonly layout: StructLayoutTable;
    public readonly abiVersion: Readonly<AbiVersion>;
    public readonly versionString: string;
    private readonly arena: ScratchArena;

    public constructor(exports: ChartplusWasmExports) {
        this.exports = exports;
        this.arena = new ScratchArena(exports);
        this.layout = this.readAbiLayout();
        this.abiVersion = this.readAbiVersion();
        this.versionString = `${this.abiVersion.major}.${this.abiVersion.minor}.${this.abiVersion.patch}`;
    }

    public withScratch<T>(fn: (arena: ScratchArena) => T): T {
        const saved = this.arena.saveOffset();
        try {
            return fn(this.arena);
        } finally {
            this.arena.restoreOffset(saved);
        }
    }

    public checkStatus(status: number, operation: string): void {
        checkCpStatus(this.exports, status, operation);
    }

    public getAbiVersion(): AbiVersion {
        return { ...this.abiVersion };
    }

    public getDefaultMargins(): { left: number; right: number; top: number; bottom: number } {
        return this.withScratch((arena) => {
            const ptr = arena.alloc(this.layout[LayoutIdx.SIZE_MARGINS]!, 8);
            this.exports._CpWasmDefaultMargins(ptr);
            const f64 = this.exports.HEAPF64;
            const base = ptr >> 3;
            return {
                left: f64[base]!,
                right: f64[base + 1]!,
                top: f64[base + 2]!,
                bottom: f64[base + 3]!,
            };
        });
    }

    public resolveViewport(vp: Viewport): ResolvedViewport {
        const left =
            typeof vp.margins?.left === "number" && Number.isFinite(vp.margins.left) && vp.margins.left >= 0
                ? vp.margins.left
                : 56;
        const right =
            typeof vp.margins?.right === "number" && Number.isFinite(vp.margins.right) && vp.margins.right >= 0
                ? vp.margins.right
                : 20;
        const top =
            typeof vp.margins?.top === "number" && Number.isFinite(vp.margins.top) && vp.margins.top >= 0
                ? vp.margins.top
                : 24;
        const bottom =
            typeof vp.margins?.bottom === "number" && Number.isFinite(vp.margins.bottom) && vp.margins.bottom >= 0
                ? vp.margins.bottom
                : 40;
        const rawW = vp.width ?? vp.totalWidth ?? 800;
        const rawH = vp.height ?? vp.totalHeight ?? 450;
        return {
            width: Math.max(left + right + 16, Number.isFinite(rawW) && rawW > 0 ? rawW : 800),
            height: Math.max(top + bottom + 16, Number.isFinite(rawH) && rawH > 0 ? rawH : 450),
            left,
            right,
            top,
            bottom,
        };
    }

    public writeRgba(ptr: number, color: ColorInput): void {
        const c = typeof color === "string" ? hexToRgba(color) : color;
        const u8 = this.exports.HEAPU8;
        u8[ptr] = c.r & 0xff;
        u8[ptr + 1] = c.g & 0xff;
        u8[ptr + 2] = c.b & 0xff;
        u8[ptr + 3] = (c.a ?? 255) & 0xff;
    }

    public writeChartConfig(arena: ScratchArena, config?: ChartConfig): number {
        const L = this.layout;
        const ptr = arena.zero(L[LayoutIdx.SIZE_CHART_CONFIG]!, 8);
        this.exports._CpWasmDefaultChartConfig(ptr);
        if (!config) {
            return ptr;
        }

        const xTitle = config.xAxisTitle ?? config.xLabel;
        const yTitle = config.yAxisTitle ?? config.yLabel;

        // Allocate UTF-8 strings before caching TypedArray views (alloc can grow WASM memory).
        const titlePtr = config.title !== undefined ? arena.writeUtf8(config.title) : null;
        const subtitlePtr = config.subtitle !== undefined ? arena.writeUtf8(config.subtitle) : null;
        const xTitlePtr = xTitle !== undefined ? arena.writeUtf8(xTitle) : null;
        const yTitlePtr = yTitle !== undefined ? arena.writeUtf8(yTitle) : null;
        const secYTitlePtr =
            config.secondaryYAxisTitle !== undefined
                ? arena.writeUtf8(config.secondaryYAxisTitle)
                : null;

        const u8 = this.exports.HEAPU8;
        const i32 = this.exports.HEAP32;
        const u32 = this.exports.HEAPU32;
        const f64 = this.exports.HEAPF64;

        if (titlePtr !== null) u32[(ptr + L[LayoutIdx.OFF_CFG_TITLE]!) >> 2] = titlePtr;
        if (subtitlePtr !== null) u32[(ptr + L[LayoutIdx.OFF_CFG_SUBTITLE]!) >> 2] = subtitlePtr;
        if (xTitlePtr !== null) u32[(ptr + L[LayoutIdx.OFF_CFG_X_TITLE]!) >> 2] = xTitlePtr;
        if (yTitlePtr !== null) u32[(ptr + L[LayoutIdx.OFF_CFG_Y_TITLE]!) >> 2] = yTitlePtr;
        if (secYTitlePtr !== null) u32[(ptr + L[LayoutIdx.OFF_CFG_SEC_Y_TITLE]!) >> 2] = secYTitlePtr;

        if (config.hasSecondaryYAxis !== undefined) {
            u8[ptr + L[LayoutIdx.OFF_CFG_HAS_SEC_Y]!] = config.hasSecondaryYAxis ? 1 : 0;
        }
        if (config.showGrid !== undefined) {
            u8[ptr + L[LayoutIdx.OFF_CFG_SHOW_GRID]!] = config.showGrid ? 1 : 0;
        }
        if (config.showLegend !== undefined) {
            u8[ptr + L[LayoutIdx.OFF_CFG_SHOW_LEGEND]!] = config.showLegend ? 1 : 0;
        }
        if (config.highlightZeroOrigin !== undefined) {
            u8[ptr + L[LayoutIdx.OFF_CFG_HIGHLIGHT_ZERO]!] = config.highlightZeroOrigin ? 1 : 0;
        }

        const rawScale = config.scaleMode;
        if (rawScale !== undefined) {
            i32[(ptr + L[LayoutIdx.OFF_CFG_SCALE_MODE]!) >> 2] =
                typeof rawScale === "number"
                    ? rawScale
                    : rawScale === "live-sliding" || rawScale === "live"
                        ? CpChartScaleMode.LIVE_SLIDING
                        : CpChartScaleMode.STATIC_FIT;
        }

        const rawTheme = config.themePreset ?? config.theme;
        if (rawTheme !== undefined) {
            i32[(ptr + L[LayoutIdx.OFF_CFG_THEME]!) >> 2] =
                typeof rawTheme === "number"
                    ? rawTheme
                    : rawTheme === "clinical-light"
                        ? CpThemePreset.CLINICAL_LIGHT
                        : rawTheme === "nordic-slate"
                            ? CpThemePreset.NORDIC_SLATE
                            : rawTheme === "terminal-amber"
                                ? CpThemePreset.TERMINAL_AMBER
                                : CpThemePreset.MIDNIGHT_PRO;
        }

        const live: LiveStreamConfig | undefined = config.liveStreamConfig ?? config.liveStream;
        if (live) {
            const base = ptr + L[LayoutIdx.OFF_CFG_LIVE_STREAM]!;
            if (live.windowMode !== undefined) {
                i32[(base + L[LayoutIdx.OFF_LIVE_MODE]!) >> 2] =
                    typeof live.windowMode === "number"
                        ? live.windowMode
                        : live.windowMode === "sliding-sample-count" || live.windowMode === "samples"
                            ? CpLiveWindowMode.SLIDING_SAMPLE_COUNT
                            : CpLiveWindowMode.SLIDING_DURATION;
            }
            if (live.windowDuration !== undefined) {
                f64[(base + L[LayoutIdx.OFF_LIVE_DURATION]!) >> 3] = live.windowDuration;
            }
            if (live.windowSampleCount !== undefined) {
                u32[(base + L[LayoutIdx.OFF_LIVE_SAMPLES]!) >> 2] = live.windowSampleCount;
            }
            if (live.yHeadroomRatio !== undefined) {
                f64[(base + L[LayoutIdx.OFF_LIVE_HEADROOM]!) >> 3] = live.yHeadroomRatio;
            }
            if (live.includeZeroOrigin !== undefined) {
                u8[base + L[LayoutIdx.OFF_LIVE_ZERO]!] = live.includeZeroOrigin ? 1 : 0;
            }
            if (live.adaptiveGridDensity !== undefined) {
                u8[base + L[LayoutIdx.OFF_LIVE_ADAPTIVE]!] = live.adaptiveGridDensity ? 1 : 0;
            }
            if (live.minLabelFontPt !== undefined) {
                f64[(base + L[LayoutIdx.OFF_LIVE_MIN_FONT]!) >> 3] = live.minLabelFontPt;
            }
        }

        const proj: Extrusion3DConfig | undefined = config.projection3d;
        const dim = proj?.dimension ?? config.dimension;
        if (proj || dim !== undefined) {
            const base = ptr + L[LayoutIdx.OFF_CFG_PROJ_3D]!;
            if (dim !== undefined) {
                i32[(base + L[LayoutIdx.OFF_3D_DIM]!) >> 2] =
                    typeof dim === "number"
                        ? dim
                        : dim === "3d"
                            ? CpRenderDimension.DIM_3D
                            : CpRenderDimension.DIM_2D;
            }
            if (proj?.depthPixels !== undefined) {
                f64[(base + L[LayoutIdx.OFF_3D_DEPTH]!) >> 3] = proj.depthPixels;
            }
            if (proj?.angleDeg !== undefined) {
                f64[(base + L[LayoutIdx.OFF_3D_ANGLE]!) >> 3] = proj.angleDeg;
            }
            if (proj?.topLightFactor !== undefined) {
                f64[(base + L[LayoutIdx.OFF_3D_TOP_LIGHT]!) >> 3] = proj.topLightFactor;
            }
            if (proj?.sideShadeFactor !== undefined) {
                f64[(base + L[LayoutIdx.OFF_3D_SIDE_SHADE]!) >> 3] = proj.sideShadeFactor;
            }
        }

        this.writeAxisConfig(ptr + L[LayoutIdx.OFF_CFG_X_AXIS]!, config.xAxisConfig ?? config.xAxis);
        this.writeAxisConfig(ptr + L[LayoutIdx.OFF_CFG_Y_AXIS]!, config.yAxisConfig ?? config.yAxis);
        this.writeAxisConfig(
            ptr + L[LayoutIdx.OFF_CFG_SEC_Y_AXIS]!,
            config.secondaryYAxisConfig ?? config.secondaryYAxis,
        );

        return ptr;
    }

    public destroy(): void {
        this.arena.dispose();
    }

    public dispose(): void {
        this.destroy();
    }

    public [Symbol.dispose](): void {
        this.destroy();
    }

    private writeAxisConfig(base: number, axis?: AxisScaleConfig): void {
        if (!axis) return;
        const L = this.layout;
        const u8 = this.exports.HEAPU8;
        const i32 = this.exports.HEAP32;
        const u32 = this.exports.HEAPU32;
        if (axis.scaleType !== undefined) {
            i32[(base + L[LayoutIdx.OFF_AXIS_TYPE]!) >> 2] =
                typeof axis.scaleType === "number"
                    ? axis.scaleType
                    : axis.scaleType === "logarithmic" || axis.scaleType === "log"
                        ? CpScaleType.LOGARITHMIC
                        : CpScaleType.LINEAR;
        }
        if (axis.targetTickCount !== undefined) {
            u32[(base + L[LayoutIdx.OFF_AXIS_TICKS]!) >> 2] = axis.targetTickCount;
        }
        if (axis.snapBoundsToTicks !== undefined) {
            u8[base + L[LayoutIdx.OFF_AXIS_SNAP]!] = axis.snapBoundsToTicks ? 1 : 0;
        }
        if (axis.anchorZero !== undefined) {
            u8[base + L[LayoutIdx.OFF_AXIS_ANCHOR_ZERO]!] = axis.anchorZero ? 1 : 0;
        }
    }

    private readAbiVersion(): Readonly<AbiVersion> {
        return this.withScratch((arena) => {
            const ptr = arena.alloc(this.layout[LayoutIdx.SIZE_ABI_VERSION]!, 4);
            this.exports._CpWasmGetAbiVersion(ptr);
            const u32 = this.exports.HEAPU32;
            const base = ptr >> 2;
            return Object.freeze({
                major: u32[base]!,
                minor: u32[base + 1]!,
                patch: u32[base + 2]!,
                structAbi: u32[base + 3]!,
            });
        });
    }

    private readAbiLayout(): StructLayoutTable {
        return this.withScratch((arena) => {
            const length = this.exports._CpWasmGetLayoutTableLength();
            if (length <= 0) {
                throw new ChartplusError(
                    CpStatus.INTERNAL_ERROR,
                    "CpWasmGetLayoutTableLength",
                    "Returned an empty layout table.",
                );
            }
            const ptr = arena.zero(length * 4, 4);
            this.exports._CpWasmGetLayoutTable(ptr, length);
            const base = ptr >> 2;
            return new Uint32Array(this.exports.HEAPU32.subarray(base, base + length));
        });
    }
}

async function buildEmscriptenOverrides(
    options: LoadChartplusOptions,
): Promise<Record<string, unknown>> {
    const overrides: Record<string, unknown> = {};
    if (options.wasmBinary !== undefined) {
        overrides.wasmBinary = options.wasmBinary;
    } else if (
        options.wasmUrl === undefined &&
        options.locateFile === undefined &&
        options.instantiateWasm === undefined
    ) {
        const denoBytes = await tryLoadDenoWasmBinary();
        if (denoBytes !== undefined) {
            overrides.wasmBinary = denoBytes;
        }
    }
    if (options.locateFile !== undefined) {
        overrides.locateFile = options.locateFile;
    } else if (options.wasmUrl !== undefined) {
        const targetUrl = options.wasmUrl;
        overrides.locateFile = (path: string) => (path.endsWith(".wasm") ? targetUrl : path);
    }
    if (options.instantiateWasm !== undefined) {
        overrides.instantiateWasm = options.instantiateWasm;
    }
    return overrides;
}

/** Instantiates a fresh `ChartplusRuntime` backed by the compiled C++23 WASM engine. */
export async function loadChartplus(
    options: LoadChartplusOptions = {},
): Promise<ChartplusRuntime> {
    const factory = options.factory ?? (await importDefaultWasmFactory());
    const overrides = await buildEmscriptenOverrides(options);
    const exports = await factory(overrides);
    return new ChartplusRuntime(exports);
}

let cachedRuntimePromise: Promise<ChartplusRuntime> | null = null;

/**
 * Returns a shared singleton `ChartplusRuntime` (convenience alias for apps
 * that initialize the WASM runtime once per page/worker).
 */
export function initChartplus(
    options: LoadChartplusOptions = {},
): Promise<ChartplusRuntime> {
    if (cachedRuntimePromise !== null) {
        return cachedRuntimePromise;
    }
    const promise = loadChartplus(options).catch((err: unknown) => {
        cachedRuntimePromise = null;
        throw err;
    });
    cachedRuntimePromise = promise;
    return promise;
}

export function resetChartplusRuntimeForTests(): void {
    cachedRuntimePromise = null;
}
