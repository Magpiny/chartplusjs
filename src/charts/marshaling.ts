/**
 * @file src/charts/marshaling.ts
 * @description Zero-GC C ABI struct marshaling helpers for the core 10 chart series specs
 *              and options, writing strictly via introspected `LayoutIdx` offsets.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import {
    CpCandleStyle,
    CpCategoricalStackMode,
    CpDecimationAlgorithm,
    CpHeatmapPalette,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpLineDashStyle,
    CpLineSeriesMode,
} from "../types/enums.js";
import { LayoutIdx } from "../abi/layout-indices.js";
import type { ScratchArena } from "../abi/scratch-arena.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig, RadialChartConfig } from "../types/chart_config.js";
import type {
    BarColumnOptions,
    CandlestickOptions,
    CategoricalSeriesSpec,
    ComboLineSeriesSpec,
    HeatmapOptions,
    HistogramOptions,
    LineSeriesSpec,
    OhlcSample,
    PieChartOptions,
    PieSliceSpec,
    ScatterSeriesSpec,
} from "../types/series.js";

function toLineMode(v?: CpLineSeriesMode | "line" | "area"): number {
    if (typeof v === "number") return v;
    return v === "area" ? CpLineSeriesMode.AREA_FILLED : CpLineSeriesMode.LINE_ONLY;
}

function toDashStyle(v?: CpLineDashStyle | "solid" | "dashed" | "dotted"): number {
    if (typeof v === "number") return v;
    if (v === "dashed") return CpLineDashStyle.DASHED;
    if (v === "dotted") return CpLineDashStyle.DOTTED;
    return CpLineDashStyle.SOLID;
}

function toDecimation(
    v?: CpDecimationAlgorithm | "none" | "lttb" | "minmax",
    fallback: CpDecimationAlgorithm = CpDecimationAlgorithm.LTTB,
): number {
    if (typeof v === "number") return v;
    if (v === "none") return CpDecimationAlgorithm.NONE;
    if (v === "minmax") return CpDecimationAlgorithm.MIN_MAX;
    if (v === "lttb") return CpDecimationAlgorithm.LTTB;
    return fallback;
}

function toStackMode(v?: CpCategoricalStackMode | "grouped" | "stacked"): number {
    if (typeof v === "number") return v;
    return v === "stacked" ? CpCategoricalStackMode.STACKED : CpCategoricalStackMode.GROUPED;
}

function toCandleStyle(v?: CpCandleStyle | "candlestick" | "ohlc"): number {
    if (typeof v === "number") return v;
    return v === "ohlc" ? CpCandleStyle.OHLC_BAR : CpCandleStyle.CANDLESTICK;
}

function toHeatmapPalette(
    v?: CpHeatmapPalette | "viridis" | "plasma" | "thermal" | "diverging",
): number {
    if (typeof v === "number") return v;
    if (v === "plasma") return CpHeatmapPalette.PLASMA;
    if (v === "thermal") return CpHeatmapPalette.THERMAL;
    if (v === "diverging") return CpHeatmapPalette.DIVERGING_COOL_WARM;
    return CpHeatmapPalette.VIRIDIS;
}

function toHistogramBinRule(
    v?: CpHistogramBinRule | "sturges" | "scott" | "freedman-diaconis" | "fixed",
): number {
    if (typeof v === "number") return v;
    if (v === "sturges") return CpHistogramBinRule.STURGES;
    if (v === "scott") return CpHistogramBinRule.SCOTT;
    if (v === "fixed") return CpHistogramBinRule.FIXED_COUNT;
    return CpHistogramBinRule.FREEDMAN_DIACONIS;
}

function toHistogramNorm(
    v?: CpHistogramNormalization | "count" | "probability" | "density",
): number {
    if (typeof v === "number") return v;
    if (v === "probability") return CpHistogramNormalization.PROBABILITY;
    if (v === "density") return CpHistogramNormalization.DENSITY;
    return CpHistogramNormalization.COUNT;
}

/** Allocates a native `CpChartHandle` inside a transient `ScratchArena` frame. */
export function allocHandle(
    runtime: ChartplusRuntime,
    fn: (arena: ScratchArena, outPtr: number) => number,
    context: string,
): number {
    return runtime.withScratch((arena) => {
        const outPtr = arena.alloc(4, 4);
        const status = fn(arena, outPtr);
        runtime.checkStatus(status, context);
        return runtime.exports.HEAPU32[outPtr >> 2]!;
    });
}

/** Allocates an extended chart handle after marshaling an optional `ChartConfig`/`RadialChartConfig`. */
export function createExtHandle(
    runtime: ChartplusRuntime,
    config: ChartConfig | RadialChartConfig | undefined,
    createFn: (cfgPtr: number, outPtr: number) => number,
    context: string,
): number {
    return allocHandle(
        runtime,
        (arena, outPtr) => createFn(config ? runtime.writeChartConfig(arena, config) : 0, outPtr),
        context,
    );
}

export function writeLineSeriesSpec(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    spec: LineSeriesSpec,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_LINE_SPEC]!, 8);
    const namePtr = spec.name !== undefined ? arena.writeUtf8(spec.name) : 0;

    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const u32 = rt.exports.HEAPU32;
    const f64 = rt.exports.HEAPF64;

    u32[ptr >> 2] = namePtr;
    if (spec.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_LINE_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_LINE_COLOR]!, spec.color);
    }

    i32[(ptr + L[LayoutIdx.OFF_LINE_MODE]!) >> 2] = toLineMode(spec.mode);
    i32[(ptr + L[LayoutIdx.OFF_LINE_DASH]!) >> 2] = toDashStyle(spec.dashStyle);
    f64[(ptr + L[LayoutIdx.OFF_LINE_WIDTH]!) >> 3] = spec.lineWidth ?? 0.0;
    u8[ptr + L[LayoutIdx.OFF_LINE_MARKERS]!] = spec.showMarkers ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_LINE_VISIBLE]!] = (spec.visible ?? true) ? 1 : 0;
    i32[(ptr + L[LayoutIdx.OFF_LINE_DECIM]!) >> 2] = toDecimation(
        spec.decimation,
        CpDecimationAlgorithm.LTTB,
    );
    u32[(ptr + L[LayoutIdx.OFF_LINE_MAX_PTS]!) >> 2] = spec.maxRenderPoints ?? 4000;
    u32[(ptr + L[LayoutIdx.OFF_LINE_MAX_RETAINED]!) >> 2] = spec.maxRetainedSamples ?? 65536;

    return ptr;
}

export function writeScatterSeriesSpec(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    spec: ScatterSeriesSpec,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_SCATTER_SPEC]!, 8);
    const namePtr = spec.name !== undefined ? arena.writeUtf8(spec.name) : 0;

    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const u32 = rt.exports.HEAPU32;
    const f64 = rt.exports.HEAPF64;

    u32[ptr >> 2] = namePtr;
    if (spec.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_SCAT_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_SCAT_COLOR]!, spec.color);
    }
    f64[(ptr + L[LayoutIdx.OFF_SCAT_RADIUS]!) >> 3] = spec.pointRadius ?? 4.0;
    u8[ptr + L[LayoutIdx.OFF_SCAT_ALPHA]!] = (spec.fillAlpha ?? 210) & 0xff;
    u8[ptr + L[LayoutIdx.OFF_SCAT_STEMS]!] = (spec.showDropStemsIn3d ?? true) ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_SCAT_VISIBLE]!] = (spec.visible ?? true) ? 1 : 0;
    i32[(ptr + L[LayoutIdx.OFF_SCAT_DECIM]!) >> 2] = toDecimation(
        spec.decimation,
        CpDecimationAlgorithm.NONE,
    );
    u32[(ptr + L[LayoutIdx.OFF_SCAT_MAX_PTS]!) >> 2] = spec.maxRenderPoints ?? 10000;

    return ptr;
}

export function writeBarColumnOptions(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    options?: BarColumnOptions,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_BAR_COL_OPTS]!, 8);
    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const f64 = rt.exports.HEAPF64;

    i32[(ptr + L[LayoutIdx.OFF_BC_STACK]!) >> 2] = toStackMode(options?.stackMode);
    f64[(ptr + L[LayoutIdx.OFF_BC_FILL_RATIO]!) >> 3] = options?.categoryFillRatio ?? 0.72;
    f64[(ptr + L[LayoutIdx.OFF_BC_GAP_RATIO]!) >> 3] = options?.groupGapRatio ?? 0.14;
    u8[ptr + L[LayoutIdx.OFF_BC_SHOW_CAT]!] = (options?.showCategoryLabels ?? true) ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_BC_SHOW_VAL]!] = options?.showValueLabels ? 1 : 0;

    return ptr;
}

export function writeCategoricalSeriesSpec(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    spec: CategoricalSeriesSpec,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_CAT_SPEC]!, 8);
    const namePtr = spec.name !== undefined ? arena.writeUtf8(spec.name) : 0;
    const vals = arena.writeFloat64Array(spec.values);

    const u8 = rt.exports.HEAPU8;
    const u32 = rt.exports.HEAPU32;

    u32[ptr >> 2] = namePtr;
    if (spec.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_CAT_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_CAT_COLOR]!, spec.color);
    }
    u8[ptr + L[LayoutIdx.OFF_CAT_VISIBLE]!] = (spec.visible ?? true) ? 1 : 0;
    u32[(ptr + L[LayoutIdx.OFF_CAT_VALUES]!) >> 2] = vals.ptr;
    u32[(ptr + L[LayoutIdx.OFF_CAT_COUNT]!) >> 2] = vals.count;

    return ptr;
}

export function writeComboLineSeriesSpec(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    spec: ComboLineSeriesSpec,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_COMBO_LINE_SPEC]!, 8);
    const namePtr = spec.name !== undefined ? arena.writeUtf8(spec.name) : 0;
    const vals = arena.writeFloat64Array(spec.values);

    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const u32 = rt.exports.HEAPU32;
    const f64 = rt.exports.HEAPF64;

    u32[ptr >> 2] = namePtr;
    if (spec.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_COMBO_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_COMBO_COLOR]!, spec.color);
    }
    i32[(ptr + L[LayoutIdx.OFF_COMBO_MODE]!) >> 2] = toLineMode(spec.mode);
    i32[(ptr + L[LayoutIdx.OFF_COMBO_DASH]!) >> 2] = toDashStyle(spec.dashStyle);
    f64[(ptr + L[LayoutIdx.OFF_COMBO_WIDTH]!) >> 3] = spec.lineWidth ?? 0.0;
    u8[ptr + L[LayoutIdx.OFF_COMBO_MARKERS]!] = spec.showMarkers ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_COMBO_SEC_Y]!] = spec.useSecondaryYAxis ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_COMBO_VISIBLE]!] = (spec.visible ?? true) ? 1 : 0;
    u32[(ptr + L[LayoutIdx.OFF_COMBO_VALUES]!) >> 2] = vals.ptr;
    u32[(ptr + L[LayoutIdx.OFF_COMBO_COUNT]!) >> 2] = vals.count;

    return ptr;
}

export function writeCandlestickOptions(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    options?: CandlestickOptions,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_CANDLE_OPTS]!, 8);
    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const f64 = rt.exports.HEAPF64;

    i32[(ptr + L[LayoutIdx.OFF_CND_STYLE]!) >> 2] = toCandleStyle(options?.style);
    f64[(ptr + L[LayoutIdx.OFF_CND_BODY_RATIO]!) >> 3] = options?.bodyWidthRatio ?? 0.64;
    f64[(ptr + L[LayoutIdx.OFF_CND_WICK_PX]!) >> 3] = options?.wickWidthPx ?? 1.5;
    u8[ptr + L[LayoutIdx.OFF_CND_HOLLOW]!] = options?.hollowBullish ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_CND_SHOW_CAT]!] = (options?.showCategoryLabels ?? true) ? 1 : 0;

    if (options?.bullishColor !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_CND_HAS_BULL]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_CND_BULL_COLOR]!, options.bullishColor);
    }
    if (options?.bearishColor !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_CND_HAS_BEAR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_CND_BEAR_COLOR]!, options.bearishColor);
    }

    return ptr;
}

export function writeOhlcSampleAt(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    ptr: number,
    sample: OhlcSample,
): void {
    const L = rt.layout;
    const labelPtr = sample.label !== undefined ? arena.writeUtf8(sample.label) : 0;
    const f64 = rt.exports.HEAPF64;
    const u32 = rt.exports.HEAPU32;
    const base = ptr >> 3;

    f64[base] = sample.open;
    f64[base + 1] = sample.high;
    f64[base + 2] = sample.low;
    f64[base + 3] = sample.close;
    u32[(ptr + L[LayoutIdx.OFF_OHLC_LABEL]!) >> 2] = labelPtr;
}

export function writePieChartOptions(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    options?: PieChartOptions,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_PIE_OPTS]!, 8);
    const u8 = rt.exports.HEAPU8;
    const f64 = rt.exports.HEAPF64;

    f64[(ptr + L[LayoutIdx.OFF_PIE_INNER_RATIO]!) >> 3] = options?.innerRadiusRatio ?? 0.0;
    f64[(ptr + L[LayoutIdx.OFF_PIE_START_DEG]!) >> 3] = options?.startAngleDeg ?? -90.0;
    f64[(ptr + L[LayoutIdx.OFF_PIE_EXPLODE_PX]!) >> 3] = options?.explodeOffsetPx ?? 12.0;
    f64[(ptr + L[LayoutIdx.OFF_PIE_EXTRUDE_PX]!) >> 3] = options?.extrudeDepthPx ?? 18.0;
    u8[ptr + L[LayoutIdx.OFF_PIE_SHOW_LABELS]!] = (options?.showSliceLabels ?? true) ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_PIE_SHOW_PCT]!] = (options?.showPercentages ?? true) ? 1 : 0;

    return ptr;
}

export function writePieSliceAt(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    ptr: number,
    slice: PieSliceSpec,
): void {
    const L = rt.layout;
    const labelPtr = slice.label !== undefined ? arena.writeUtf8(slice.label) : 0;
    const u8 = rt.exports.HEAPU8;
    const u32 = rt.exports.HEAPU32;
    const f64 = rt.exports.HEAPF64;

    u32[ptr >> 2] = labelPtr;
    f64[(ptr + L[LayoutIdx.OFF_PIE_VALUE]!) >> 3] = slice.value;
    if (slice.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_PIE_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_PIE_COLOR]!, slice.color);
    }
    u8[ptr + L[LayoutIdx.OFF_PIE_EXPLODED]!] = slice.exploded ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_PIE_VISIBLE]!] = (slice.visible ?? true) ? 1 : 0;
}

export function writeHeatmapOptions(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    options?: HeatmapOptions,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_HEATMAP_OPTS]!, 8);
    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const f64 = rt.exports.HEAPF64;

    i32[(ptr + L[LayoutIdx.OFF_HM_PALETTE]!) >> 2] = toHeatmapPalette(options?.palette);
    if (options?.minValue !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_HM_HAS_MIN]!] = 1;
        f64[(ptr + L[LayoutIdx.OFF_HM_MIN_VAL]!) >> 3] = options.minValue;
    }
    if (options?.maxValue !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_HM_HAS_MAX]!] = 1;
        f64[(ptr + L[LayoutIdx.OFF_HM_MAX_VAL]!) >> 3] = options.maxValue;
    }
    f64[(ptr + L[LayoutIdx.OFF_HM_GAP_PX]!) >> 3] = options?.cellGapPx ?? 1.0;
    u8[ptr + L[LayoutIdx.OFF_HM_SHOW_AXIS]!] = (options?.showAxisLabels ?? true) ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_HM_SHOW_CELL]!] = options?.showCellValues ? 1 : 0;
    u8[ptr + L[LayoutIdx.OFF_HM_PRECISION]!] = (options?.valuePrecision ?? 2) & 0xff;

    return ptr;
}

export function writeHistogramOptions(
    arena: ScratchArena,
    rt: ChartplusRuntime,
    options?: HistogramOptions,
): number {
    const L = rt.layout;
    const ptr = arena.zero(L[LayoutIdx.SIZE_HIST_OPTS]!, 8);
    const namePtr = options?.seriesName !== undefined ? arena.writeUtf8(options.seriesName) : 0;

    const u8 = rt.exports.HEAPU8;
    const i32 = rt.exports.HEAP32;
    const u32 = rt.exports.HEAPU32;
    const f64 = rt.exports.HEAPF64;

    if (options?.seriesName !== undefined) {
        u32[(ptr + L[LayoutIdx.OFF_HIST_NAME]!) >> 2] = namePtr;
    }
    i32[(ptr + L[LayoutIdx.OFF_HIST_RULE]!) >> 2] = toHistogramBinRule(options?.binRule);
    i32[(ptr + L[LayoutIdx.OFF_HIST_NORM]!) >> 2] = toHistogramNorm(options?.normalization);
    u32[(ptr + L[LayoutIdx.OFF_HIST_FIXED_CNT]!) >> 2] = options?.fixedBinCount ?? 10;
    u32[(ptr + L[LayoutIdx.OFF_HIST_MAX_CNT]!) >> 2] = options?.maxBinCount ?? 128;
    f64[(ptr + L[LayoutIdx.OFF_HIST_GAP_PX]!) >> 3] = options?.binGapPx ?? 1.5;
    if (options?.color !== undefined) {
        u8[ptr + L[LayoutIdx.OFF_HIST_HAS_COLOR]!] = 1;
        rt.writeRgba(ptr + L[LayoutIdx.OFF_HIST_COLOR]!, options.color);
    }
    u8[ptr + L[LayoutIdx.OFF_HIST_SHOW_LABELS]!] = options?.showBinLabels ? 1 : 0;

    return ptr;
}
