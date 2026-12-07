/**
 * @file src/charts/chart_column.ts
 * @description Grouped and stacked vertical column (`ColumnChart`) and horizontal bar (`BarChart`) kernels.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { BarColumnOptions, CategoricalSeriesSpec } from "../types/series.js";
import {
    allocHandle,
    writeBarColumnOptions,
    writeCategoricalSeriesSpec,
} from "./marshaling.js";

/** Shared base class for 2D & 3D Vertical Column and Horizontal Bar charts. */
export abstract class CategoricalBarColumnChart extends ChartBase {
    public setCategories(categories: readonly string[]): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const listPtr = arena.writeStringArray(categories);
            const status = this.runtime.exports._CpChartCategoricalSetCategories(
                h,
                listPtr,
                categories.length,
            );
            this.runtime.checkStatus(status, "CpChartCategoricalSetCategories");
        });
        return this;
    }

    public setOptions(options: BarColumnOptions): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const optsPtr = writeBarColumnOptions(arena, this.runtime, options);
            const status = this.runtime.exports._CpChartBarColumnSetOptions(h, optsPtr);
            this.runtime.checkStatus(status, "CpChartBarColumnSetOptions");
        });
        return this;
    }

    public addSeries(spec: CategoricalSeriesSpec): number {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const specPtr = writeCategoricalSeriesSpec(arena, this.runtime, spec);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartBarColumnAddSeries(
                h,
                specPtr,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartBarColumnAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    public updateSeriesValues(
        seriesIndex: number,
        values: readonly number[] | Float64Array,
    ): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const vals = arena.writeFloat64Array(values);
            const status = this.runtime.exports._CpChartBarColumnUpdateSeriesValues(
                h,
                seriesIndex,
                vals.ptr,
                vals.count,
            );
            this.runtime.checkStatus(status, "CpChartBarColumnUpdateSeriesValues");
        });
        return this;
    }

    public setSeriesVisible(seriesIndex: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartBarColumnSetSeriesVisible(
            this.rawHandle,
            seriesIndex,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartBarColumnSetSeriesVisible");
        return this;
    }
}

/** 2D & 3D Grouped/Stacked Vertical Column chart. */
export class ColumnChart extends CategoricalBarColumnChart {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        options?: BarColumnOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writeBarColumnOptions(arena, runtime, options);
                return runtime.exports._CpChartColumnCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartColumnCreate",
        );
        super(runtime, handle);
    }
}

/** 2D & 3D Grouped/Stacked Horizontal Bar chart. */
export class BarChart extends CategoricalBarColumnChart {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        options?: BarColumnOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writeBarColumnOptions(arena, runtime, options);
                return runtime.exports._CpChartBarCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartBarCreate",
        );
        super(runtime, handle);
    }
}
