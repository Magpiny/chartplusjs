// src/index.ts
// SPDX-License-Identifier: Apache-2.0

export * from "./types/enums.js";
export { LayoutIdx, type StructLayoutTable } from "./abi/layout-indices.js";
export type { ChartplusWasmExports, EmscriptenModuleFactory } from "./abi/exports.js";

export {
    ChartBase,
    type InteractiveCanvasHandle,
    type InteractiveCanvasOptions,
} from "./core/chart_base.js";
export { ChartplusError, checkCpStatus } from "./core/error.js";
export { FrameList, type FrameBufferView } from "./core/frame-list.js";
export {
    ChartplusRuntime,
    hexToRgba,
    initChartplus,
    loadChartplus,
    resetChartplusRuntimeForTests,
    rgba,
    type LoadChartplusOptions,
} from "./core/runtime.js";
export { ScratchArena } from "./abi/scratch-arena.js";
export {
    RingBuffer,
    SpscTelemetryQueue,
    TelemetryRingBuffer,
} from "./core/telemetry-queue.js";
export {
    computeSeriesStats,
    decimateLttb,
    decimateMinMax,
} from "./core/decimation.js";

export * from "./types/chart_config.js";
export * from "./types/common.js";
export * from "./types/series.js";

export {
    Canvas2DRenderer,
    type Canvas2DContext,
    type CanvasSurface,
} from "./render/canvas2d_renderer.js";
export {
    ChartCanvasHost,
    type ChartCanvasHostOptions,
    type HitTestableChart,
} from "./dom/canvas_host.js";

export * from "./charts/index.js";
