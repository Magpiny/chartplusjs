// src/core/chart_base.ts
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { Canvas2DRenderer } from "../render/canvas2d_renderer.js";
import { CpChartType, CpStatus } from "../types/enums.js";
import type { ChartConfig, HoverOverlay, LegendItemInfo } from "../types/chart_config.js";
import type { ScreenPoint, Viewport } from "../types/common.js";
import { FrameList } from "./frame-list.js";
import type { ChartplusRuntime } from "./runtime.js";

export interface InteractiveCanvasOptions {
    enableHover?: boolean;
    enableLegendToggle?: boolean;
    formatHoverReadout?: (cursor: ScreenPoint) => string | undefined;
    onLegendClick?: (seriesIdx: number, nextVisible: boolean) => void;
    onAfterRender?: () => void;
}

export interface InteractiveCanvasHandle extends Disposable {
    rerender(): void;
    dispose(): void;
}

export abstract class ChartBase implements Disposable {
    public readonly runtime: ChartplusRuntime;
    protected handle: number;
    private ownedFrameList: FrameList | null = null;
    private ownedRenderer: Canvas2DRenderer | null = null;

    protected constructor(runtime: ChartplusRuntime, handle: number) {
        this.runtime = runtime;
        this.handle = handle;
    }

    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("Chart instance has already been destroyed.");
        }
        return this.handle;
    }

    public get chartType(): CpChartType {
        return this.getType();
    }

    public getType(): CpChartType {
        return this.runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpChartGetType(this.rawHandle, outPtr);
            this.runtime.checkStatus(status, "CpChartGetType");
            return this.runtime.exports.HEAP32[outPtr >> 2] as CpChartType;
        });
    }

    public setConfig(config: ChartConfig): this {
        this.runtime.withScratch((arena) => {
            const cfgPtr = this.runtime.writeChartConfig(arena, config);
            const status = this.runtime.exports._CpChartSetConfig(this.rawHandle, cfgPtr);
            this.runtime.checkStatus(status, "CpChartSetConfig");
        });
        return this;
    }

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

    public clearHoverOverlay(): this {
        const status = this.runtime.exports._CpChartClearHoverOverlay(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartClearHoverOverlay");
        return this;
    }

    public clearData(): this {
        const status = this.runtime.exports._CpChartClearData(this.rawHandle);
        this.runtime.checkStatus(status, "CpChartClearData");
        return this;
    }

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

    public renderFrame(frameList: FrameList, viewport: Viewport): void {
        this.buildFrame(viewport, frameList);
    }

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
            if (qStatus !== CpStatus.OK && qStatus !== CpStatus.BUFFER_TOO_SMALL) {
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

    public attachInteractiveCanvas(
        canvas: HTMLCanvasElement,
        options: InteractiveCanvasOptions = {},
    ): InteractiveCanvasHandle {
        const renderer = this.ensureOwnedRenderer();
        const enableHover = options.enableHover ?? true;
        const enableLegendToggle = options.enableLegendToggle ?? true;
        let currentViewport: Viewport = { width: 800, height: 450 };
        let disposed = false;

        const rerender = () => {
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

        const onPointerMove = (evt: PointerEvent) => {
            if (!enableHover || disposed || this.handle === 0) {
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const cursor: ScreenPoint = {
                x: evt.clientX - rect.left,
                y: evt.clientY - rect.top,
            };
            const readoutText = options.formatHoverReadout?.(cursor);
            this.setHoverOverlay({
                active: true,
                cursorPos: cursor,
                readoutText,
            });
            rerender();
        };

        const onPointerLeave = () => {
            if (!enableHover || disposed || this.handle === 0) {
                return;
            }
            this.clearHoverOverlay();
            rerender();
        };

        const onClick = (evt: MouseEvent) => {
            if (!enableLegendToggle || !options.onLegendClick || disposed || this.handle === 0) {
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
                    options.onLegendClick(item.seriesIdx, !item.visible);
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
            canvas.addEventListener("pointermove", onPointerMove);
            canvas.addEventListener("pointerleave", onPointerLeave);
        }
        if (enableLegendToggle && options.onLegendClick) {
            canvas.addEventListener("click", onClick);
        }

        rerender();

        const dispose = () => {
            if (disposed) {
                return;
            }
            disposed = true;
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

    public destroy(): void {
        if (this.ownedFrameList !== null) {
            this.ownedFrameList.destroy();
            this.ownedFrameList = null;
        }
        this.ownedRenderer = null;
        if (this.handle !== 0) {
            this.runtime.exports._CpChartDestroy(this.handle);
            this.handle = 0;
        }
    }

    public dispose(): void {
        this.destroy();
    }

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
