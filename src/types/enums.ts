/**
 * @file src/types/enums.ts
 * @description C FFI enum definitions mirroring the Chartplus C++23 engine (`v0.2.4`).
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

/** Native C FFI status codes returned by every Chartplus operation. */
export const CpStatus = {
    OK: 0,
    NULL_POINTER: 1,
    INVALID_ARGUMENT: 2,
    OUT_OF_RANGE: 3,
    NON_FINITE_DATA: 4,
    EMPTY_DATA: 5,
    GEOMETRY_ERROR: 6,
    RENDER_ERROR: 7,
    BUFFER_FULL: 8,
    BUFFER_EMPTY: 9,
    BUFFER_TOO_SMALL: 10,
    UNSUPPORTED_OPERATION: 11,
    OUT_OF_MEMORY: 12,
    INTERNAL_ERROR: 13,
} as const;
export type CpStatus = (typeof CpStatus)[keyof typeof CpStatus];

/** Overflow behavior for fixed-capacity circular `RingBuffer` instances. */
export const CpOverflowPolicy = {
    OVERWRITE_OLDEST: 0,
    REJECT_NEW: 1,
} as const;
export type CpOverflowPolicy = (typeof CpOverflowPolicy)[keyof typeof CpOverflowPolicy];

/** Stroke dash pattern used by lines, gridlines, and outlines. */
export const CpLineDashStyle = {
    SOLID: 0,
    DASHED: 1,
    DOTTED: 2,
} as const;
export type CpLineDashStyle = (typeof CpLineDashStyle)[keyof typeof CpLineDashStyle];

/** Interior fill mode for draw commands. */
export const CpFillMode = {
    NONE: 0,
    SOLID: 1,
} as const;
export type CpFillMode = (typeof CpFillMode)[keyof typeof CpFillMode];

/** Horizontal text anchor alignment. */
export const CpTextAlign = {
    LEFT: 0,
    CENTER: 1,
    RIGHT: 2,
} as const;
export type CpTextAlign = (typeof CpTextAlign)[keyof typeof CpTextAlign];

/** Vertical text baseline alignment. */
export const CpTextBaseline = {
    TOP: 0,
    MIDDLE: 1,
    BOTTOM: 2,
} as const;
export type CpTextBaseline = (typeof CpTextBaseline)[keyof typeof CpTextBaseline];

/** Opcode discriminator for compiled binary `FrameList` draw commands. */
export const CpDrawCommandType = {
    CLEAR: 0,
    SET_CLIP: 1,
    RESET_CLIP: 2,
    DRAW_LINE: 3,
    DRAW_RECT: 4,
    DRAW_CIRCLE: 5,
    DRAW_POLYLINE: 6,
    DRAW_POLYGON: 7,
    DRAW_ARC_SECTOR: 8,
    DRAW_TEXT: 9,
} as const;
export type CpDrawCommandType = (typeof CpDrawCommandType)[keyof typeof CpDrawCommandType];

/** Built-in visual color & typography presets. */
export const CpThemePreset = {
    MIDNIGHT_PRO: 0,
    CLINICAL_LIGHT: 1,
    NORDIC_SLATE: 2,
    TERMINAL_AMBER: 3,
} as const;
export type CpThemePreset = (typeof CpThemePreset)[keyof typeof CpThemePreset];

/** 2D flat vs. isometric 3D oblique extrusion mode. */
export const CpRenderDimension = {
    DIM_2D: 0,
    DIM_3D: 1,
} as const;
export type CpRenderDimension = (typeof CpRenderDimension)[keyof typeof CpRenderDimension];

/** Axis numeric scaling transform. */
export const CpScaleType = {
    LINEAR: 0,
    LOGARITHMIC: 1,
} as const;
export type CpScaleType = (typeof CpScaleType)[keyof typeof CpScaleType];

/** Static auto-fit vs. live sliding-window viewport behavior. */
export const CpChartScaleMode = {
    STATIC_FIT: 0,
    LIVE_SLIDING: 1,
} as const;
export type CpChartScaleMode = (typeof CpChartScaleMode)[keyof typeof CpChartScaleMode];

/** Sliding X-window strategy for live streaming charts. */
export const CpLiveWindowMode = {
    SLIDING_DURATION: 0,
    SLIDING_SAMPLE_COUNT: 1,
    PAGED_SWEEP: 2,
} as const;
export type CpLiveWindowMode = (typeof CpLiveWindowMode)[keyof typeof CpLiveWindowMode];

/** Runtime chart kernel identifier for all 31 native C++ kernels (33 chart experiences). */
export const CpChartType = {
    LINE: 0,
    SCATTER: 1,
    COLUMN: 2,
    BAR: 3,
    COMBO: 4,
    CANDLESTICK: 5,
    PIE: 6,
    HEATMAP: 7,
    HISTOGRAM: 8,
    HEIKIN_ASHI: 9,
    RENKO: 10,
    KAGI: 11,
    VOLUME_PROFILE: 12,
    BOX_WHISKER: 13,
    VIOLIN: 14,
    BUBBLE: 15,
    CONTOUR: 16,
    RADAR: 17,
    GANTT: 18,
    ERROR_BAR: 19,
    HORIZON: 20,
    WATERFALL: 21,
    POLAR: 22,
    SMITH: 23,
    FUNNEL: 24,
    COMPOSITE: 25,
    WIND_ROSE: 26,
    SUNBURST: 27,
    SANKEY: 28,
    TREEMAP: 29,
    CALENDAR_HEATMAP: 30,
} as const;
export type CpChartType = (typeof CpChartType)[keyof typeof CpChartType];

/** C++23 decimation algorithm applied when series exceed `maxRenderPoints`. */
export const CpDecimationAlgorithm = {
    NONE: 0,
    LTTB: 1,
    MIN_MAX: 2,
} as const;
export type CpDecimationAlgorithm = (typeof CpDecimationAlgorithm)[keyof typeof CpDecimationAlgorithm];

/** Polyline stroke-only vs. translucent baseline-filled area rendering. */
export const CpLineSeriesMode = {
    LINE_ONLY: 0,
    AREA_FILLED: 1,
} as const;
export type CpLineSeriesMode = (typeof CpLineSeriesMode)[keyof typeof CpLineSeriesMode];

/** Side-by-side grouped vs. cumulative stacked bars/columns. */
export const CpCategoricalStackMode = {
    GROUPED: 0,
    STACKED: 1,
} as const;
export type CpCategoricalStackMode = (typeof CpCategoricalStackMode)[keyof typeof CpCategoricalStackMode];

/** Japanese candlestick bodies vs. classic left/right OHLC tick bars. */
export const CpCandleStyle = {
    CANDLESTICK: 0,
    OHLC_BAR: 1,
} as const;
export type CpCandleStyle = (typeof CpCandleStyle)[keyof typeof CpCandleStyle];

/** Perceptual scientific color ramps for heatmaps and contours. */
export const CpHeatmapPalette = {
    VIRIDIS: 0,
    PLASMA: 1,
    THERMAL: 2,
    DIVERGING_COOL_WARM: 3,
} as const;
export type CpHeatmapPalette = (typeof CpHeatmapPalette)[keyof typeof CpHeatmapPalette];

/** Statistical bin-width rule for `HistogramChart`. */
export const CpHistogramBinRule = {
    STURGES: 0,
    SCOTT: 1,
    FREEDMAN_DIACONIS: 2,
    FIXED_COUNT: 3,
} as const;
export type CpHistogramBinRule = (typeof CpHistogramBinRule)[keyof typeof CpHistogramBinRule];

/** Y-axis normalization mode for `HistogramChart`. */
export const CpHistogramNormalization = {
    COUNT: 0,
    PROBABILITY: 1,
    DENSITY: 2,
} as const;
export type CpHistogramNormalization = (typeof CpHistogramNormalization)[keyof typeof CpHistogramNormalization];

/** Native vector/raster export target format. */
export const CpExportFormat = {
    SVG: 0,
    PDF: 1,
    PNG: 2,
} as const;
export type CpExportFormat = (typeof CpExportFormat)[keyof typeof CpExportFormat];

/** Text serialization strategy for SVG exports. */
export const CpSvgTextMode = {
    NATIVE: 0,
    EMBED_FONT: 1,
    OUTLINE_PATHS: 2,
} as const;
export type CpSvgTextMode = (typeof CpSvgTextMode)[keyof typeof CpSvgTextMode];

/** Page size presets for PDF export. */
export const CpPdfPageSize = {
    VIEWPORT: 0,
    A4: 1,
    LETTER: 2,
    CUSTOM_MM: 3,
} as const;
export type CpPdfPageSize = (typeof CpPdfPageSize)[keyof typeof CpPdfPageSize];

/** Page orientation for PDF export. */
export const CpPdfOrientation = {
    AUTO: 0,
    PORTRAIT: 1,
    LANDSCAPE: 2,
} as const;
export type CpPdfOrientation = (typeof CpPdfOrientation)[keyof typeof CpPdfOrientation];

/** Deflate compression level for PNG and PDF streams. */
export const CpDeflateLevel = {
    STORE_ONLY: 0,
    FAST: 1,
    BALANCED: 2,
} as const;
export type CpDeflateLevel = (typeof CpDeflateLevel)[keyof typeof CpDeflateLevel];

/** Fill and isoline rendering mode for `ContourChart`. */
export const CpContourRenderMode = {
    FILLED_AND_LINES: 0,
    FILLED_ONLY: 1,
    LINES_ONLY: 2,
} as const;
export type CpContourRenderMode = (typeof CpContourRenderMode)[keyof typeof CpContourRenderMode];

/** Step semantics for `WaterfallChart` bridges. */
export const CpWaterfallStepKind = {
    DELTA: 0,
    SUBTOTAL: 1,
    TOTAL: 2,
} as const;
export type CpWaterfallStepKind = (typeof CpWaterfallStepKind)[keyof typeof CpWaterfallStepKind];

/** Complex input representation for RF `SmithChart` traces. */
export const CpSmithInputMode = {
    NORMALIZED_IMPEDANCE: 0,
    NORMALIZED_ADMITTANCE: 1,
    REFLECTION_GAMMA: 2,
} as const;
export type CpSmithInputMode = (typeof CpSmithInputMode)[keyof typeof CpSmithInputMode];

/** Target Y-axis for layers added to a `CompositeChart`. */
export const CpCompositeYAxis = {
    PRIMARY: 0,
    SECONDARY: 1,
} as const;
export type CpCompositeYAxis = (typeof CpCompositeYAxis)[keyof typeof CpCompositeYAxis];

/** Link ribbon coloring strategy for `SankeyChart`. */
export const CpSankeyLinkColorMode = {
    SOURCE: 0,
    TARGET: 1,
    GRADIENT_MIDPOINT: 2,
} as const;
export type CpSankeyLinkColorMode = (typeof CpSankeyLinkColorMode)[keyof typeof CpSankeyLinkColorMode];

/** Color ramp preset for `CalendarHeatmapChart`. */
export const CpCalendarColorRamp = {
    GITHUB_GREEN: 0,
    VIRIDIS: 1,
    PLASMA: 2,
    THERMAL: 3,
    OCEAN_TEAL: 4,
} as const;
export type CpCalendarColorRamp = (typeof CpCalendarColorRamp)[keyof typeof CpCalendarColorRamp];

/** Runtime ABI feature bitmask flags reported by `ChartplusRuntime.getAbiCapabilities()`. */
export const CpAbiFeatureFlag = {
    SVG_EXPORT: 1 << 0,
    PDF_EXPORT: 1 << 1,
    PNG_EXPORT: 1 << 2,
    TELEMETRY_SPSC: 1 << 3,
    LEGEND_TOGGLE: 1 << 4,
} as const;
export type CpAbiFeatureFlag = (typeof CpAbiFeatureFlag)[keyof typeof CpAbiFeatureFlag];
