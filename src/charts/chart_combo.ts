/**
 * @file src/charts/chart_combo.ts
 * @description Dual-axis categorical column + continuous line/area overlay chart (`ComboChart`).
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import { CpCategoricalStackMode } from "../types/enums.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { CategoricalSeriesSpec, ComboLineSeriesSpec } from "../types/series.js";
import {
    allocHandle,
    writeCategoricalSeriesSpec,
    writeComboLineSeriesSpec,
} from "./marshaling.js";

/** 2D & 3D Mixed Vertical Column + Dual-Axis Line/Area Combo chart. */
export class ComboChart extends ChartBase {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        columnStackMode: CpCategoricalStackMode = CpCategoricalStackMode.GROUPED,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                return runtime.exports._CpChartComboCreate(cfgPtr, columnStackMode, outPtr);
            },
            "CpChartComboCreate",
        );
        super(runtime, handle);
    }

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

    public addColumnSeries(spec: CategoricalSeriesSpec): number {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const specPtr = writeCategoricalSeriesSpec(arena, this.runtime, spec);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartComboAddColumnSeries(
                h,
                specPtr,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartComboAddColumnSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    public addLineSeries(spec: ComboLineSeriesSpec): number {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const specPtr = writeComboLineSeriesSpec(arena, this.runtime, spec);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartComboAddLineSeries(
                h,
                specPtr,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartComboAddLineSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }
}
