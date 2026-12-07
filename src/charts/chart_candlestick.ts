/**
 * @file src/charts/chart_candlestick.ts
 * @description Financial Japanese Candlestick and OHLC tick-bar chart (`CandlestickChart`)
 *              with strict OHLC price-invariant validation and live intra-candle updates.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { CandlestickOptions, OhlcSample } from "../types/series.js";
import {
    allocHandle,
    writeCandlestickOptions,
    writeOhlcSampleAt,
} from "./marshaling.js";

/** 2D & 3D Financial Candlestick and OHLC Tick Bar chart with live intra-period updates. */
export class CandlestickChart extends ChartBase {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        options?: CandlestickOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writeCandlestickOptions(arena, runtime, options);
                return runtime.exports._CpChartCandlestickCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartCandlestickCreate",
        );
        super(runtime, handle);
    }

    public setOptions(options: CandlestickOptions): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const optsPtr = writeCandlestickOptions(arena, this.runtime, options);
            const status = this.runtime.exports._CpChartCandlestickSetOptions(h, optsPtr);
            this.runtime.checkStatus(status, "CpChartCandlestickSetOptions");
        });
        return this;
    }

    public setSamples(samples: readonly OhlcSample[]): this {
        const h = this.rawHandle;
        const sampleSize = this.runtime.layout[LayoutIdx.SIZE_OHLC_SAMPLE]!;
        this.runtime.withScratch((arena) => {
            if (samples.length === 0) {
                const status = this.runtime.exports._CpChartCandlestickSetSamples(h, 0, 0);
                this.runtime.checkStatus(status, "CpChartCandlestickSetSamples");
                return;
            }
            const arrPtr = arena.zero(samples.length * sampleSize, 8);
            for (let i = 0; i < samples.length; ++i) {
                writeOhlcSampleAt(arena, this.runtime, arrPtr + i * sampleSize, samples[i]!);
            }
            const status = this.runtime.exports._CpChartCandlestickSetSamples(
                h,
                arrPtr,
                samples.length,
            );
            this.runtime.checkStatus(status, "CpChartCandlestickSetSamples");
        });
        return this;
    }

    public appendSample(sample: OhlcSample): this {
        const h = this.rawHandle;
        const sampleSize = this.runtime.layout[LayoutIdx.SIZE_OHLC_SAMPLE]!;
        this.runtime.withScratch((arena) => {
            const samplePtr = arena.zero(sampleSize, 8);
            writeOhlcSampleAt(arena, this.runtime, samplePtr, sample);
            const status = this.runtime.exports._CpChartCandlestickAppendSample(h, samplePtr);
            this.runtime.checkStatus(status, "CpChartCandlestickAppendSample");
        });
        return this;
    }

    public updateLastSample(sample: OhlcSample): this {
        const h = this.rawHandle;
        const sampleSize = this.runtime.layout[LayoutIdx.SIZE_OHLC_SAMPLE]!;
        this.runtime.withScratch((arena) => {
            const samplePtr = arena.zero(sampleSize, 8);
            writeOhlcSampleAt(arena, this.runtime, samplePtr, sample);
            const status = this.runtime.exports._CpChartCandlestickUpdateLastSample(
                h,
                samplePtr,
            );
            this.runtime.checkStatus(status, "CpChartCandlestickUpdateLastSample");
        });
        return this;
    }
}
