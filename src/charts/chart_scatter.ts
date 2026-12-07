/**
 * @file src/charts/chart_scatter.ts
 * @description Multi-cluster 2D/3D scatter plot (`ScatterChart`) with optional 3D floor drop-stems.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { Point2DInput } from "../types/common.js";
import type { ScatterSeriesSpec } from "../types/series.js";
import { allocHandle, writeScatterSeriesSpec } from "./marshaling.js";

/** Multi-series 2D & 3D Scatter Point Cloud chart. */
export class ScatterChart extends ChartBase {
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                return runtime.exports._CpChartScatterCreate(cfgPtr, outPtr);
            },
            "CpChartScatterCreate",
        );
        super(runtime, handle);
    }

    public addSeries(spec: ScatterSeriesSpec, points?: Point2DInput): number {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const specPtr = writeScatterSeriesSpec(arena, this.runtime, spec);
            const pts = arena.writePoints2D(points);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartScatterAddSeries(
                h,
                specPtr,
                pts.ptr,
                pts.count,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartScatterAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    public updateSeriesData(seriesIndex: number, points: Point2DInput): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const pts = arena.writePoints2D(points);
            const status = this.runtime.exports._CpChartScatterUpdateSeriesData(
                h,
                seriesIndex,
                pts.ptr,
                pts.count,
            );
            this.runtime.checkStatus(status, "CpChartScatterUpdateSeriesData");
        });
        return this;
    }

    public setSeriesVisible(seriesIndex: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartScatterSetSeriesVisible(
            this.rawHandle,
            seriesIndex,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartScatterSetSeriesVisible");
        return this;
    }

    public clearSeries(): this {
        const status = this.runtime.exports._CpChartScatterClearSeries(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartScatterClearSeries");
        return this;
    }
}
