/**
 * @file src/index.ts
 * @description Public entry point for `chartplusjs` (`v0.1.8`): 28 chart classes,
 *              `CompositeChart`, native SVG/PDF/PNG exporters, browser download/clipboard
 *              helpers, lock-free telemetry, decimation, and zero-GC Canvas2D rendering.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

export * from "./types/enums.js";
export { LayoutIdx, type StructLayoutTable } from "./abi/layout-indices.js";
export type {
    ChartplusWasmExports,
    EmscriptenModuleFactory,
    WasmModuleFactory,
} from "./abi/exports.js";

export {
    ChartBase,
    type InteractiveCanvasHandle,
    type InteractiveCanvasOptions,
} from "./core/chart_base.js";
export { ChartplusError, checkCpStatus } from "./core/error.js";
export { FrameList, resolveSafeViewport, type FrameBufferView } from "./core/frame-list.js";
export {
    ChartplusRuntime,
    hexToRgba,
    initChartplus,
    loadChartplus,
    packRgba,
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

export {
    FontFace,
    PdfDocument,
    exportFrameToPdf,
    exportFrameToPng,
    exportFrameToSvg,
} from "./export/exporter.js";
export {
    copyChartToClipboard,
    downloadPdf,
    downloadPng,
    downloadSvg,
} from "./export/browser_io.js";

export * from "./types/chart_config.js";
export * from "./types/common.js";
export * from "./types/export.js";
export * from "./types/series.js";
export * from "./types/series_extended.js";

export {
    Canvas2DRenderer,
    type Canvas2DContext,
    type CanvasSurface,
    type RenderableCanvas,
} from "./render/canvas2d_renderer.js";
export {
    ChartCanvasHost,
    type ChartCanvasHostOptions,
    type HitTestableChart,
} from "./dom/canvas_host.js";

export * from "./charts/index.js";
