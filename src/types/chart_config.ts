/**
 * @file src/types/chart_config.ts
 * @description Shared chart configuration, 3D extrusion, axis scaling, live streaming,
 *              hover overlay, and legend item interfaces.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type {
    CpChartScaleMode,
    CpLiveWindowMode,
    CpRenderDimension,
    CpScaleType,
    CpThemePreset,
} from "./enums.js";
import type { ColorRgba, RectBounds, ScreenPoint } from "./common.js";

/** Theme preset enum or friendly string alias. */
export type ThemePresetInput =
    | CpThemePreset
    | "midnight-pro"
    | "clinical-light"
    | "nordic-slate"
    | "terminal-amber";

/** 2D/3D render dimension enum or string alias. */
export type RenderDimensionInput = CpRenderDimension | "2d" | "3d";

/** Linear/logarithmic axis scale enum or string alias. */
export type ScaleTypeInput = CpScaleType | "linear" | "logarithmic" | "log";

/** Static-fit vs. live-sliding scale mode enum or string alias. */
export type ChartScaleModeInput =
    | CpChartScaleMode
    | "static-fit"
    | "static"
    | "live-sliding"
    | "live";

/** Live streaming window mode enum or string alias. */
export type LiveWindowModeInput =
    | CpLiveWindowMode
    | "sliding-duration"
    | "duration"
    | "sliding-sample-count"
    | "samples"
    | "paged-sweep"
    | "paged";

/**
 * Parameters governing 3D oblique extrusion depth and face lighting contrast
 * (mirrors C ABI `CpExtrusion3DConfig`).
 */
export interface Extrusion3DConfig {
    readonly dimension?: RenderDimensionInput;
    readonly depthPixels?: number;
    readonly angleDeg?: number;
    readonly topLightFactor?: number;
    readonly sideShadeFactor?: number;
}

/**
 * Automatic axis tick density and domain rounding configuration
 * (mirrors C ABI `CpAxisScaleConfig`).
 */
export interface AxisScaleConfig {
    readonly scaleType?: ScaleTypeInput;
    readonly targetTickCount?: number;
    readonly snapBoundsToTicks?: boolean;
    readonly anchorZero?: boolean;
}

/**
 * Live streaming sliding X-window, paged sweep, and adaptive grid scaling parameters
 * (mirrors C ABI `CpLiveStreamConfig`).
 */
export interface LiveStreamConfig {
    readonly windowMode?: LiveWindowModeInput;
    readonly windowDuration?: number;
    readonly windowSampleCount?: number;
    readonly yHeadroomRatio?: number;
    readonly includeZeroOrigin?: boolean;
    readonly adaptiveGridDensity?: boolean;
    readonly minLabelFontPt?: number;
    /** Fraction of the window to jump forward in `PAGED_SWEEP` mode (`(0, 1]`). */
    readonly pageAdvanceRatio?: number;
}

/**
 * Visual and structural configuration for non-Cartesian circular and stage charts
 * (`PieChart`, `RadarChart`, `PolarChart`, `SmithChart`, `FunnelChart`,
 * `WindRoseChart`, and `SunburstChart`).
 */
export interface RadialChartConfig {
    readonly title?: string;
    readonly subtitle?: string;
    readonly showGrid?: boolean;
    readonly showLegend?: boolean;

    readonly themePreset?: ThemePresetInput;
    /** Shorthand alias for `themePreset`. */
    readonly theme?: ThemePresetInput;

    /** Shorthand alias for `projection3d.dimension`. */
    readonly dimension?: RenderDimensionInput;
    readonly projection3d?: Extrusion3DConfig;
}

/**
 * Visual and structural configuration shared across Cartesian Chartplus chart types
 * (mirrors C ABI `CpChartConfig`).
 */
export interface ChartConfig extends RadialChartConfig {
    readonly xAxisTitle?: string;
    /** Shorthand alias for `xAxisTitle`. */
    readonly xLabel?: string;
    readonly yAxisTitle?: string;
    /** Shorthand alias for `yAxisTitle`. */
    readonly yLabel?: string;
    readonly secondaryYAxisTitle?: string;

    readonly hasSecondaryYAxis?: boolean;
    readonly highlightZeroOrigin?: boolean;

    readonly scaleMode?: ChartScaleModeInput;
    readonly liveStreamConfig?: LiveStreamConfig;
    /** Shorthand alias for `liveStreamConfig`. */
    readonly liveStream?: LiveStreamConfig;

    readonly xAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `xAxisConfig`. */
    readonly xAxis?: AxisScaleConfig;
    readonly yAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `yAxisConfig`. */
    readonly yAxis?: AxisScaleConfig;
    readonly secondaryYAxisConfig?: AxisScaleConfig;
    /** Shorthand alias for `secondaryYAxisConfig`. */
    readonly secondaryYAxis?: AxisScaleConfig;
}

/**
 * Interactive hover crosshair and floating tooltip overlay descriptor
 * (mirrors C ABI `CpHoverOverlay`).
 */
export interface HoverOverlay {
    readonly active: boolean;
    readonly cursorPos: ScreenPoint;
    readonly readoutText?: string;
}

/**
 * Resolved legend item metadata and screen-space hit-testing bounds
 * (mirrors C ABI `CpLegendItemInfo`).
 */
export interface LegendItemInfo {
    readonly seriesIdx: number;
    readonly swatchRect: RectBounds;
    readonly hitRect: RectBounds;
    readonly color: Required<ColorRgba>;
    readonly visible: boolean;
}
