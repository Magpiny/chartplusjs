/**
 * @file src/core/chart_base.ts
 * @description Polymorphic abstract base class shared by all 30 ChartplusJS chart kernels,
 *              providing frame compilation, bounds queries, legend hit-testing, and SVG/PDF/PNG export.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { exportFrameToPdf, exportFrameToPng, exportFrameToSvg } from "../export/exporter.js";
import { Canvas2DRenderer } from "../render/canvas2d_renderer.js";
import { type CpChartType, CpStatus } from "../types/enums.js";
import type {
    ChartConfig,
    HoverOverlay,
    LegendItemInfo,
    RadialChartConfig,
} from "../types/chart_config.js";
import type { DataBounds, ScreenPoint, Viewport } from "../types/common.js";
import type { ExportOptions } from "../types/export.js";
import { registerNativeFinalizer, unregisterNativeFinalizer } from "./finalizer.js";
import { FrameList } from "./frame-list.js";
import type { ChartplusRuntime } from "./runtime.js";

/** Options for `ChartBase.attachInteractiveCanvas()`. */
export interface InteractiveCanvasOptions {
    readonly enableHover?: boolean;
    readonly enableLegendToggle?: boolean;
    readonly formatHoverReadout?: (cursor: ScreenPoint) => string | undefined;
    readonly onLegendClick?: (seriesIdx: number, nextVisible: boolean) => void;
    readonly onAfterRender?: () => void;
}

/** Cleanup handle returned by `ChartBase.attachInteractiveCanvas()`. */
export interface InteractiveCanvasHandle extends Disposable {
    rerender(): void;
    dispose(): void;
}

/**
 * Abstract base class wrapping a polymorphic native `CpChart*` handle in WebAssembly.
 */
export abstract class ChartBase implements Disposable {
    public readonly runtime: ChartplusRuntime;
    protected handle: number;
    private ownedFrameList: FrameList | null = null;
    private ownedRenderer: Canvas2DRenderer | null = null;

    protected constructor(runtime: ChartplusRuntime, handle: number) {
        this.runtime = runtime;
        this.handle = handle;
        const capturedHandle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpChartDestroy(capturedHandle);
        });
    }

    /** Returns the live native WASM handle, throwing if already destroyed. */
    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("Chart instance has already been destroyed.");
        }
        return this.handle;
    }

    /** Runtime `CpChartType` enum identifying this chart kernel. */
    public get chartType(): CpChartType {
        return this.getType();
    }

    /** Queries the native C++ engine for this chart's `CpChartType`. */
    public getType(): CpChartType {
        return this.runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartGetType(this.rawHandle, outPtr);
            this.runtime.checkStatus(status, "CpChartGetType");
            return this.runtime.exports.HEAP32[outPtr >> 2] as CpChartType;
        });
    }

    /**
     * Returns `true` if this chart uses Cartesian X and Y axes; returns `false` for
     * circular and non-Cartesian stage charts (`PieChart`, `RadarChart`, `PolarChart`,
     * `SmithChart`, `FunnelChart`, `WindRoseChart`, and `SunburstChart`).
     */
    public hasCartesianAxes(): boolean {
        return this.runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartHasCartesianAxes(this.rawHandle, outPtr);
            this.runtime.checkStatus(status, "CpChartHasCartesianAxes");
            return this.runtime.exports.HEAPU8[outPtr] !== 0;
        });
    }

    /**
     * Toggles visibility of a legend entry (series, slice, band, trace, stage, or branch)
     * by its zero-based legend index on any chart handle.
     */
    public setLegendItemVisible(itemIdx: number, visible: boolean): this {
        const status = this.runtime.exports._CpChartSetLegendItemVisible(
            this.rawHandle,
            itemIdx,
            visible ? 1 : 0,
        );
        this.runtime.checkStatus(status, "CpChartSetLegendItemVisible");
        return this;
    }

    /** Updates titles, theme preset, 2D/3D projection, axes, and live streaming settings. */
    public setConfig(config: ChartConfig | RadialChartConfig): this {
        this.runtime.withScratch((arena) => {
            const cfgPtr = this.runtime.writeChartConfig(arena, config);
            const status = this.runtime.exports._CpChartSetConfig(this.rawHandle, cfgPtr);
            this.runtime.checkStatus(status, "CpChartSetConfig");
        });
        return this;
    }

    /** Activates or updates the native C++ hover crosshair and floating tooltip overlay. */
    public setHoverOverlay(overlay: HoverOverlay): this {
        const L = this.runtime.layout;
        this.runtime.withScratch((arena) => {
            const ovPtr = arena.zero(L[LayoutIdx.SIZE_HOVER_OVERLAY]!, 8);
            const textPtr =
                overlay.readoutText !== undefined ? arena.writeUtf8(overlay.readoutText) : 0;

            const u8 = this.runtime.exports.HEAPU8;
            const u32 = this.runtime.exports.HEAPU32;
            const f64 = this.runtime.exports.HEAPF64;

            u8[ovPtr + L[LayoutIdx.OFF_HOVER_ACTIVE]!] = overlay.active ? 1 : 0;
            const cursorIdx = (ovPtr + L[LayoutIdx.OFF_HOVER_CURSOR]!) >> 3;
            f64[cursorIdx] = overlay.cursorPos.x;
            f64[cursorIdx + 1] = overlay.cursorPos.y;
            u32[(ovPtr + L[LayoutIdx.OFF_HOVER_TEXT]!) >> 2] = textPtr;

            const status = this.runtime.exports._CpChartSetHoverOverlay(this.rawHandle, ovPtr);
            this.runtime.checkStatus(status, "CpChartSetHoverOverlay");
        });
        return this;
    }

    /** Clears the active hover crosshair and tooltip overlay. */
    public clearHoverOverlay(): this {
        const status = this.runtime.exports._CpChartClearHoverOverlay(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartClearHoverOverlay");
        return this;
    }

    /** Removes all series/samples from this chart while keeping its configuration intact. */
    public clearData(): this {
        const status = this.runtime.exports._CpChartClearData(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartClearData");
        return this;
    }

    /**
     * Queries the primary data-space bounding box (`minX, maxX, minY, maxY`),
     * returning `null` if the chart currently has no plotted data.
     */
    public getPrimaryDataBounds(): DataBounds | null {
        const L = this.runtime.layout;
        return this.runtime.withScratch((arena) => {
            const hasPtr = arena.alloc(4, 4);
            const boundsPtr = arena.alloc(L[LayoutIdx.SIZE_DATA_BOUNDS]!, 8);
            const status = this.runtime.exports._CpChartGetPrimaryDataBounds(
                this.rawHandle,
                hasPtr,
                boundsPtr,
            );
            this.runtime.checkStatus(status, "CpChartGetPrimaryDataBounds");
            if (this.runtime.exports.HEAPU8[hasPtr] === 0) {
                return null;
            }
            const f64 = this.runtime.exports.HEAPF64;
            const idx = boundsPtr >> 3;
            return {
                minX: f64[idx]!,
                maxX: f64[idx + 1]!,
                minY: f64[idx + 2]!,
                maxY: f64[idx + 3]!,
            };
        });
    }

    /** Compiles this chart into a `FrameList` draw-command stream for `viewport`. */
    public buildFrame(viewport: Viewport, frameList?: FrameList): FrameList {
        const target = frameList ?? this.ensureOwnedFrameList(viewport);
        const vp = this.runtime.resolveViewport(viewport);
        this.runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const status = this.runtime.exports._CpChartBuildFrame(
                this.rawHandle,
                vpPtr,
                target.rawHandle,
            );
            this.runtime.checkStatus(status, "CpChartBuildFrame");
        });
        return target;
    }

    /** Alias for `buildFrame(viewport, frameList)` matching legacy signature order. */
    public renderFrame(frameList: FrameList, viewport: Viewport): void {
        this.buildFrame(viewport, frameList);
    }

    /** Compiles the chart at `viewport` and exports standalone vector SVG markup. */
    public exportSvg(viewport: Viewport, options?: ExportOptions): string {
        const frame = this.buildFrame(viewport);
        return exportFrameToSvg(frame, options);
    }

    /** Compiles the chart at `viewport` and exports a vector PDF document (`Uint8Array`). */
    public exportPdf(viewport: Viewport, options?: ExportOptions): Uint8Array {
        const frame = this.buildFrame(viewport);
        return exportFrameToPdf(frame, options);
    }

    /** Compiles the chart at `viewport` and exports a HiDPI raster PNG (`Uint8Array`). */
    public exportPng(viewport: Viewport, options?: ExportOptions): Uint8Array {
        const frame = this.buildFrame(viewport);
        return exportFrameToPng(frame, options);
    }

    /** Computes screen-space legend swatch and hit-test rectangles for `viewport`. */
    public computeLegendItems(viewport: Viewport): LegendItemInfo[] {
        const L = this.runtime.layout;
        const itemSize = L[LayoutIdx.SIZE_LEGEND_ITEM]!;
        const vp = this.runtime.resolveViewport(viewport);

        return this.runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const countPtr = arena.alloc(4, 4);

            const qStatus = this.runtime.exports._CpChartComputeLegendItems(
                this.rawHandle,
                vpPtr,
                0,
                0,
                countPtr,
            );
            if (
                qStatus !== (CpStatus.OK as number) &&
                qStatus !== (CpStatus.BUFFER_TOO_SMALL as number)
            ) {
                this.runtime.checkStatus(qStatus, "CpChartComputeLegendItems");
            }

            const count = this.runtime.exports.HEAPU32[countPtr >> 2]!;
            if (count === 0) {
                return [];
            }

            const itemsPtr = arena.alloc(count * itemSize, 8);
            const fStatus = this.runtime.exports._CpChartComputeLegendItems(
                this.rawHandle,
                vpPtr,
                itemsPtr,
                count,
                countPtr,
            );
            this.runtime.checkStatus(fStatus, "CpChartComputeLegendItems");

            const u8 = this.runtime.exports.HEAPU8;
            const u32 = this.runtime.exports.HEAPU32;
            const f64 = this.runtime.exports.HEAPF64;
            const result: LegendItemInfo[] = [];

            for (let i = 0; i < count; ++i) {
                const base = itemsPtr + i * itemSize;
                const swIdx = (base + L[LayoutIdx.OFF_LEGEND_SWATCH]!) >> 3;
                const hitIdx = (base + L[LayoutIdx.OFF_LEGEND_HIT]!) >> 3;
                const cPtr = base + L[LayoutIdx.OFF_LEGEND_COLOR]!;
                result.push({
                    seriesIdx: u32[(base + L[LayoutIdx.OFF_LEGEND_IDX]!) >> 2]!,
                    swatchRect: {
                        left: f64[swIdx]!,
                        top: f64[swIdx + 1]!,
                        width: f64[swIdx + 2]!,
                        height: f64[swIdx + 3]!,
                    },
                    hitRect: {
                        left: f64[hitIdx]!,
                        top: f64[hitIdx + 1]!,
                        width: f64[hitIdx + 2]!,
                        height: f64[hitIdx + 3]!,
                    },
                    color: {
                        r: u8[cPtr]!,
                        g: u8[cPtr + 1]!,
                        b: u8[cPtr + 2]!,
                        a: u8[cPtr + 3]!,
                    },
                    visible: u8[base + L[LayoutIdx.OFF_LEGEND_VISIBLE]!] !== 0,
                });
            }
            return result;
        });
    }

    /**
     * Lightweight DOM binding helper with `requestAnimationFrame`-coalesced resize,
     * hover crosshair, and legend click handling.
     */
    public attachInteractiveCanvas(
        canvas: HTMLCanvasElement,
        options: InteractiveCanvasOptions = {},
    ): InteractiveCanvasHandle {
        const renderer = this.ensureOwnedRenderer();
        const enableHover = options.enableHover ?? true;
        const enableLegendToggle = options.enableLegendToggle ?? true;
        let currentViewport: Viewport = { width: 800, height: 450 };
        let disposed = false;
        let rafId: number | null = null;

        const paintNow = (): void => {
            if (disposed || this.handle === 0) {
                return;
            }
            const { width, height } = renderer.syncCanvasSize(canvas);
            currentViewport = { width, height };
            try {
                const frameList = this.buildFrame(currentViewport);
                renderer.renderFrameList(canvas, frameList, width, height);
            } catch (err) {
                if ((err as { status?: CpStatus })?.status === CpStatus.EMPTY_DATA) {
                    const ctx = canvas.getContext("2d");
                    ctx?.clearRect(0, 0, canvas.width, canvas.height);
                } else {
                    throw err;
                }
            }
            options.onAfterRender?.();
        };

        const rerender = (): void => {
            if (disposed || rafId !== null) {
                return;
            }
            if (typeof requestAnimationFrame === "function") {
                rafId = requestAnimationFrame(() => {
                    rafId = null;
                    paintNow();
                });
            } else {
                paintNow();
            }
        };

        let hoverActive = false;

        const onPointerMove = (evt: PointerEvent): void => {
            if (!enableHover || disposed || this.handle === 0) {
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const cursor: ScreenPoint = {
                x: evt.clientX - rect.left,
                y: evt.clientY - rect.top,
            };
            const readoutText = options.formatHoverReadout?.(cursor);
            if (!this.hasCartesianAxes() && readoutText === undefined) {
                if (hoverActive) {
                    hoverActive = false;
                    this.clearHoverOverlay();
                    rerender();
                }
                return;
            }
            hoverActive = true;
            this.setHoverOverlay({
                active: true,
                cursorPos: cursor,
                readoutText,
            });
            rerender();
        };

        const onPointerLeave = (): void => {
            if (!enableHover || disposed || this.handle === 0) {
                return;
            }
            if (!hoverActive && !this.hasCartesianAxes()) {
                return;
            }
            hoverActive = false;
            this.clearHoverOverlay();
            rerender();
        };

        const onClick = (evt: MouseEvent): void => {
            if (!enableLegendToggle || disposed || this.handle === 0) {
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const px = evt.clientX - rect.left;
            const py = evt.clientY - rect.top;
            const items = this.computeLegendItems(currentViewport);
            for (const item of items) {
                const hr = item.hitRect;
                if (
                    px >= hr.left &&
                    px <= hr.left + hr.width &&
                    py >= hr.top &&
                    py <= hr.top + hr.height
                ) {
                    const nextVisible = !item.visible;
                    if (options.onLegendClick) {
                        options.onLegendClick(item.seriesIdx, nextVisible);
                    } else {
                        const st = this.runtime.exports._CpChartSetLegendItemVisible(
                            this.rawHandle,
                            item.seriesIdx,
                            nextVisible ? 1 : 0,
                        ) as CpStatus;
                        if (st !== CpStatus.OK && st !== CpStatus.INVALID_ARGUMENT) {
                            this.runtime.checkStatus(st, "CpChartSetLegendItemVisible");
                        }
                    }
                    rerender();
                    break;
                }
            }
        };

        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(() => rerender());
            observer.observe(canvas);
        }

        if (enableHover) {
            canvas.addEventListener("pointermove", onPointerMove, { passive: true });
            canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });
        }
        if (enableLegendToggle) {
            canvas.addEventListener("click", onClick);
        }

        paintNow();

        const dispose = (): void => {
            if (disposed) {
                return;
            }
            disposed = true;
            if (rafId !== null && typeof cancelAnimationFrame === "function") {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            observer?.disconnect();
            canvas.removeEventListener("pointermove", onPointerMove);
            canvas.removeEventListener("pointerleave", onPointerLeave);
            canvas.removeEventListener("click", onClick);
        };

        return {
            rerender,
            dispose,
            [Symbol.dispose]: dispose,
        };
    }

    /** Deterministically destroys the native C++ chart handle and any owned `FrameList`. */
    public destroy(): void {
        if (this.ownedFrameList !== null) {
            this.ownedFrameList.destroy();
            this.ownedFrameList = null;
        }
        this.ownedRenderer = null;
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpChartDestroy(this.handle);
            this.handle = 0;
        }
    }

    /** Alias for `destroy()`. */
    public dispose(): void {
        this.destroy();
    }

    /** Deterministic cleanup hook for TypeScript `using` blocks. */
    public [Symbol.dispose](): void {
        this.destroy();
    }

    private ensureOwnedFrameList(viewport: Viewport): FrameList {
        if (this.ownedFrameList === null) {
            this.ownedFrameList = new FrameList(this.runtime, viewport).reserve(
                4096,
                16384,
                8192,
            );
        }
        return this.ownedFrameList;
    }

    private ensureOwnedRenderer(): Canvas2DRenderer {
        if (this.ownedRenderer === null) {
            this.ownedRenderer = new Canvas2DRenderer(this.runtime);
        }
        return this.ownedRenderer;
    }
}
