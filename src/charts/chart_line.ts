/**
 * @file src/charts/chart_line.ts
 * @description Multi-series 2D/3D Line & Area chart (`LineChart`) and lock-free SPSC
 *              real-time streaming chart (`LiveTelemetryChart`).
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import { SpscTelemetryQueue } from "../core/telemetry-queue.js";
import {
    CpChartScaleMode,
    CpDecimationAlgorithm,
    CpLineSeriesMode,
} from "../types/enums.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { Point2DInput, ScreenPoint, Viewport } from "../types/common.js";
import type { LineHitResult, LineSeriesSpec } from "../types/series.js";
import { allocHandle, writeLineSeriesSpec } from "./marshaling.js";

/** Multi-series 2D & 3D Line and Area chart with LTTB/Min-Max decimation and live streaming. */
export class LineChart extends ChartBase {
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                return runtime.exports._CpChartLineCreate(cfgPtr, outPtr);
            },
            "CpChartLineCreate",
        );
        super(runtime, handle);
    }

    public addSeries(spec: LineSeriesSpec, points?: Point2DInput): number {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const specPtr = writeLineSeriesSpec(arena, this.runtime, spec);
            const pts = arena.writePoints2D(points);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartLineAddSeries(
                h,
                specPtr,
                pts.ptr,
                pts.count,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartLineAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    public updateSeriesData(seriesIndex: number, points: Point2DInput): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const pts = arena.writePoints2D(points);
            const status = this.runtime.exports._CpChartLineUpdateSeriesData(
                h,
                seriesIndex,
                pts.ptr,
                pts.count,
            );
            this.runtime.checkStatus(status, "CpChartLineUpdateSeriesData");
        });
        return this;
    }

    public pushLiveSample(seriesIndex: number, x: number, y: number): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const ptPtr = arena.writePoint2D({ x, y });
            const status = this.runtime.exports._CpChartLinePushLiveSample(
                h,
                seriesIndex,
                ptPtr,
            );
            this.runtime.checkStatus(status, "CpChartLinePushLiveSample");
        });
        return this;
    }

    public pushLiveSamples(seriesIndex: number, points: Point2DInput): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const pts = arena.writePoints2D(points);
            if (pts.count === 0) {
                return;
            }
            const status = this.runtime.exports._CpChartLinePushLiveSamples(
                h,
                seriesIndex,
                pts.ptr,
                pts.count,
            );
            this.runtime.checkStatus(status, "CpChartLinePushLiveSamples");
        });
        return this;
    }

    /** Drains up to `maxBatch` queued samples from an `SpscTelemetryQueue` into `seriesIndex`. */
    public drainTelemetryQueue(
        seriesIndex: number,
        queue: SpscTelemetryQueue,
        maxBatch = 4096,
        scratch?: Float64Array,
    ): number {
        const buf =
            scratch && scratch.length >= maxBatch * 2 ? scratch : new Float64Array(maxBatch * 2);
        const drained = queue.drainInto(buf, maxBatch);
        if (drained > 0) {
            this.pushLiveSamples(seriesIndex, buf.subarray(0, drained * 2));
        }
        return drained;
    }

    public resetLiveSessionYBounds(): this {
        const status = this.runtime.exports._CpChartLineResetLiveSessionYBounds(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartLineResetLiveSessionYBounds");
        return this;
    }

    public setSeriesVisible(seriesIndex: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartLineSetSeriesVisible(
            this.rawHandle,
            seriesIndex,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartLineSetSeriesVisible");
        return this;
    }

    public clearSeries(): this {
        const status = this.runtime.exports._CpChartLineClearSeries(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartLineClearSeries");
        return this;
    }

    /** Queries the nearest visible sample within `maxRadiusPx` of `cursorPos`. */
    public hitTest(
        viewport: Viewport,
        cursorPos: ScreenPoint,
        maxRadiusPx = 18.0,
    ): LineHitResult | null {
        const h = this.rawHandle;
        const resolvedVp = this.runtime.resolveViewport(viewport);
        const hitSize = this.runtime.layout[LayoutIdx.SIZE_LINE_HIT]!;
        return this.runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(resolvedVp);
            const cursorPtr = arena.writePoint2D(cursorPos);
            const foundPtr = arena.zero(4, 4);
            const hitPtr = arena.zero(hitSize, 8);
            const status = this.runtime.exports._CpChartLineFindNearestPoint(
                h,
                vpPtr,
                cursorPtr,
                maxRadiusPx,
                foundPtr,
                hitPtr,
            );
            this.runtime.checkStatus(status, "CpChartLineFindNearestPoint");
            if (this.runtime.exports.HEAPU8[foundPtr] === 0) {
                return null;
            }
            const u32 = this.runtime.exports.HEAPU32;
            const f64 = this.runtime.exports.HEAPF64;
            const base64 = (hitPtr + 8) >> 3;
            return {
                seriesIdx: u32[hitPtr >> 2]!,
                sampleIdx: u32[(hitPtr + 4) >> 2]!,
                dataPoint: { x: f64[base64]!, y: f64[base64 + 1]! },
                screenPoint: { x: f64[base64 + 2]!, y: f64[base64 + 3]! },
                distanceSq: f64[base64 + 4]!,
            };
        });
    }

    /** Alias for `hitTest()` matching the C ABI `CpChartLineFindNearestPoint` naming. */
    public findNearestPoint(
        viewport: Viewport,
        cursorPos: ScreenPoint,
        maxRadiusPx = 18.0,
    ): LineHitResult | null {
        return this.hitTest(viewport, cursorPos, maxRadiusPx);
    }
}

/**
 * Convenience `LineChart` paired with a lock-free C++23 `SpscTelemetryQueue`
 * for real-time 1 kHz–10 kHz+ streaming dashboards.
 */
export class LiveTelemetryChart extends LineChart {
    private readonly queue: SpscTelemetryQueue;
    private readonly seriesIdx: number;
    private drainScratch: Float64Array;

    public constructor(
        runtime: ChartplusRuntime,
        config: ChartConfig = {},
        seriesSpec: LineSeriesSpec = {},
        queueCapacity = 16384,
    ) {
        super(runtime, {
            ...config,
            scaleMode: config.scaleMode ?? CpChartScaleMode.LIVE_SLIDING,
        });
        this.queue = new SpscTelemetryQueue(runtime, queueCapacity);
        this.drainScratch = new Float64Array(4096 * 2);
        this.seriesIdx = this.addSeries(
            {
                name: seriesSpec.name ?? "Live Stream",
                mode: seriesSpec.mode ?? CpLineSeriesMode.LINE_ONLY,
                decimation: seriesSpec.decimation ?? CpDecimationAlgorithm.LTTB,
                maxRenderPoints: seriesSpec.maxRenderPoints ?? 2000,
                maxRetainedSamples: seriesSpec.maxRetainedSamples ?? 65536,
                ...seriesSpec,
            },
            new Float64Array(0),
        );
    }

    public get telemetryQueue(): SpscTelemetryQueue {
        return this.queue;
    }

    public get streamSeriesIndex(): number {
        return this.seriesIdx;
    }

    public pushSample(x: number, y: number): boolean {
        return this.queue.tryPush(x, y);
    }

    public pushBatch(points: Point2DInput): number {
        return this.queue.pushBatch(points);
    }

    public flushQueue(maxBatch = 4096): number {
        if (this.drainScratch.length < maxBatch * 2) {
            this.drainScratch = new Float64Array(maxBatch * 2);
        }
        return this.drainTelemetryQueue(this.seriesIdx, this.queue, maxBatch, this.drainScratch);
    }

    public override destroy(): void {
        this.queue.destroy();
        super.destroy();
    }
}
