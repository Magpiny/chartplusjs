/**
 * @file src/charts/chart_statistical.ts
 * @description Statistical and scientific chart kernels: `BoxWhiskerChart`, `ViolinChart`,
 *              `BubbleChart`, `ContourChart`, `ErrorBarChart`, and `HorizonChart`.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import { type ChartplusRuntime, packRgba } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { ColorInput, Point2DInput } from "../types/common.js";
import { CpContourRenderMode } from "../types/enums.js";
import type { BubblePoint, ErrorBarPoint } from "../types/series_extended.js";

function createHandle(
    runtime: ChartplusRuntime,
    config: ChartConfig | undefined,
    createFn: (cfgPtr: number, outPtr: number) => number,
    context: string,
): number {
    return runtime.withScratch((arena) => {
        const cfgPtr = config ? runtime.writeChartConfig(arena, config) : 0;
        const outPtr = arena.alloc(4, 4);
        const status = createFn(cfgPtr, outPtr);
        runtime.checkStatus(status, context);
        return runtime.exports.HEAPU32[outPtr >> 2]!;
    });
}

/**
 * Tukey Box-and-Whisker distribution chart with optional median notches and outlier markers.
 */
export class BoxWhiskerChart extends ChartBase {
    /**
     * Creates a new `BoxWhiskerChart`.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param config - Shared chart configuration.
     * @param notched - Draw 95% median confidence notches when `true`.
     * @param showOutliers - Plot points outside `1.5 × IQR` as individual dots when `true`.
     */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        notched = false,
        showOutliers = true,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartBoxWhiskerCreate(
                        cfgPtr,
                        notched ? 1 : 0,
                        showOutliers ? 1 : 0,
                        outPtr,
                    ),
                "CpChartBoxWhiskerCreate",
            ),
        );
    }

    /** Appends a named observation group; quartiles, whiskers, and outliers are computed in C++23. */
    public addGroup(
        label: string,
        samples: readonly number[] | Float64Array,
        color?: ColorInput,
    ): this {
        this.runtime.withScratch((arena) => {
            const labelPtr = arena.writeUtf8(label);
            const buf = arena.writeFloat64Array(samples);
            const status = this.runtime.exports._CpWasmBoxWhiskerAddGroup(
                this.rawHandle,
                labelPtr,
                buf.ptr,
                buf.count,
                color !== undefined ? 1 : 0,
                packRgba(color),
            );
            this.runtime.checkStatus(status, "CpWasmBoxWhiskerAddGroup");
        });
        return this;
    }
}

/**
 * Kernel Density Estimation (KDE) Violin distribution chart with optional inner quartile box.
 */
export class ViolinChart extends ChartBase {
    /** Creates a new `ViolinChart`. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig, showInnerBox = true) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartViolinCreate(cfgPtr, showInnerBox ? 1 : 0, outPtr),
                "CpChartViolinCreate",
            ),
        );
    }

    /** Appends a named observation group whose mirrored KDE curve is computed in C++23. */
    public addGroup(
        label: string,
        samples: readonly number[] | Float64Array,
        color?: ColorInput,
    ): this {
        this.runtime.withScratch((arena) => {
            const labelPtr = arena.writeUtf8(label);
            const buf = arena.writeFloat64Array(samples);
            const status = this.runtime.exports._CpWasmViolinAddGroup(
                this.rawHandle,
                labelPtr,
                buf.ptr,
                buf.count,
                color !== undefined ? 1 : 0,
                packRgba(color),
            );
            this.runtime.checkStatus(status, "CpWasmViolinAddGroup");
        });
        return this;
    }
}

/**
 * Proportional-area 3-variable Bubble scatter chart mapping `size` to `[minRadiusPx, maxRadiusPx]`.
 */
export class BubbleChart extends ChartBase {
    /** Creates a new `BubbleChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        minRadiusPx = 4.5,
        maxRadiusPx = 30.0,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartBubbleCreate(cfgPtr, minRadiusPx, maxRadiusPx, outPtr),
                "CpChartBubbleCreate",
            ),
        );
    }

    /** Adds a weighted `(x, y, size)` series and returns its series index. */
    public addSeries(name: string, points: readonly BubblePoint[], color?: ColorInput): number {
        const stride = this.runtime.layout[LayoutIdx.SIZE_BUBBLE_POINT]!;
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const ptsPtr = arena.alloc(Math.max(points.length * stride, 8), 8);
            const outIdxPtr = arena.alloc(4, 4);
            const f64 = this.runtime.exports.HEAPF64;
            for (let i = 0; i < points.length; ++i) {
                const pt = points[i]!;
                const fIdx = (ptsPtr + i * stride) >> 3;
                f64[fIdx] = pt.x;
                f64[fIdx + 1] = pt.y;
                f64[fIdx + 2] = pt.size;
            }
            const status = this.runtime.exports._CpWasmBubbleAddSeries(
                this.rawHandle,
                namePtr,
                ptsPtr,
                points.length,
                color !== undefined ? 1 : 0,
                packRgba(color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmBubbleAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }
}

/**
 * Marching-Squares 2D scalar field Contour & filled isoline chart.
 */
export class ContourChart extends ChartBase {
    /** Creates a new `ContourChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        levelCount = 10,
        renderMode: CpContourRenderMode = CpContourRenderMode.FILLED_AND_LINES,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartContourCreate(cfgPtr, levelCount, renderMode, outPtr),
                "CpChartContourCreate",
            ),
        );
    }

    /** Supplies a row-major `rows × cols` scalar field over `[xMin, xMax] × [yMin, yMax]`. */
    public setUniformGrid(
        rows: number,
        cols: number,
        xMin: number,
        xMax: number,
        yMin: number,
        yMax: number,
        rowMajorValues: readonly number[] | Float64Array,
    ): this {
        this.runtime.withScratch((arena) => {
            const buf = arena.writeFloat64Array(rowMajorValues);
            const status = this.runtime.exports._CpChartContourSetUniformGrid(
                this.rawHandle,
                rows,
                cols,
                xMin,
                xMax,
                yMin,
                yMax,
                buf.ptr,
                buf.count,
            );
            this.runtime.checkStatus(status, "CpChartContourSetUniformGrid");
        });
        return this;
    }
}

/**
 * Experimental uncertainty Error-Bar & shaded confidence-band chart.
 */
export class ErrorBarChart extends ChartBase {
    /** Creates a new `ErrorBarChart`. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) => runtime.exports._CpChartErrorBarCreate(cfgPtr, outPtr),
                "CpChartErrorBarCreate",
            ),
        );
    }

    /** Appends a series of points with asymmetric vertical/horizontal error whiskers. */
    public addSeries(
        name: string,
        points: readonly ErrorBarPoint[],
        options?: {
            readonly connectLine?: boolean;
            readonly showConfidenceBand?: boolean;
            readonly color?: ColorInput;
        },
    ): number {
        const stride = this.runtime.layout[LayoutIdx.SIZE_ERROR_BAR_POINT]!;
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const ptsPtr = arena.alloc(Math.max(points.length * stride, 8), 8);
            const outIdxPtr = arena.alloc(4, 4);
            const f64 = this.runtime.exports.HEAPF64;
            for (let i = 0; i < points.length; ++i) {
                const pt = points[i]!;
                const fIdx = (ptsPtr + i * stride) >> 3;
                f64[fIdx] = pt.x;
                f64[fIdx + 1] = pt.y;
                f64[fIdx + 2] = pt.yErrLow;
                f64[fIdx + 3] = pt.yErrHigh;
                f64[fIdx + 4] = pt.xErrLow ?? 0;
                f64[fIdx + 5] = pt.xErrHigh ?? 0;
            }
            const status = this.runtime.exports._CpWasmErrorBarAddSeries(
                this.rawHandle,
                namePtr,
                ptsPtr,
                points.length,
                options?.connectLine === false ? 0 : 1,
                options?.showConfidenceBand ? 1 : 0,
                options?.color !== undefined ? 1 : 0,
                packRgba(options?.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmErrorBarAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }
}

/**
 * Multi-lane folded Horizon chart for compact high-density time-series telemetry comparison.
 */
export class HorizonChart extends ChartBase {
    /**
     * Creates a new `HorizonChart`.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param config - Shared chart configuration.
     * @param bandCount - Number of folded color intensity bands above/below `baseline` (default: `3`).
     * @param baseline - Reference pivot separating positive and negative bands (default: `0.0`).
     */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        bandCount = 3,
        baseline = 0.0,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartHorizonCreate(cfgPtr, bandCount, baseline, outPtr),
                "CpChartHorizonCreate",
            ),
        );
    }

    /** Appends a named time-series lane and returns its lane index. */
    public addSeries(name: string, points: Point2DInput): number {
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const pts = arena.writePoints2D(points);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartHorizonAddSeries(
                this.rawHandle,
                namePtr,
                pts.ptr,
                pts.count,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartHorizonAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }
}
