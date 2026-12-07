/**
 * @file src/charts/chart_composite.ts
 * @description Multi-layer `CompositeChart` orchestrating multiple compatible chart kernels
 *              over a shared coordinate system with primary and secondary Y-axes.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { ChartBase } from "../core/chart_base.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ChartConfig } from "../types/chart_config.js";
import { CpCompositeYAxis } from "../types/enums.js";

/**
 * Multi-layer composite chart that overlays multiple child `ChartBase` instances
 * (for example, `CandlestickChart` + `LineChart` moving average + `VolumeProfileChart`)
 * onto a unified primary/secondary Y-axis plot.
 */
export class CompositeChart extends ChartBase {
    /** Creates an empty `CompositeChart` container. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig) {
        const handle = runtime.withScratch((arena) => {
            const cfgPtr = config ? runtime.writeChartConfig(arena, config) : 0;
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpChartCompositeCreate(cfgPtr, outPtr);
            runtime.checkStatus(status, "CpChartCompositeCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        super(runtime, handle);
    }

    /**
     * Attaches an existing chart as a rendered layer mapped to the primary or secondary Y-axis.
     *
     * @param layerChart - Child chart instance (caller retains ownership until composite finishes).
     * @param yAxis - Target Y-axis (`PRIMARY` or `SECONDARY`).
     * @returns Zero-based layer index.
     */
    public addLayer(
        layerChart: ChartBase,
        yAxis: CpCompositeYAxis = CpCompositeYAxis.PRIMARY,
    ): number {
        return this.runtime.withScratch((arena) => {
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartCompositeAddLayer(
                this.rawHandle,
                layerChart.rawHandle,
                yAxis,
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpChartCompositeAddLayer");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of a previously added layer without removing it. */
    public setLayerVisible(layerIdx: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartCompositeSetLayerVisible(
            this.rawHandle,
            layerIdx,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartCompositeSetLayerVisible");
        return this;
    }

    /** Detaches all layers from this composite container. */
    public clearLayers(): this {
        const status = this.runtime.exports._CpChartCompositeClearLayers(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartCompositeClearLayers");
        return this;
    }
}
