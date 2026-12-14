/**
 * @file src/dom/canvas_host.ts
 * @description Reactive HTML `<canvas>` host with `ResizeObserver` HiDPI sizing,
 *              `requestAnimationFrame` coalescing, hover crosshairs, and legend hit-testing.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { ChartBase } from "../core/chart_base.js";
import { FrameList } from "../core/frame-list.js";
import { Canvas2DRenderer } from "../render/canvas2d_renderer.js";
import { CpStatus } from "../types/enums.js";
import type { LineHitResult, ScreenPoint, Viewport } from "../types/common.js";

/** Optional nearest-point hit-test capability (implemented by `LineChart`). */
export interface HitTestableChart extends ChartBase {
    hitTest(
        viewport: Viewport,
        cursorPos: ScreenPoint,
        maxRadiusPx?: number,
    ): LineHitResult | null;
}

export interface ChartCanvasHostOptions {
    /** Enables nearest-point cursor hover tracking and C++ crosshair overlays (default: true). */
    hoverCrosshair?: boolean;
    /** Enables built-in clickable legend visibility toggling (default: true). */
    enableLegendToggle?: boolean;
    /** Maximum cursor hit radius in CSS pixels (default: 18). */
    hitRadiusPx?: number;
    /** Optional formatter for the native C++ hover tooltip readout text. */
    formatHoverReadout?: (hit: LineHitResult | null, cursor: ScreenPoint) => string | undefined;
    /** Invoked whenever the hovered sample changes or clears (`null`). */
    onHover?: (hit: LineHitResult | null, cursor: ScreenPoint | null) => void;
    /** Optional override invoked when the user clicks a legend item (defaults to `setLegendItemVisible`). */
    onLegendClick?: (seriesIdx: number, nextVisible: boolean) => void;
    /** Invoked right before each frame build (e.g., to flush a `LiveTelemetryChart` queue). */
    onBeforeRender?: () => void;
    /** Invoked right after each frame paints to the canvas. */
    onAfterRender?: () => void;
}

function isHitTestable(chart: ChartBase): chart is HitTestableChart {
    return typeof (chart as unknown as Partial<HitTestableChart>).hitTest === "function";
}

/**
 * Binds any `ChartBase` instance to an HTML `<canvas>` element with automatic
 * `ResizeObserver` HiDPI sizing, `requestAnimationFrame` coalescing, native C++
 * hover crosshairs/tooltips, nearest-point hit-testing, and legend hit-testing.
 */
export class ChartCanvasHost implements Disposable {
    public readonly canvas: HTMLCanvasElement;
    public readonly chart: ChartBase;
    public readonly renderer: Canvas2DRenderer;
    public readonly frameList: FrameList;

    private readonly hoverCrosshair: boolean;
    private readonly enableLegendToggle: boolean;
    private readonly hitRadiusPx: number;
    private readonly formatHoverReadout?: (
        hit: LineHitResult | null,
        cursor: ScreenPoint,
    ) => string | undefined;
    private readonly onHover?: (hit: LineHitResult | null, cursor: ScreenPoint | null) => void;
    private readonly onLegendClick?: (seriesIdx: number, nextVisible: boolean) => void;
    private readonly onBeforeRender?: () => void;
    private readonly onAfterRender?: () => void;

    private resizeObserver: ResizeObserver | null = null;
    private rafId: number | null = null;
    private liveLoopActive = false;
    private hoverActive = false;
    private disposed = false;

    private cssWidth = 800;
    private cssHeight = 450;
    private activeHit: LineHitResult | null = null;

    public constructor(
        canvas: HTMLCanvasElement,
        chart: ChartBase,
        options: ChartCanvasHostOptions = {},
    ) {
        this.canvas = canvas;
        this.chart = chart;
        this.renderer = new Canvas2DRenderer(chart.runtime);
        this.frameList = new FrameList(chart.runtime);

        this.hoverCrosshair = options.hoverCrosshair ?? true;
        this.enableLegendToggle = options.enableLegendToggle ?? true;
        this.hitRadiusPx = options.hitRadiusPx ?? 18;
        if (options.formatHoverReadout !== undefined) {
            this.formatHoverReadout = options.formatHoverReadout;
        }
        if (options.onHover !== undefined) {
            this.onHover = options.onHover;
        }
        if (options.onLegendClick !== undefined) {
            this.onLegendClick = options.onLegendClick;
        }
        if (options.onBeforeRender !== undefined) {
            this.onBeforeRender = options.onBeforeRender;
        }
        if (options.onAfterRender !== undefined) {
            this.onAfterRender = options.onAfterRender;
        }

        const measured = this.renderer.syncCanvasSize(this.canvas);
        this.cssWidth = measured.width;
        this.cssHeight = measured.height;

        this.attachObservers();
        this.requestRender();
    }

    /** Schedules a single coalesced `requestAnimationFrame` paint. */
    public requestRender(): void {
        if (this.disposed || this.rafId !== null) {
            return;
        }
        this.rafId = requestAnimationFrame(() => {
            this.rafId = null;
            this.renderNow();
        });
    }

    /** Synchronously renders one frame into the bound `<canvas>` immediately. */
    public renderNow(): void {
        if (this.disposed) {
            return;
        }
        this.onBeforeRender?.();

        const viewport: Viewport = {
            width: this.cssWidth,
            height: this.cssHeight,
        };
        try {
            this.chart.renderFrame(this.frameList, viewport);
            this.renderer.renderFrameList(this.canvas, this.frameList, this.cssWidth, this.cssHeight);
        } catch (err) {
            if ((err as { status?: CpStatus })?.status === CpStatus.EMPTY_DATA) {
                const ctx = this.canvas.getContext("2d");
                ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
            } else {
                throw err;
            }
        }

        if (this.activeHit !== null) {
            this.drawHoverHighlight(this.activeHit);
        }
        this.onAfterRender?.();
    }

    /** Starts a continuous 60/120 Hz `requestAnimationFrame` loop for live telemetry. */
    public startLiveLoop(): void {
        if (this.disposed || this.liveLoopActive) {
            return;
        }
        this.liveLoopActive = true;
        const tick = (): void => {
            if (!this.liveLoopActive || this.disposed) {
                return;
            }
            this.renderNow();
            this.rafId = requestAnimationFrame(tick);
        };
        this.rafId = requestAnimationFrame(tick);
    }

    /** Stops the continuous live telemetry animation loop. */
    public stopLiveLoop(): void {
        this.liveLoopActive = false;
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    /** Releases DOM listeners, `ResizeObserver`, and the native `FrameList`. */
    public dispose(): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.stopLiveLoop();
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.detachDomEvents();
        this.frameList.dispose();
    }

    public [Symbol.dispose](): void {
        this.dispose();
    }

    private attachObservers(): void {
        if (typeof ResizeObserver !== "undefined") {
            this.resizeObserver = new ResizeObserver(() => {
                const measured = this.renderer.syncCanvasSize(this.canvas);
                if (measured.width !== this.cssWidth || measured.height !== this.cssHeight) {
                    this.cssWidth = measured.width;
                    this.cssHeight = measured.height;
                    this.requestRender();
                }
            });
            this.resizeObserver.observe(this.canvas);
        }

        if (this.hoverCrosshair) {
            if (this.chart.hasCartesianAxes()) {
                this.canvas.style.cursor = "crosshair";
            }
            this.canvas.addEventListener("pointermove", this.handlePointerMove, { passive: true });
            this.canvas.addEventListener("pointerleave", this.handlePointerLeave, { passive: true });
        }
        if (this.enableLegendToggle) {
            this.canvas.addEventListener("click", this.handleClick);
        }
    }

    private detachDomEvents(): void {
        this.canvas.removeEventListener("pointermove", this.handlePointerMove);
        this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
        this.canvas.removeEventListener("click", this.handleClick);
    }

    private readonly handlePointerMove = (ev: PointerEvent): void => {
        if (!this.hoverCrosshair || this.disposed) {
            return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = rect.width > 0 ? this.cssWidth / rect.width : 1;
        const scaleY = rect.height > 0 ? this.cssHeight / rect.height : 1;
        const cursor: ScreenPoint = {
            x: (ev.clientX - rect.left) * scaleX,
            y: (ev.clientY - rect.top) * scaleY,
        };
        const viewport: Viewport = {
            width: this.cssWidth,
            height: this.cssHeight,
        };

        let hit: LineHitResult | null = null;
        if (isHitTestable(this.chart)) {
            hit = this.chart.hitTest(viewport, cursor, this.hitRadiusPx);
            const changed =
                hit?.seriesIdx !== this.activeHit?.seriesIdx ||
                hit?.sampleIdx !== this.activeHit?.sampleIdx;
            this.activeHit = hit;
            if (changed) {
                this.onHover?.(hit, cursor);
            }
        }

        const hasCartesianAxes = this.chart.hasCartesianAxes();
        const readoutText =
            this.formatHoverReadout !== undefined
                ? this.formatHoverReadout(hit, cursor)
                : hasCartesianAxes
                  ? this.formatDefaultReadout(hit, cursor)
                  : undefined;

        if (!hasCartesianAxes && readoutText === undefined) {
            if (this.hoverActive) {
                this.hoverActive = false;
                this.chart.clearHoverOverlay();
                this.requestRender();
            }
            return;
        }

        this.hoverActive = true;
        this.chart.setHoverOverlay({
            active: true,
            cursorPos: hit ? hit.screenPoint : cursor,
            readoutText,
        });
        this.requestRender();
    };

    private readonly handlePointerLeave = (): void => {
        if (!this.hoverCrosshair || this.disposed) {
            return;
        }
        if (!this.hoverActive && !this.chart.hasCartesianAxes()) {
            return;
        }
        this.hoverActive = false;
        this.chart.clearHoverOverlay();
        if (this.activeHit !== null) {
            this.activeHit = null;
            this.onHover?.(null, null);
        }
        this.requestRender();
    };

    private readonly handleClick = (ev: MouseEvent): void => {
        if (!this.enableLegendToggle || this.disposed) {
            return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = rect.width > 0 ? this.cssWidth / rect.width : 1;
        const scaleY = rect.height > 0 ? this.cssHeight / rect.height : 1;
        const px = (ev.clientX - rect.left) * scaleX;
        const py = (ev.clientY - rect.top) * scaleY;
        const items = this.chart.computeLegendItems({
            width: this.cssWidth,
            height: this.cssHeight,
        });
        for (const item of items) {
            const hr = item.hitRect;
            if (
                px >= hr.left &&
                px <= hr.left + hr.width &&
                py >= hr.top &&
                py <= hr.top + hr.height
            ) {
                const nextVisible = !item.visible;
                if (this.onLegendClick !== undefined) {
                    this.onLegendClick(item.seriesIdx, nextVisible);
                } else {
                    const st = this.chart.runtime.exports._CpChartSetLegendItemVisible(
                        this.chart.rawHandle,
                        item.seriesIdx,
                        nextVisible ? 1 : 0,
                    ) as CpStatus;
                    if (st !== CpStatus.OK && st !== CpStatus.INVALID_ARGUMENT) {
                        this.chart.runtime.checkStatus(st, "CpChartSetLegendItemVisible");
                    }
                }
                this.requestRender();
                break;
            }
        }
    };

    private formatDefaultReadout(hit: LineHitResult | null, cursor: ScreenPoint): string | undefined {
        if (hit !== null) {
            return `X: ${hit.dataPoint.x.toFixed(2)}, Y: ${hit.dataPoint.y.toFixed(2)}`;
        }
        try {
            const bounds = this.chart.getPrimaryDataBounds();
            if (bounds !== null) {
                const vp = this.chart.runtime.resolveViewport({
                    width: this.cssWidth,
                    height: this.cssHeight,
                });
                const plotW = Math.max(1, vp.width - vp.left - vp.right);
                const plotH = Math.max(1, vp.height - vp.top - vp.bottom);
                const tx = Math.min(1, Math.max(0, (cursor.x - vp.left) / plotW));
                const ty = Math.min(1, Math.max(0, 1 - (cursor.y - vp.top) / plotH));
                const dataX = bounds.minX + tx * (bounds.maxX - bounds.minX);
                const dataY = bounds.minY + ty * (bounds.maxY - bounds.minY);
                if (Number.isFinite(dataX) && Number.isFinite(dataY)) {
                    return `X: ${dataX.toFixed(2)}, Y: ${dataY.toFixed(2)}`;
                }
            }
        } catch {
            // Chart may not expose primary Cartesian bounds (e.g., radial charts).
        }
        return undefined;
    }

    private drawHoverHighlight(hit: LineHitResult): void {
        const ctx = this.canvas.getContext("2d");
        if (!ctx) {
            return;
        }
        const dpr = Math.max(1, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.beginPath();
        ctx.arc(hit.screenPoint.x, hit.screenPoint.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#38bdf8";
        ctx.stroke();
        ctx.restore();
    }
}
