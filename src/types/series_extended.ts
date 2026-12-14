/**
 * @file src/types/series_extended.ts
 * @description Data point and series specifications for the 22 extended financial,
 *              statistical, scientific, and specialized chart families in v0.2.4.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { ColorInput } from "./common.js";
import type {
    CpCalendarColorRamp,
    CpSankeyLinkColorMode,
    CpWaterfallStepKind,
} from "./enums.js";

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

/** Layout and visual styling options for `SankeyChart`. */
export interface SankeyOptions {
    readonly nodeWidthPx?: number;
    readonly nodePaddingPx?: number;
    readonly linkOpacity?: number;
    readonly curvature?: number;
    readonly layoutIterations?: number;
    readonly colorMode?: CpSankeyLinkColorMode;
    readonly showLabels?: boolean;
    readonly showValues?: boolean;
}

/** Node descriptor for `SankeyChart`. */
export interface SankeyNodeSpec {
    readonly id: string;
    readonly label?: string;
    readonly layer?: number;
    readonly color?: ColorInput;
    readonly visible?: boolean;
}

/** Directed weighted flow link descriptor for `SankeyChart`. */
export interface SankeyLinkSpec {
    readonly sourceId: string;
    readonly targetId: string;
    readonly value: number;
    readonly label?: string;
    readonly color?: ColorInput;
    readonly visible?: boolean;
}

/** Layout and styling options for `TreemapChart`. */
export interface TreemapOptions {
    readonly outerPaddingPx?: number;
    readonly innerPaddingPx?: number;
    readonly headerHeightPx?: number;
    readonly borderWidthPx?: number;
    readonly showGroupHeaders?: boolean;
    readonly showLabels?: boolean;
    readonly showValues?: boolean;
}

/** Hierarchical tree node descriptor for `TreemapChart`. */
export interface TreemapNodeSpec {
    readonly id: string;
    readonly parentId?: string;
    readonly label?: string;
    readonly value?: number;
    readonly color?: ColorInput;
    readonly visible?: boolean;
}

/** Layout and color ramp options for `CalendarHeatmapChart`. */
export interface CalendarHeatmapOptions {
    readonly colorRamp?: CpCalendarColorRamp;
    readonly cellGapPx?: number;
    readonly weekStartsMonday?: boolean;
    readonly showMonthLabels?: boolean;
    readonly showWeekdayLabels?: boolean;
    readonly showEmptyDays?: boolean;
    readonly minValueOverride?: number;
    readonly maxValueOverride?: number;
}

/** Single calendar date observation for `CalendarHeatmapChart`. */
export interface CalendarDaySample {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly value: number;
}
