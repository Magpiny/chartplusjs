/**
 * @file src/charts/chart_histogram.ts
 * @description Statistical distribution histogram (`HistogramChart`) supporting Sturges, Scott,
 *              Freedman-Diaconis, and fixed-count binning with count/probability/density scaling.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { HistogramBin, HistogramOptions } from "../types/series.js";
import { allocHandle, writeHistogramOptions } from "./marshaling.js";

/** 2D & 3D Statistical Distribution Histogram with Sturges, Scott, Freedman-Diaconis, and Fixed-Count rules. */
export class HistogramChart extends ChartBase {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        options?: HistogramOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writeHistogramOptions(arena, runtime, options);
                return runtime.exports._CpChartHistogramCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartHistogramCreate",
        );
        super(runtime, handle);
    }

    public setOptions(options: HistogramOptions): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const optsPtr = writeHistogramOptions(arena, this.runtime, options);
            const status = this.runtime.exports._CpChartHistogramSetOptions(h, optsPtr);
            this.runtime.checkStatus(status, "CpChartHistogramSetOptions");
        });
        return this;
    }

    public setSamples(samples: readonly number[] | Float64Array): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const vals = arena.writeFloat64Array(samples);
            const status = this.runtime.exports._CpChartHistogramSetSamples(
                h,
                vals.ptr,
                vals.count,
            );
            this.runtime.checkStatus(status, "CpChartHistogramSetSamples");
        });
        return this;
    }

    public appendSample(sample: number): this {
        const status = this.runtime.exports._CpChartHistogramAppendSample(
            this.rawHandle,
            sample,
        );
        this.runtime.checkStatus(status, "CpChartHistogramAppendSample");
        return this;
    }

    public appendSamples(samples: readonly number[] | Float64Array): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const vals = arena.writeFloat64Array(samples);
            const status = this.runtime.exports._CpChartHistogramAppendSamples(
                h,
                vals.ptr,
                vals.count,
            );
            this.runtime.checkStatus(status, "CpChartHistogramAppendSamples");
        });
        return this;
    }

    /** Retrieves all computed histogram bin intervals, raw counts, and normalized heights. */
    public getBins(): HistogramBin[] {
        const h = this.rawHandle;
        const L = this.runtime.layout;
        const binSize = L[LayoutIdx.SIZE_HIST_BIN]!;

        return this.runtime.withScratch((arena) => {
            const countPtr = arena.alloc(4, 4);
            const qStatus = this.runtime.exports._CpChartHistogramGetBins(h, 0, 0, countPtr);
            this.runtime.checkStatus(qStatus, "CpChartHistogramGetBins(query)");
            const count = this.runtime.exports.HEAPU32[countPtr >> 2]!;
            if (count === 0) {
                return [];
            }

            const binsPtr = arena.alloc(count * binSize, 8);
            const rStatus = this.runtime.exports._CpChartHistogramGetBins(
                h,
                binsPtr,
                count,
                countPtr,
            );
            this.runtime.checkStatus(rStatus, "CpChartHistogramGetBins(read)");

            const u32 = this.runtime.exports.HEAPU32;
            const f64 = this.runtime.exports.HEAPF64;
            const result: HistogramBin[] = [];

            for (let i = 0; i < count; ++i) {
                const bPtr = binsPtr + i * binSize;
                result.push({
                    lower: f64[bPtr >> 3]!,
                    upper: f64[(bPtr + L[LayoutIdx.OFF_BIN_UPPER]!) >> 3]!,
                    count: u32[(bPtr + L[LayoutIdx.OFF_BIN_COUNT]!) >> 2]!,
                    normalizedValue: f64[(bPtr + L[LayoutIdx.OFF_BIN_NORM_VAL]!) >> 3]!,
                });
            }
            return result;
        });
    }
}
