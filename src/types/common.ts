/**
 * @file src/types/common.ts
 * @description Shared geometric, color, viewport, data-bound, and statistics interfaces.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

/** 8-bit RGBA color descriptor (`0–255` per channel). */
export interface ColorRgba {
    readonly r: number;
    readonly g: number;
    readonly b: number;
    readonly a?: number;
}

/** Accepts either an explicit `ColorRgba` object or a CSS hex string (`#38bdf8`). */
export type ColorInput = ColorRgba | string;

/** 2D numeric coordinate in chart data space. */
export interface DataPoint2D {
    readonly x: number;
    readonly y: number;
}

/**
 * Accepts either an array of `{ x, y }` objects or a contiguous interleaved
 * `Float64Array` `[x0, y0, x1, y1, ...]` for zero-marshal bulk transfer.
 */
export type Point2DInput = readonly DataPoint2D[] | Float64Array;

/** 2D coordinate in CSS pixel screen space. */
export interface ScreenPoint {
    readonly x: number;
    readonly y: number;
}

/** Line segment defined by two screen-space endpoints. */
export interface ScreenSegment {
    readonly start: ScreenPoint;
    readonly end: ScreenPoint;
}

/** Axis-aligned rectangle in CSS pixel screen space. */
export interface RectBounds {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
}

/** Axis-aligned data-space bounding box returned by `ChartBase.getPrimaryDataBounds()`. */
export interface DataBounds {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
}

/** Plot-area outer margins in CSS pixels. */
export interface Margins {
    readonly left?: number;
    readonly right?: number;
    readonly top?: number;
    readonly bottom?: number;
}

/** Logical rendering viewport passed to `buildFrame()` and export helpers. */
export interface Viewport {
    readonly x?: number;
    readonly y?: number;
    readonly width?: number;
    readonly height?: number;
    readonly totalWidth?: number;
    readonly totalHeight?: number;
    readonly margins?: Margins;
}

/** Fully validated, finite viewport with explicit numeric margins ready for C ABI marshaling. */
export interface ResolvedViewport {
    readonly width: number;
    readonly height: number;
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
}

/** Alias for `ResolvedViewport` matching upstream `chartplus/bindings/js` naming. */
export type SafeViewport = ResolvedViewport;

/** Single-pass Welford summary statistics computed in C++23 (`computeSeriesStats`). */
export interface SeriesSummaryStats {
    readonly count: number;
    readonly minY: number;
    readonly maxY: number;
    readonly meanY: number;
    readonly varianceY: number;
    readonly stdDevY: number;
}

/** Semantic version and struct ABI level reported by the compiled WASM binary. */
export interface AbiVersion {
    readonly major: number;
    readonly minor: number;
    readonly patch: number;
    readonly structAbi: number;
}

/** Runtime ABI capabilities, safety limits, and feature bitmask reported by `getAbiCapabilities()`. */
export interface AbiCapabilities {
    readonly structSize: number;
    readonly chartTypeCount: number;
    readonly pointerWidthBytes: number;
    readonly featureFlags: number;
    readonly maxStringBytes: number;
    readonly maxElementCount: number;
}

export type { LineHitResult } from "./series.js";
