/**
 * @file src/core/runtime.ts
 * @description WebAssembly runtime lifecycle, ABI layout introspection, color helpers,
 *              and C ABI marshaling for `ChartConfig` and `ExportOptions`.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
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
    RadialChartConfig,
} from "../types/chart_config.js";
import type {
    AbiCapabilities,
    AbiVersion,
    ColorInput,
    ColorRgba,
    ResolvedViewport,
    Viewport,
} from "../types/common.js";
import type { ExportOptions } from "../types/export.js";
import { importDefaultWasmFactory, tryLoadDenoWasmBinary } from "../wasm_module.js";
import { ChartplusError, checkCpStatus } from "./error.js";
import { registerNativeFinalizer, unregisterNativeFinalizer } from "./finalizer.js";

/**
 * Options for customizing how `chartplus_wasm.wasm` is fetched or instantiated.
 */
export interface LoadChartplusOptions {
    /** Raw `.wasm` bytes (bypasses `fetch` / filesystem loading). */
    readonly wasmBinary?: Uint8Array;
    /** Explicit URL or path to `chartplus_wasm.wasm` (useful with Vite `?url` or custom CDNs). */
    readonly wasmUrl?: string;
    /** Custom Emscripten `locateFile` hook. */
    readonly locateFile?: (path: string, prefix: string) => string;
    /** Custom Emscripten `instantiateWasm` hook (useful for strict CSP or precompiled `WebAssembly.Module`). */
    readonly instantiateWasm?: (
        imports: WebAssembly.Imports,
        receiveInstance: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void,
    ) => Record<string, unknown> | void;
    /** Optional pre-imported Emscripten module factory override. */
    readonly factory?: EmscriptenModuleFactory;
}

/**
 * Constructs a clamped 8-bit `ColorRgba` color object.
 *
 * @param r - Red channel (`0–255`).
 * @param g - Green channel (`0–255`).
 * @param b - Blue channel (`0–255`).
 * @param a - Alpha channel (`0–255`, default `255`).
 */
export function rgba(r: number, g: number, b: number, a = 255): Required<ColorRgba> {
    return { r: r & 0xff, g: g & 0xff, b: b & 0xff, a: a & 0xff };
}

/**
 * Parses a `#RGB`, `#RGBA`, `#RRGGBB`, or `#RRGGBBAA` hex string into a `ColorRgba`.
 *
 * @param hex - Hex color string (leading `#` optional).
 * @param alpha - Default alpha channel (`0–255`) when not encoded in `hex`.
 */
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

/**
 * Packs a `ColorInput` (`ColorRgba` or CSS hex string) into a little-endian `uint32`
 * (`R | G<<8 | B<<16 | A<<24`) for compact WASM FFI parameters.
 */
export function packRgba(color?: ColorInput): number {
    if (color === undefined) {
        return 0;
    }
    const c = typeof color === "string" ? hexToRgba(color) : color;
    const r = c.r & 0xff;
    const g = c.g & 0xff;
    const b = c.b & 0xff;
    const a = (c.a ?? 255) & 0xff;
    return (r | (g << 8) | (b << 16) | (a << 24)) >>> 0;
}

/**
 * Sanitizes a user-supplied `Viewport` so dimensions and margins are always finite,
 * non-negative, and leave at least 16×16 px of drawable plot area.
 */
export function resolveSafeViewport(vp: Viewport): ResolvedViewport {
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

/**
 * Active instance of the Chartplus C++23 WebAssembly engine, owning the introspected
 * ABI layout table and reusable auto-shrinking `ScratchArena`.
 */
export class ChartplusRuntime implements Disposable {
    public readonly exports: ChartplusWasmExports;
    public readonly layout: StructLayoutTable;
    public readonly abiVersion: Readonly<AbiVersion>;
    public readonly versionString: string;
    private readonly arena: ScratchArena;
    private cachedDefaultMargins:
        | { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
        | null = null;
    private disposed = false;

    /** Creates a runtime wrapper around instantiated Emscripten WASM exports. */
    public constructor(exports: ChartplusWasmExports) {
        this.exports = exports;
        this.arena = new ScratchArena(exports);
        this.layout = this.readAbiLayout();
        this.abiVersion = this.readAbiVersion();
        this.versionString = `${this.abiVersion.major}.${this.abiVersion.minor}.${this.abiVersion.patch}`;
        const capturedArena = this.arena;
        registerNativeFinalizer(this, () => {
            capturedArena.dispose();
        });
    }

    /** Executes `fn` inside a nested-safe scratch allocation scope and unwinds automatically. */
    public withScratch<T>(fn: (arena: ScratchArena) => T): T {
        if (this.disposed) {
            throw new Error("ChartplusRuntime has already been destroyed.");
        }
        const saved = this.arena.saveOffset();
        try {
            return fn(this.arena);
        } finally {
            this.arena.restoreOffset(saved);
        }
    }

    /** Validates a native `CpStatus` code and throws a descriptive `ChartplusError` on failure. */
    public checkStatus(status: number, operation: string): void {
        checkCpStatus(this.exports, status, operation);
    }

    /** Returns a copy of the compiled WASM binary's semantic & struct ABI version. */
    public getAbiVersion(): AbiVersion {
        return { ...this.abiVersion };
    }

    /**
     * Validates that the loaded WASM engine is binary-compatible with
     * `(expectedMajor, expectedMinor, expectedStructAbi)`.
     */
    public checkAbiCompatibility(
        expectedMajor: number,
        expectedMinor: number,
        expectedStructAbi = 1,
    ): boolean {
        return (
            this.exports._CpCheckAbiCompatibility(
                expectedMajor,
                expectedMinor,
                expectedStructAbi,
            ) === (CpStatus.OK as number)
        );
    }

    /** Queries the loaded WASM engine's ABI capabilities, limits, and feature bitmask. */
    public getAbiCapabilities(): AbiCapabilities {
        return this.withScratch((arena) => {
            const CAPS_SIZE = 48;
            const ptr = arena.zero(CAPS_SIZE, 8);
            this.exports.HEAPU32[ptr >> 2] = CAPS_SIZE;
            const status = this.exports._CpGetAbiCapabilities(ptr);
            this.checkStatus(status, "CpGetAbiCapabilities");
            const u32 = this.exports.HEAPU32;
            const i32 = ptr >> 2;
            const maxStrLo = u32[i32 + 4]!;
            const maxStrHi = u32[i32 + 5]!;
            const maxElemLo = u32[i32 + 6]!;
            const maxElemHi = u32[i32 + 7]!;
            return {
                structSize: u32[i32]!,
                chartTypeCount: u32[i32 + 1]!,
                pointerWidthBytes: u32[i32 + 2]!,
                featureFlags: u32[i32 + 3]!,
                maxStringBytes: maxStrLo + maxStrHi * 0x1_0000_0000,
                maxElementCount: maxElemLo + maxElemHi * 0x1_0000_0000,
            };
        });
    }

    /** Queries (and caches) the C++ engine's default viewport margins in CSS pixels. */
    public getDefaultMargins(): { left: number; right: number; top: number; bottom: number } {
        if (this.cachedDefaultMargins === null) {
            this.cachedDefaultMargins = this.withScratch((arena) => {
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
        return { ...this.cachedDefaultMargins };
    }

    /** Resolves and clamps a user-supplied `Viewport` into a safe `ResolvedViewport`. */
    public resolveViewport(vp: Viewport): ResolvedViewport {
        return resolveSafeViewport(vp);
    }

    /** Writes a `ColorInput` into 4 consecutive bytes (`R, G, B, A`) in WASM linear memory. */
    public writeRgba(ptr: number, color: ColorInput): void {
        const c = typeof color === "string" ? hexToRgba(color) : color;
        const u8 = this.exports.HEAPU8;
        u8[ptr] = c.r & 0xff;
        u8[ptr + 1] = c.g & 0xff;
        u8[ptr + 2] = c.b & 0xff;
        u8[ptr + 3] = (c.a ?? 255) & 0xff;
    }

    /** Marshals a `ChartConfig` or `RadialChartConfig` into a scratch-allocated `CpChartConfig` struct. */
    public writeChartConfig(
        arena: ScratchArena,
        config?: ChartConfig | RadialChartConfig,
    ): number {
        const L = this.layout;
        const ptr = arena.zero(L[LayoutIdx.SIZE_CHART_CONFIG]!, 8);
        this.exports._CpWasmDefaultChartConfig(ptr);
        if (!config) {
            return ptr;
        }
        const cfg = config as ChartConfig;

        const xTitle = cfg.xAxisTitle ?? cfg.xLabel;
        const yTitle = cfg.yAxisTitle ?? cfg.yLabel;

        // Allocate UTF-8 strings BEFORE grabbing HEAP views so memory.grow cannot detach them.
        const titlePtr = cfg.title !== undefined ? arena.writeUtf8(cfg.title) : null;
        const subtitlePtr = cfg.subtitle !== undefined ? arena.writeUtf8(cfg.subtitle) : null;
        const xTitlePtr = xTitle !== undefined ? arena.writeUtf8(xTitle) : null;
        const yTitlePtr = yTitle !== undefined ? arena.writeUtf8(yTitle) : null;
        const secYTitlePtr =
            cfg.secondaryYAxisTitle !== undefined
                ? arena.writeUtf8(cfg.secondaryYAxisTitle)
                : null;

        const u8 = this.exports.HEAPU8;
        const i32 = this.exports.HEAP32;
        const u32 = this.exports.HEAPU32;
        const f64 = this.exports.HEAPF64;

        const setU8 = (base: number, idx: LayoutIdx, v?: boolean): void => {
            if (v !== undefined) u8[base + L[idx]!] = v ? 1 : 0;
        };
        const setF64 = (base: number, idx: LayoutIdx, v?: number): void => {
            if (v !== undefined) f64[(base + L[idx]!) >> 3] = v;
        };
        const setU32 = (base: number, idx: LayoutIdx, v: number | null): void => {
            if (v !== null) u32[(base + L[idx]!) >> 2] = v;
        };

        setU32(ptr, LayoutIdx.OFF_CFG_TITLE, titlePtr);
        setU32(ptr, LayoutIdx.OFF_CFG_SUBTITLE, subtitlePtr);
        setU32(ptr, LayoutIdx.OFF_CFG_X_TITLE, xTitlePtr);
        setU32(ptr, LayoutIdx.OFF_CFG_Y_TITLE, yTitlePtr);
        setU32(ptr, LayoutIdx.OFF_CFG_SEC_Y_TITLE, secYTitlePtr);

        setU8(ptr, LayoutIdx.OFF_CFG_HAS_SEC_Y, cfg.hasSecondaryYAxis);
        setU8(ptr, LayoutIdx.OFF_CFG_SHOW_GRID, cfg.showGrid);
        setU8(ptr, LayoutIdx.OFF_CFG_SHOW_LEGEND, cfg.showLegend);
        setU8(ptr, LayoutIdx.OFF_CFG_HIGHLIGHT_ZERO, cfg.highlightZeroOrigin);

        const rawScale = cfg.scaleMode;
        if (rawScale !== undefined) {
            i32[(ptr + L[LayoutIdx.OFF_CFG_SCALE_MODE]!) >> 2] =
                typeof rawScale === "number"
                    ? rawScale
                    : rawScale === "live-sliding" || rawScale === "live"
                      ? CpChartScaleMode.LIVE_SLIDING
                      : CpChartScaleMode.STATIC_FIT;
        }

        const rawTheme = cfg.themePreset ?? cfg.theme;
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

        const live: LiveStreamConfig | undefined = cfg.liveStreamConfig ?? cfg.liveStream;
        if (live) {
            const base = ptr + L[LayoutIdx.OFF_CFG_LIVE_STREAM]!;
            if (live.windowMode !== undefined) {
                i32[(base + L[LayoutIdx.OFF_LIVE_MODE]!) >> 2] =
                    typeof live.windowMode === "number"
                        ? live.windowMode
                        : live.windowMode === "sliding-sample-count" || live.windowMode === "samples"
                          ? CpLiveWindowMode.SLIDING_SAMPLE_COUNT
                          : live.windowMode === "paged-sweep" || live.windowMode === "paged"
                            ? CpLiveWindowMode.PAGED_SWEEP
                            : CpLiveWindowMode.SLIDING_DURATION;
            }
            setF64(base, LayoutIdx.OFF_LIVE_DURATION, live.windowDuration);
            if (live.windowSampleCount !== undefined) {
                u32[(base + L[LayoutIdx.OFF_LIVE_SAMPLES]!) >> 2] = live.windowSampleCount;
            }
            setF64(base, LayoutIdx.OFF_LIVE_HEADROOM, live.yHeadroomRatio);
            setU8(base, LayoutIdx.OFF_LIVE_ZERO, live.includeZeroOrigin);
            setU8(base, LayoutIdx.OFF_LIVE_ADAPTIVE, live.adaptiveGridDensity);
            setF64(base, LayoutIdx.OFF_LIVE_MIN_FONT, live.minLabelFontPt);
            if (L.length > (LayoutIdx.OFF_LIVE_PAGE_ADVANCE as number)) {
                setF64(base, LayoutIdx.OFF_LIVE_PAGE_ADVANCE, live.pageAdvanceRatio);
            }
        }

        const proj: Extrusion3DConfig | undefined = cfg.projection3d;
        const dim = proj?.dimension ?? cfg.dimension;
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
            setF64(base, LayoutIdx.OFF_3D_DEPTH, proj?.depthPixels);
            setF64(base, LayoutIdx.OFF_3D_ANGLE, proj?.angleDeg);
            setF64(base, LayoutIdx.OFF_3D_TOP_LIGHT, proj?.topLightFactor);
            setF64(base, LayoutIdx.OFF_3D_SIDE_SHADE, proj?.sideShadeFactor);
        }

        this.writeAxisConfig(ptr + L[LayoutIdx.OFF_CFG_X_AXIS]!, cfg.xAxisConfig ?? cfg.xAxis);
        this.writeAxisConfig(ptr + L[LayoutIdx.OFF_CFG_Y_AXIS]!, cfg.yAxisConfig ?? cfg.yAxis);
        this.writeAxisConfig(
            ptr + L[LayoutIdx.OFF_CFG_SEC_Y_AXIS]!,
            cfg.secondaryYAxisConfig ?? cfg.secondaryYAxis,
        );

        return ptr;
    }

    /** Marshals `ExportOptions` into a scratch-allocated `CpExportOptions` struct. */
    public writeExportOptions(arena: ScratchArena, options?: ExportOptions): number {
        const L = this.layout;
        const optPtr = arena.zero(L[LayoutIdx.SIZE_EXPORT_OPTIONS]!, 8);
        this.exports._CpWasmDefaultExportOptions(optPtr);
        if (!options) {
            return optPtr;
        }

        // Allocate strings BEFORE grabbing HEAP views so memory.grow cannot detach them.
        const fontFamilyPtr =
            options.fontFamily !== undefined ? arena.writeUtf8(options.fontFamily) : -1;
        const titlePtr = options.title !== undefined ? arena.writeUtf8(options.title) : -1;
        const descPtr =
            options.description !== undefined ? arena.writeUtf8(options.description) : -1;
        const authorPtr = options.author !== undefined ? arena.writeUtf8(options.author) : -1;

        const u8 = this.exports.HEAPU8;
        const i32 = this.exports.HEAP32;
        const u32 = this.exports.HEAPU32;
        const f64 = this.exports.HEAPF64;

        const setF64 = (idx: LayoutIdx, v?: number): void => {
            if (v !== undefined) f64[(optPtr + L[idx]!) >> 3] = v;
        };
        const setBool = (idx: LayoutIdx, v?: boolean): void => {
            if (v !== undefined) u8[optPtr + L[idx]!] = v ? 1 : 0;
        };
        const setI32 = (idx: LayoutIdx, v?: number): void => {
            if (v !== undefined) i32[(optPtr + L[idx]!) >> 2] = v;
        };
        const setU32 = (idx: LayoutIdx, v?: number): void => {
            if (v !== undefined) u32[(optPtr + L[idx]!) >> 2] = v;
        };

        setF64(LayoutIdx.OFF_EXP_SCALE, options.scale);
        setF64(LayoutIdx.OFF_EXP_DPI, options.dpi);
        setBool(LayoutIdx.OFF_EXP_TRANSPARENT, options.transparentBackground);
        setBool(LayoutIdx.OFF_EXP_DETERMINISTIC, options.deterministic);
        setBool(LayoutIdx.OFF_EXP_COMPRESS_PDF, options.compressPdf);
        setBool(LayoutIdx.OFF_EXP_SVG_RESPONSIVE, options.svgResponsive);
        setBool(LayoutIdx.OFF_EXP_LINEAR_ALPHA, options.linearAlphaBlend);
        if (options.floatPrecision !== undefined) {
            u8[optPtr + L[LayoutIdx.OFF_EXP_PRECISION]!] = options.floatPrecision & 0xff;
        }
        setI32(LayoutIdx.OFF_EXP_COMPRESSION, options.compression);
        setI32(LayoutIdx.OFF_EXP_SVG_TEXT_MODE, options.svgTextMode);
        setI32(LayoutIdx.OFF_EXP_PDF_PAGE_SIZE, options.pdfPageSize);
        setI32(LayoutIdx.OFF_EXP_PDF_ORIENT, options.pdfOrientation);
        setF64(LayoutIdx.OFF_EXP_PDF_MARGIN_MM, options.pdfMarginMm);
        setF64(LayoutIdx.OFF_EXP_PDF_CUSTOM_W, options.pdfCustomWidthMm);
        setF64(LayoutIdx.OFF_EXP_PDF_CUSTOM_H, options.pdfCustomHeightMm);
        setU32(LayoutIdx.OFF_EXP_MAX_PIXEL_DIM, options.maxPixelDim);
        setU32(LayoutIdx.OFF_EXP_MAX_OUTPUT_BYTES, options.maxOutputBytes);
        setU32(LayoutIdx.OFF_EXP_FONT, options.fontHandle);
        if (fontFamilyPtr >= 0) setU32(LayoutIdx.OFF_EXP_FONT_FAMILY, fontFamilyPtr);
        if (titlePtr >= 0) setU32(LayoutIdx.OFF_EXP_TITLE, titlePtr);
        if (descPtr >= 0) setU32(LayoutIdx.OFF_EXP_DESCRIPTION, descPtr);
        if (authorPtr >= 0) setU32(LayoutIdx.OFF_EXP_AUTHOR, authorPtr);

        return optPtr;
    }

    /** Releases the native WASM scratch arena owned by this runtime. */
    public destroy(): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        unregisterNativeFinalizer(this);
        this.arena.dispose();
    }

    /** Alias for `destroy()`. */
    public dispose(): void {
        this.destroy();
    }

    /** Deterministic cleanup hook for TypeScript `using` blocks. */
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
 * that initialize the WASM runtime once per page or Web Worker).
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

/** Resets the cached `initChartplus()` singleton promise (intended for test suites). */
export function resetChartplusRuntimeForTests(): void {
    cachedRuntimePromise = null;
}
