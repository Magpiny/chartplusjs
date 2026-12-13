/**
 * @file src/types/series_extended.ts
 * @description Data point and series specifications for the 19 extended financial,
 *              statistical, scientific, and specialized chart families in v1.9.2.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { ColorInput } from "./common.js";
import type { CpWaterfallStepKind } from "./enums.js";

/** OHLC price bar augmented with session trading volume for `VolumeProfileChart`. */
export interface OhlcVolumeSample {
    readonly open: number;
    readonly high: number;
    readonly low: number;
    readonly close: number;
    readonly volume: number;
}

/** 3D weighted coordinate `(x, y, size)` for `BubbleChart`. */
export interface BubblePoint {
    readonly x: number;
    readonly y: number;
    readonly size: number;
}

/** Data point with asymmetric vertical and optional horizontal uncertainty whiskers. */
export interface ErrorBarPoint {
    readonly x: number;
    readonly y: number;
    readonly yErrLow: number;
    readonly yErrHigh: number;
    readonly xErrLow?: number;
    readonly xErrHigh?: number;
}

/** Polar coordinate `(angle, radius)` for `PolarChart`. */
export interface PolarPoint {
    readonly angle: number;
    readonly radius: number;
}

/** Complex RF coordinate `(realPart, imagPart)` for `SmithChart`. */
export interface SmithPoint {
    readonly realPart: number;
    readonly imagPart: number;
}

/** Axis definition (spoke label + optional `[minValue, maxValue]` range) for `RadarChart`. */
export interface RadarAxisSpec {
    readonly label: string;
    readonly minValue?: number;
    readonly maxValue?: number;
}

/** Task or milestone interval bar descriptor for `GanttChart`. */
export interface GanttTaskSpec {
    readonly label: string;
    readonly group?: string;
    readonly start: number;
    readonly end: number;
    readonly progress?: number;
    readonly isMilestone?: boolean;
    readonly color?: ColorInput;
}

/** Bridge delta, subtotal, or total step descriptor for `WaterfallChart`. */
export interface WaterfallStepSpec {
    readonly label: string;
    readonly value: number;
    readonly kind?: CpWaterfallStepKind;
    readonly color?: ColorInput;
}

/** Conversion pipeline stage descriptor for `FunnelChart`. */
export interface FunnelStageSpec {
    readonly label: string;
    readonly value: number;
    readonly color?: ColorInput;
}

/** Hierarchical tree node descriptor for `SunburstChart`. */
export interface SunburstNodeSpec {
    readonly id: string;
    readonly parentId?: string;
    readonly label?: string;
    readonly value?: number;
    readonly color?: ColorInput;
}
