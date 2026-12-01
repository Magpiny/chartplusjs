// src/types/chart_config.ts
// SPDX-License-Identifier: Apache-2.0

import type {
    CpChartScaleMode,
    CpLiveWindowMode,
    CpRenderDimension,
    CpScaleType,
    CpThemePreset,
} from "./enums.js";
import type { ColorRgba, RectBounds, ScreenPoint } from "./common.js";

export type ThemePresetInput =
    | CpThemePreset
    | "midnight-pro"
    | "clinical-light"
    | "nordic-slate"
    | "terminal-amber";

export type RenderDimensionInput = CpRenderDimension | "2d" | "3d";

export type ScaleTypeInput = CpScaleType | "linear" | "logarithmic" | "log";

export type ChartScaleModeInput =
    | CpChartScaleMode
    | "static-fit"
    | "static"
    | "live-sliding"
    | "live";

export type LiveWindowModeInput =
    | CpLiveWindowMode
    | "sliding-duration"
    | "duration"
    | "sliding-sample-count"
    | "samples";

/**
 * Parameters governing 3D oblique extrusion depth and face lighting contrast
 * (mirrors C ABI `CpExtrusion3DConfig`).
 */
export interface Extrusion3DConfig {
    dimension?: RenderDimensionInput;
    depthPixels?: number;
    angleDeg?: number;
    topLightFactor?: number;
    sideShadeFactor?: number;
}

/**
 * Automatic axis tick density and domain rounding configuration
 * (mirrors C ABI `CpAxisScaleConfig`).
 */
export interface AxisScaleConfig {
    scaleType?: ScaleTypeInput;
    targetTickCount?: number;
    snapBoundsToTicks?: boolean;
    anchorZero?: boolean;
}

/**
 * Live streaming sliding X-window and adaptive grid scaling parameters
 * (mirrors C ABI `CpLiveStreamConfig`).
 */
export interface LiveStreamConfig {
    windowMode?: LiveWindowModeInput;
    windowDuration?: number;
    windowSampleCount?: number;
    yHeadroomRatio?: number;
    includeZeroOrigin?: boolean;
    adaptiveGridDensity?: boolean;
    minLabelFontPt?: number;
}

/**
 * Visual and structural configuration shared across all Chartplus chart types
 * (mirrors C ABI `CpChartConfig`).
 */
export interface ChartConfig {
    title?: string;
    subtitle?: string;
    xAxisTitle?: string;
    /** Shorthand alias for `xAxisTitle`. */
    xLabel?: string;
    yAxisTitle?: string;
    /** Shorthand alias for `yAxisTitle`. */
    yLabel?: string;
    secondaryYAxisTitle?: string;

    hasSecondaryYAxis?: boolean;
    showGrid?: boolean;
    showLegend?: boolean;
    highlightZeroOrigin?: boolean;

    scaleMode?: ChartScaleModeInput;
    liveStreamConfig?: LiveStreamConfig;
    /** Shorthand alias for `liveStreamConfig`. */
    liveStream?: LiveStreamConfig;

    themePreset?: ThemePresetInput;
    /** Shorthand alias for `themePreset`. */
    theme?: ThemePresetInput;

    /** Shorthand alias for `projection3d.dimension`. */
    dimension?: RenderDimensionInput;
    projection3d?: Extrusion3DConfig;

    xAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `xAxisConfig`. */
    xAxis?: AxisScaleConfig;
    yAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `yAxisConfig`. */
    yAxis?: AxisScaleConfig;
    secondaryYAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `secondaryYAxisConfig`. */
    secondaryYAxis?: AxisScaleConfig;
}

/**
 * Interactive hover crosshair and floating tooltip overlay descriptor
 * (mirrors C ABI `CpHoverOverlay`).
 */
export interface HoverOverlay {
    active: boolean;
    cursorPos: ScreenPoint;
    readoutText?: string;
}

/**
 * Resolved legend item metadata and screen-space hit-testing bounds
 * (mirrors C ABI `CpLegendItemInfo`).
 */
export interface LegendItemInfo {
    seriesIdx: number;
    swatchRect: RectBounds;
    hitRect: RectBounds;
    color: Required<ColorRgba>;
    visible: boolean;
}
