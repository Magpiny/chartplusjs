/**
 * @file src/charts/chart_specialized.ts
 * @description Specialized engineering, radial, planning, and conversion chart kernels:
 *              `RadarChart`, `GanttChart`, `WaterfallChart`, `PolarChart`, `SmithChart`,
 *              `FunnelChart`, `WindRoseChart`, and `SunburstChart`.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { ChartBase } from "../core/chart_base.js";
import { type ChartplusRuntime, packRgba } from "../core/runtime.js";
import type { ChartConfig, RadialChartConfig } from "../types/chart_config.js";
import type { ColorInput } from "../types/common.js";
import { CpSmithInputMode, CpWaterfallStepKind } from "../types/enums.js";
import type {
    FunnelStageSpec,
    GanttTaskSpec,
    PolarPoint,
    RadarAxisSpec,
    SmithPoint,
    SunburstNodeSpec,
    WaterfallStepSpec,
} from "../types/series_extended.js";

function createHandle(
    runtime: ChartplusRuntime,
    config: ChartConfig | RadialChartConfig | undefined,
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
 * Multi-axis spider / Radar chart for comparing multivariate profiles across radial spokes.
 */
export class RadarChart extends ChartBase {
    /** Creates a new `RadarChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: RadialChartConfig,
        circleGrid = false,
        ringCount = 5,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartRadarCreate(
                        cfgPtr,
                        circleGrid ? 1 : 0,
                        ringCount,
                        outPtr,
                    ),
                "CpChartRadarCreate",
            ),
        );
    }

    /** Defines the radial spoke labels and optional `[minValue, maxValue]` domains. */
    public setAxes(axes: readonly RadarAxisSpec[]): this {
        this.runtime.withScratch((arena) => {
            const labelsPtr = arena.writeStringArray(axes.map((a) => a.label));
            const mins = arena.writeFloat64Array(axes.map((a) => a.minValue ?? 0));
            const maxs = arena.writeFloat64Array(axes.map((a) => a.maxValue ?? 100));
            const status = this.runtime.exports._CpChartRadarSetAxes(
                this.rawHandle,
                labelsPtr,
                mins.ptr,
                maxs.ptr,
                axes.length,
            );
            this.runtime.checkStatus(status, "CpChartRadarSetAxes");
        });
        return this;
    }

    /** Adds a polygon series aligned with the configured spokes and returns its series index. */
    public addSeries(
        name: string,
        values: readonly number[] | Float64Array,
        options?: { readonly fillArea?: boolean; readonly color?: ColorInput },
    ): number {
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const vals = arena.writeFloat64Array(values);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpWasmRadarAddSeries(
                this.rawHandle,
                namePtr,
                vals.ptr,
                vals.count,
                options?.fillArea === false ? 0 : 1,
                options?.color !== undefined ? 1 : 0,
                packRgba(options?.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmRadarAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of a radar polygon series by index. */
    public setSeriesVisible(seriesIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(seriesIdx, visible);
    }
}

/**
 * Project timeline Gantt chart supporting grouped task bars, progress overlays, and milestones.
 */
export class GanttChart extends ChartBase {
    /** Creates a new `GanttChart`. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig, showProgressFill = true) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartGanttCreate(cfgPtr, showProgressFill ? 1 : 0, outPtr),
                "CpChartGanttCreate",
            ),
        );
    }

    /** Appends a task bar or diamond milestone and returns its task index. */
    public addTask(task: GanttTaskSpec): number {
        return this.runtime.withScratch((arena) => {
            const labelPtr = arena.writeUtf8(task.label);
            const groupPtr = arena.writeUtf8(task.group ?? "");
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpWasmGanttAddTask(
                this.rawHandle,
                labelPtr,
                groupPtr,
                task.start,
                task.end,
                task.progress ?? 0,
                task.isMilestone ? 1 : 0,
                task.color !== undefined ? 1 : 0,
                packRgba(task.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmGanttAddTask");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }
}

/**
 * Cumulative Waterfall bridge chart for financial variance, P&L breakdowns, and attribution.
 */
export class WaterfallChart extends ChartBase {
    /** Creates a new `WaterfallChart`. */
    public constructor(runtime: ChartplusRuntime, config?: ChartConfig, showConnectors = true) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartWaterfallCreate(cfgPtr, showConnectors ? 1 : 0, outPtr),
                "CpChartWaterfallCreate",
            ),
        );
    }

    /** Appends a delta, subtotal, or final total step to the waterfall bridge. */
    public addStep(step: WaterfallStepSpec): this {
        this.runtime.withScratch((arena) => {
            const labelPtr = arena.writeUtf8(step.label);
            const status = this.runtime.exports._CpWasmWaterfallAddStep(
                this.rawHandle,
                labelPtr,
                step.value,
                step.kind ?? CpWaterfallStepKind.DELTA,
                step.color !== undefined ? 1 : 0,
                packRgba(step.color),
            );
            this.runtime.checkStatus(status, "CpWasmWaterfallAddStep");
        });
        return this;
    }
}

/**
 * Polar coordinate chart for antenna radiation patterns, acoustics, and wind roses.
 */
export class PolarChart extends ChartBase {
    /** Creates a new `PolarChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: RadialChartConfig,
        useRadians = false,
        clockwise = false,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartPolarCreate(
                        cfgPtr,
                        useRadians ? 1 : 0,
                        clockwise ? 1 : 0,
                        outPtr,
                    ),
                "CpChartPolarCreate",
            ),
        );
    }

    /** Adds an `(angle, radius)` polar trace and returns its series index. */
    public addSeries(
        name: string,
        points: readonly PolarPoint[],
        options?: {
            readonly closeLoop?: boolean;
            readonly fillArea?: boolean;
            readonly color?: ColorInput;
        },
    ): number {
        const stride = this.runtime.layout[LayoutIdx.SIZE_POLAR_POINT]!;
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const ptsPtr = arena.alloc(Math.max(points.length * stride, 8), 8);
            const outIdxPtr = arena.alloc(4, 4);
            const f64 = this.runtime.exports.HEAPF64;
            for (let i = 0; i < points.length; ++i) {
                const pt = points[i]!;
                const fIdx = (ptsPtr + i * stride) >> 3;
                f64[fIdx] = pt.angle;
                f64[fIdx + 1] = pt.radius;
            }
            const status = this.runtime.exports._CpWasmPolarAddSeries(
                this.rawHandle,
                namePtr,
                ptsPtr,
                points.length,
                options?.closeLoop ? 1 : 0,
                options?.fillArea ? 1 : 0,
                options?.color !== undefined ? 1 : 0,
                packRgba(options?.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmPolarAddSeries");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of a polar series by index. */
    public setSeriesVisible(seriesIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(seriesIdx, visible);
    }
}

/**
 * RF & Microwave engineering Smith Chart supporting normalized impedance (`z`),
 * normalized admittance (`y`), and complex reflection coefficient (`Γ`) traces.
 */
export class SmithChart extends ChartBase {
    /** Creates a new `SmithChart`. */
    public constructor(runtime: ChartplusRuntime, config?: RadialChartConfig) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) => runtime.exports._CpChartSmithCreate(cfgPtr, outPtr),
                "CpChartSmithCreate",
            ),
        );
    }

    /** Adds a complex RF trace to the Smith chart and returns its trace index. */
    public addTrace(
        name: string,
        points: readonly SmithPoint[],
        options?: {
            readonly inputMode?: CpSmithInputMode;
            readonly showMarkers?: boolean;
            readonly color?: ColorInput;
        },
    ): number {
        const stride = this.runtime.layout[LayoutIdx.SIZE_SMITH_POINT]!;
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const ptsPtr = arena.alloc(Math.max(points.length * stride, 8), 8);
            const outIdxPtr = arena.alloc(4, 4);
            const f64 = this.runtime.exports.HEAPF64;
            for (let i = 0; i < points.length; ++i) {
                const pt = points[i]!;
                const fIdx = (ptsPtr + i * stride) >> 3;
                f64[fIdx] = pt.realPart;
                f64[fIdx + 1] = pt.imagPart;
            }
            const status = this.runtime.exports._CpWasmSmithAddTrace(
                this.rawHandle,
                namePtr,
                options?.inputMode ?? CpSmithInputMode.NORMALIZED_IMPEDANCE,
                ptsPtr,
                points.length,
                options?.showMarkers === false ? 0 : 1,
                options?.color !== undefined ? 1 : 0,
                packRgba(options?.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmSmithAddTrace");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of an RF trace by index. */
    public setTraceVisible(traceIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(traceIdx, visible);
    }
}

/**
 * Conversion & drop-off Funnel chart rendered as smooth trapezoids or stepped bars.
 */
export class FunnelChart extends ChartBase {
    /** Creates a new `FunnelChart`. */
    public constructor(runtime: ChartplusRuntime, config?: RadialChartConfig, stepped = false) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartFunnelCreate(cfgPtr, stepped ? 1 : 0, outPtr),
                "CpChartFunnelCreate",
            ),
        );
    }

    /** Appends a conversion stage from top (widest) to bottom. */
    public addStage(stage: FunnelStageSpec): this {
        this.runtime.withScratch((arena) => {
            const labelPtr = arena.writeUtf8(stage.label);
            const status = this.runtime.exports._CpWasmFunnelAddStage(
                this.rawHandle,
                labelPtr,
                stage.value,
                stage.color !== undefined ? 1 : 0,
                packRgba(stage.color),
            );
            this.runtime.checkStatus(status, "CpWasmFunnelAddStage");
        });
        return this;
    }

    /** Toggles visibility of a funnel stage by index. */
    public setStageVisible(stageIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(stageIdx, visible);
    }
}

/**
 * Directional stacked-petal Wind Rose chart for meteorology, oceanography, and directional
 * frequency/intensity distributions across compass sectors.
 */
export class WindRoseChart extends ChartBase {
    /** Creates a new `WindRoseChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: RadialChartConfig,
        sectorCount = 16,
        calmRadiusRatio = 0.08,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartWindRoseCreate(
                        cfgPtr,
                        sectorCount,
                        calmRadiusRatio,
                        outPtr,
                    ),
                "CpChartWindRoseCreate",
            ),
        );
    }

    /** Adds a speed/intensity band across all compass sectors and returns its band index. */
    public addBand(
        name: string,
        sectorValues: readonly number[] | Float64Array,
        color?: ColorInput,
    ): number {
        return this.runtime.withScratch((arena) => {
            const namePtr = arena.writeUtf8(name);
            const vals = arena.writeFloat64Array(sectorValues);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpWasmWindRoseAddBand(
                this.rawHandle,
                namePtr,
                vals.ptr,
                vals.count,
                color !== undefined ? 1 : 0,
                packRgba(color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmWindRoseAddBand");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of a speed/intensity band by index. */
    public setBandVisible(bandIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(bandIdx, visible);
    }
}

/**
 * Concentric hierarchical Sunburst chart for visualizing nested part-to-whole trees
 * (e.g., cloud spend, disk usage, portfolio taxonomies, and organizational budgets).
 */
export class SunburstChart extends ChartBase {
    /** Creates a new `SunburstChart`. */
    public constructor(
        runtime: ChartplusRuntime,
        config?: RadialChartConfig,
        innerRadiusRatio = 0.22,
        showLabels = true,
    ) {
        super(
            runtime,
            createHandle(
                runtime,
                config,
                (cfgPtr, outPtr) =>
                    runtime.exports._CpChartSunburstCreate(
                        cfgPtr,
                        innerRadiusRatio,
                        showLabels ? 1 : 0,
                        outPtr,
                    ),
                "CpChartSunburstCreate",
            ),
        );
    }

    /** Adds a node to the hierarchy (`parentId` omitted/empty for top-level roots) and returns its node index. */
    public addNode(node: SunburstNodeSpec): number {
        return this.runtime.withScratch((arena) => {
            const idPtr = arena.writeUtf8(node.id);
            const parentPtr = arena.writeUtf8(node.parentId ?? "");
            const labelPtr = arena.writeUtf8(node.label ?? node.id);
            const outIdxPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpWasmSunburstAddNode(
                this.rawHandle,
                idPtr,
                parentPtr,
                labelPtr,
                node.value ?? 0,
                node.color !== undefined ? 1 : 0,
                packRgba(node.color),
                outIdxPtr,
            );
            this.runtime.checkStatus(status, "CpWasmSunburstAddNode");
            return this.runtime.exports.HEAPU32[outIdxPtr >> 2]!;
        });
    }

    /** Toggles visibility of a specific node in the hierarchy by its node index. */
    public setNodeVisible(nodeIdx: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartSunburstSetNodeVisible(
            this.rawHandle,
            nodeIdx,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartSunburstSetNodeVisible");
        return this;
    }

    /** Toggles visibility of a top-level root branch by its zero-based legend index. */
    public setBranchVisible(branchIdx: number, visible: boolean): this {
        return this.setLegendItemVisible(branchIdx, visible);
    }
}
