/**
 * @file src/types/series.ts
 * @description Series and options interfaces for the core 10 ChartplusJS chart kernels.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type {
    CpCandleStyle,
    CpCategoricalStackMode,
    CpDecimationAlgorithm,
    CpHeatmapPalette,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpLineDashStyle,
    CpLineSeriesMode,
} from "../types/enums.js";
import type { ColorInput, DataPoint2D, ScreenPoint } from "./common.js";

export interface LineSeriesSpec {
    name?: string;
    color?: ColorInput;
    mode?: CpLineSeriesMode | "line" | "area";
    dashStyle?: CpLineDashStyle | "solid" | "dashed" | "dotted";
    lineWidth?: number;
    showMarkers?: boolean;
    visible?: boolean;
    decimation?: CpDecimationAlgorithm | "none" | "lttb" | "minmax";
    maxRenderPoints?: number;
    maxRetainedSamples?: number;
}

export interface LineHitResult {
    seriesIdx: number;
    sampleIdx: number;
    dataPoint: DataPoint2D;
    screenPoint: ScreenPoint;
    distanceSq: number;
}

export interface ScatterSeriesSpec {
    name?: string;
    color?: ColorInput;
    pointRadius?: number;
    fillAlpha?: number;
    showDropStemsIn3d?: boolean;
    visible?: boolean;
    decimation?: CpDecimationAlgorithm | "none" | "lttb" | "minmax";
    maxRenderPoints?: number;
}

export interface CategoricalSeriesSpec {
    name?: string;
    color?: ColorInput;
    visible?: boolean;
    values: readonly number[] | Float64Array;
}

export interface BarColumnOptions {
    stackMode?: CpCategoricalStackMode | "grouped" | "stacked";
    categoryFillRatio?: number;
    groupGapRatio?: number;
    showCategoryLabels?: boolean;
    showValueLabels?: boolean;
}

export interface ComboLineSeriesSpec {
    name?: string;
    color?: ColorInput;
    mode?: CpLineSeriesMode | "line" | "area";
    dashStyle?: CpLineDashStyle | "solid" | "dashed" | "dotted";
    lineWidth?: number;
    showMarkers?: boolean;
    useSecondaryYAxis?: boolean;
    visible?: boolean;
    values: readonly number[] | Float64Array;
}

export interface OhlcSample {
    open: number;
    high: number;
    low: number;
    close: number;
    label?: string;
}

export interface CandlestickOptions {
    style?: CpCandleStyle | "candlestick" | "ohlc";
    bodyWidthRatio?: number;
    wickWidthPx?: number;
    hollowBullish?: boolean;
    showCategoryLabels?: boolean;
    bullishColor?: ColorInput;
    bearishColor?: ColorInput;
}

export interface PieSliceSpec {
    label?: string;
    value: number;
    color?: ColorInput;
    exploded?: boolean;
    visible?: boolean;
}

export interface PieChartOptions {
    innerRadiusRatio?: number;
    startAngleDeg?: number;
    explodeOffsetPx?: number;
    extrudeDepthPx?: number;
    showSliceLabels?: boolean;
    showPercentages?: boolean;
}

export interface HeatmapOptions {
    palette?: CpHeatmapPalette | "viridis" | "plasma" | "thermal" | "diverging";
    minValue?: number;
    maxValue?: number;
    cellGapPx?: number;
    showAxisLabels?: boolean;
    showCellValues?: boolean;
    valuePrecision?: number;
}

export interface HistogramBin {
    lower: number;
    upper: number;
    count: number;
    normalizedValue: number;
}

export interface HistogramOptions {
    seriesName?: string;
    binRule?: CpHistogramBinRule | "sturges" | "scott" | "freedman-diaconis" | "fixed";
    normalization?: CpHistogramNormalization | "count" | "probability" | "density";
    fixedBinCount?: number;
    maxBinCount?: number;
    binGapPx?: number;
    color?: ColorInput;
    showBinLabels?: boolean;
}
