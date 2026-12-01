// src/types/common.ts
// SPDX-License-Identifier: Apache-2.0

export interface ColorRgba {
    r: number;
    g: number;
    b: number;
    a?: number;
}

export type ColorInput = ColorRgba | string;

export interface DataPoint2D {
    x: number;
    y: number;
}

/**
 * Accepts either an array of `{ x, y }` objects or a contiguous interleaved
 * `Float64Array` `[x0, y0, x1, y1, ...]` for zero-marshal bulk transfer.
 */
export type Point2DInput = readonly DataPoint2D[] | Float64Array;

export interface ScreenPoint {
    x: number;
    y: number;
}

export interface ScreenSegment {
    start: ScreenPoint;
    end: ScreenPoint;
}

export interface RectBounds {
    left: number;
    top: number;
    width: number;
    height: number;
}

export interface Margins {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
}

export interface Viewport {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    totalWidth?: number;
    totalHeight?: number;
    margins?: Margins;
}

export interface ResolvedViewport {
    width: number;
    height: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
}

export interface SeriesSummaryStats {
    count: number;
    minY: number;
    maxY: number;
    meanY: number;
    varianceY: number;
    stdDevY: number;
}

export interface AbiVersion {
    major: number;
    minor: number;
    patch: number;
    structAbi: number;
}

export type { LineHitResult } from "./series.js";
