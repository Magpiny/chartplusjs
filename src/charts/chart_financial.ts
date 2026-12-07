/**
 * @file src/charts/chart_financial.ts
 * @description Extended financial chart kernels: `HeikinAshiChart`, `RenkoChart`,
 *              `KagiChart`, and `VolumeProfileChart`.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { OhlcSample } from "../types/series.js";
import type { OhlcVolumeSample } from "../types/series_extended.js";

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
 * Heikin-Ashi averaged financial candlestick chart that smooths price noise
 * to highlight sustained market trends.
 */
export class HeikinAshiChart extends ChartBase {
    /** Creates a new `HeikinAshiChart` instance. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) => runtime.exports._CpChartHeikinAshiCreate(cfgPtr, outPtr),
                "CpChartHeikinAshiCreate",
            ),
        );
    }

    /** Replaces the OHLC sessions transformed into Heikin-Ashi candles in C++23. */
    public setSamples(samples: readonly OhlcSample[]): this {
        const L = this.runtime.layout;
        const sampleSize = L[LayoutIdx.SIZE_OHLC_SAMPLE]!;
        const offLabel = L[LayoutIdx.OFF_OHLC_LABEL]!;
        this.runtime.withScratch((arena) => {
            const arrPtr = arena.zero(Math.max(samples.length * sampleSize, 8), 8);
            const labelPtrs: number[] = new Array<number>(samples.length);
            for (let i = 0; i < samples.length; ++i) {
                const label = samples[i]!.label;
                labelPtrs[i] = label !== undefined ? arena.writeUtf8(label) : 0;
            }
            const f64 = this.runtime.exports.HEAPF64;
            const u32 = this.runtime.exports.HEAPU32;
            for (let i = 0; i < samples.length; ++i) {
                const s = samples[i]!;
                const base = arrPtr + i * sampleSize;
                const fIdx = base >> 3;
                f64[fIdx] = s.open;
                f64[fIdx + 1] = s.high;
                f64[fIdx + 2] = s.low;
                f64[fIdx + 3] = s.close;
                u32[(base + offLabel) >> 2] = labelPtrs[i]!;
            }
            const status = this.runtime.exports._CpChartHeikinAshiSetSamples(
                this.rawHandle,
                arrPtr,
                samples.length,
            );
            this.runtime.checkStatus(status, "CpChartHeikinAshiSetSamples");
        });
        return this;
    }
}

/**
 * Time-independent Renko brick chart that plots a new brick only when price moves
 * by at least `brickSize`.
 */
export class RenkoChart extends ChartBase {
    /**
     * Creates a new `RenkoChart`.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param config - Shared chart titles, theme, and axis configuration.
     * @param brickSize - Fixed price threshold per brick (default: `1.0`).
     */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig, brickSize = 1.0) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) => runtime.exports._CpChartRenkoCreate(cfgPtr, brickSize, outPtr),
                "CpChartRenkoCreate",
            ),
        );
    }

    /** Feeds sequential closing prices to compute Renko bricks in C++23. */
    public setPrices(prices: readonly number[] | Float64Array): this {
        this.runtime.withScratch((arena) => {
            const buf = arena.writeFloat64Array(prices);
            const status = this.runtime.exports._CpChartRenkoSetPrices(
                this.rawHandle,
                buf.ptr,
                buf.count,
            );
            this.runtime.checkStatus(status, "CpChartRenkoSetPrices");
        });
        return this;
    }
}

/**
 * Kagi supply/demand reversal chart highlighting Yang (thick bullish) and Yin (thin bearish)
 * transitions triggered by a percentage or fixed-amount reversal threshold.
 */
export class KagiChart extends ChartBase {
    /**
     * Creates a new `KagiChart`.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param config - Shared chart configuration.
     * @param usePercentage - Interpret `reversalValue` as percent when `true`, or absolute points when `false`.
     * @param reversalValue - Minimum reversal move required to turn the Kagi line (default: `4.0`).
     */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        usePercentage = true,
        reversalValue = 4.0,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartKagiCreate(
                        cfgPtr,
                        usePercentage ? 1 : 0,
                        reversalValue,
                        outPtr,
                    ),
                "CpChartKagiCreate",
            ),
        );
    }

    /** Feeds sequential closing prices to construct Kagi inflection lines. */
    public setPrices(prices: readonly number[] | Float64Array): this {
        this.runtime.withScratch((arena) => {
            const buf = arena.writeFloat64Array(prices);
            const status = this.runtime.exports._CpChartKagiSetPrices(
                this.rawHandle,
                buf.ptr,
                buf.count,
            );
            this.runtime.checkStatus(status, "CpChartKagiSetPrices");
        });
        return this;
    }
}

/**
 * Horizontal Volume-by-Price profile chart highlighting Point of Control (POC)
 * and Value Area High/Low (VAH/VAL) brackets across trading sessions.
 */
export class VolumeProfileChart extends ChartBase {
    /**
     * Creates a new `VolumeProfileChart`.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param config - Shared chart configuration.
     * @param rowCount - Number of horizontal price buckets (default: `24`).
     * @param valueAreaRatio - Target cumulative volume fraction for the Value Area (default: `0.7`).
     */
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        rowCount = 24,
        valueAreaRatio = 0.7,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartVolumeProfileCreate(
                        cfgPtr,
                        rowCount,
                        valueAreaRatio,
                        outPtr,
                    ),
                "CpChartVolumeProfileCreate",
            ),
        );
    }

    /** Uploads OHLC + volume bars used to aggregate the horizontal volume profile. */
    public setBars(bars: readonly OhlcVolumeSample[]): this {
        const stride = this.runtime.layout[LayoutIdx.SIZE_OHLC_VOLUME_SAMPLE]!;
        this.runtime.withScratch((arena) => {
            const ptr = arena.alloc(Math.max(bars.length * stride, 8), 8);
            const f64 = this.runtime.exports.HEAPF64;
            for (let i = 0; i < bars.length; ++i) {
                const b = bars[i]!;
                const fIdx = (ptr + i * stride) >> 3;
                f64[fIdx] = b.open;
                f64[fIdx + 1] = b.high;
                f64[fIdx + 2] = b.low;
                f64[fIdx + 3] = b.close;
                f64[fIdx + 4] = b.volume;
            }
            const status = this.runtime.exports._CpChartVolumeProfileSetBars(
                this.rawHandle,
                ptr,
                bars.length,
            );
            this.runtime.checkStatus(status, "CpChartVolumeProfileSetBars");
        });
        return this;
    }
}
