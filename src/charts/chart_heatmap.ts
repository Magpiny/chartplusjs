/**
 * @file src/charts/chart_heatmap.ts
 * @description Scientific 2D matrix & 3D prism surface heatmap (`HeatmapChart`) with
 *              Viridis, Plasma, Thermal, and Diverging Cool-Warm color palettes.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0
import type { CpHeatmapPalette } from "../types/enums.js";
import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import type { ColorRgba } from "../types/common.js";
import type { HeatmapOptions } from "../types/series.js";
import { allocHandle, writeHeatmapOptions } from "./marshaling.js";

/** 2D Matrix Heatmap and 3D Extruded Prism Surface chart with scientific color ramps. */
export class HeatmapChart extends ChartBase {
    public constructor(
        runtime: ChartplusRuntime,
        config?: ChartConfig,
        options?: HeatmapOptions,
    ) {
        const handle = allocHandle(
            runtime,
            (arena, outPtr) => {
                const cfgPtr = runtime.writeChartConfig(arena, config);
                const optsPtr = writeHeatmapOptions(arena, runtime, options);
                return runtime.exports._CpChartHeatmapCreate(cfgPtr, optsPtr, outPtr);
            },
            "CpChartHeatmapCreate",
        );
        super(runtime, handle);
    }

    /** Samples any built-in scientific color ramp at normalized intensity `t` in `[0.0, 1.0]`. */
    public static samplePalette(
        runtime: ChartplusRuntime,
        palette: CpHeatmapPalette,
        normalizedT: number,
    ): Required<ColorRgba> {
        return runtime.withScratch((arena) => {
            const colorPtr = arena.alloc(runtime.layout[LayoutIdx.SIZE_COLOR_RGBA]!, 4);
            runtime.exports._CpWasmHeatmapSamplePalette(palette, normalizedT, colorPtr);
            const u8 = runtime.exports.HEAPU8;
            return {
                r: u8[colorPtr]!,
                g: u8[colorPtr + 1]!,
                b: u8[colorPtr + 2]!,
                a: u8[colorPtr + 3]!,
            };
        });
    }

    public setOptions(options: HeatmapOptions): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const optsPtr = writeHeatmapOptions(arena, this.runtime, options);
            const status = this.runtime.exports._CpChartHeatmapSetOptions(h, optsPtr);
            this.runtime.checkStatus(status, "CpChartHeatmapSetOptions");
        });
        return this;
    }

    public setMatrix(
        rows: number,
        cols: number,
        rowMajorValues: readonly number[] | Float64Array,
    ): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const vals = arena.writeFloat64Array(rowMajorValues);
            const status = this.runtime.exports._CpChartHeatmapSetMatrix(
                h,
                rows,
                cols,
                vals.ptr,
                vals.count,
            );
            this.runtime.checkStatus(status, "CpChartHeatmapSetMatrix");
        });
        return this;
    }

    public setCellValue(row: number, col: number, value: number): this {
        const status = this.runtime.exports._CpChartHeatmapSetCellValue(
            this.rawHandle,
            row,
            col,
            value,
        );
        this.runtime.checkStatus(status, "CpChartHeatmapSetCellValue");
        return this;
    }

    public setColumnLabels(labels: readonly string[]): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const ptr = arena.writeStringArray(labels);
            const status = this.runtime.exports._CpChartHeatmapSetColumnLabels(
                h,
                ptr,
                labels.length,
            );
            this.runtime.checkStatus(status, "CpChartHeatmapSetColumnLabels");
        });
        return this;
    }

    public setRowLabels(labels: readonly string[]): this {
        const h = this.rawHandle;
        this.runtime.withScratch((arena) => {
            const ptr = arena.writeStringArray(labels);
            const status = this.runtime.exports._CpChartHeatmapSetRowLabels(
                h,
                ptr,
                labels.length,
            );
            this.runtime.checkStatus(status, "CpChartHeatmapSetRowLabels");
        });
        return this;
    }
}
