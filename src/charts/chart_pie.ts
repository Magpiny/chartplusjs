/**
 * @file src/charts/chart_pie.ts
 * @description Solid radial Pie and annular Doughnut chart (`PieChart`) with exploded wedges
 *              and 3D cylinder extrusion.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { RadialChartConfig } from "../types/chart_config.js";
import type { PieChartOptions, PieSliceSpec } from "../types/series.js";
import { allocHandle, writePieChartOptions, writePieSliceAt } from "./marshaling.js";

/** 2D & 3D Radial Pie and Annular Doughnut chart with slice explosion and 3D cylinder extrusion. */
export class PieChart extends ChartBase {
    public constructor(
        runtime: ChartplusRuntime,
        config?: RadialChartConfig,
        options?: PieChartOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writePieChartOptions(arena, runtime, options);
                return runtime.exports._CpChartPieCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartPieCreate",
        );
        super(runtime, handle);
    }

    public setOptions(options: PieChartOptions): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const optsPtr = writePieChartOptions(arena, this.runtime, options);
            const status = this.runtime.exports._CpChartPieSetOptions(h, optsPtr);
            this.runtime.checkStatus(status, "CpChartPieSetOptions");
        });
        return this;
    }

    public addSlice(slice: PieSliceSpec): number {
        const h = this.rawHandle;
        const sliceSize = this.runtime.layout[LayoutIdx.SIZE_PIE_SLICE_SPEC]!;
        return this.runtime.withScratch((arena) => {
            const slicePtr = arena.zero(sliceSize, 8);
            writePieSliceAt(arena, this.runtime, slicePtr, slice);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartPieAddSlice(h, slicePtr, outIdxPtr);
            this.runtime.checkStatus(status, "CpChartPieAddSlice");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    public setSlices(slices: readonly PieSliceSpec[]): this {
        const h = this.rawHandle;
        const sliceSize = this.runtime.layout[LayoutIdx.SIZE_PIE_SLICE_SPEC]!;
        this.runtime.withScratch((arena) => {
            if (slices.length === 0) {
                const status = this.runtime.exports._CpChartPieSetSlices(h, 0, 0);
                this.runtime.checkStatus(status, "CpChartPieSetSlices");
                return;
            }
            const arrPtr = arena.zero(slices.length * sliceSize, 8);
            for (let i = 0; i < slices.length; ++i) {
                writePieSliceAt(arena, this.runtime, arrPtr + i * sliceSize, slices[i]!);
            }
            const status = this.runtime.exports._CpChartPieSetSlices(h, arrPtr, slices.length);
            this.runtime.checkStatus(status, "CpChartPieSetSlices");
        });
        return this;
    }

    public setSliceVisible(sliceIndex: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartPieSetSliceVisible(
            this.rawHandle,
            sliceIndex,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartPieSetSliceVisible");
        return this;
    }
}
