// src/core/frame-list.ts
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import type { Viewport } from "../types/common.js";
import type { ChartplusRuntime } from "./runtime.js";

export interface FrameBufferView {
    commandsPtr: number;
    commandCount: number;
    pointArenaPtr: number;
    pointCount: number;
    textArenaPtr: number;
    textByteLength: number;
    frameIndex: number;
}

export class FrameList implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    public constructor(
        runtime: ChartplusRuntime,
        initialViewport: Viewport = { width: 800, height: 450 },
    ) {
        this.runtime = runtime;
        const vp = runtime.resolveViewport(initialViewport);
        this.handle = runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpFrameListCreate(vpPtr, outPtr);
            runtime.checkStatus(status, "CpFrameListCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
    }

    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("FrameList has already been destroyed.");
        }
        return this.handle;
    }

    public reserve(commandCapacity: number, pointCapacity: number, textCapacity: number): this {
        const status = this.runtime.exports._CpFrameListReserve(
            this.rawHandle,
            commandCapacity,
            pointCapacity,
            textCapacity,
        );
        this.runtime.checkStatus(status, "CpFrameListReserve");
        return this;
    }

    public reset(viewport: Viewport): this {
        const vp = this.runtime.resolveViewport(viewport);
        this.runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const status = this.runtime.exports._CpFrameListReset(this.rawHandle, vpPtr);
            this.runtime.checkStatus(status, "CpFrameListReset");
        });
        return this;
    }

    public getBufferView(): FrameBufferView {
        const rt = this.runtime;
        const h = this.rawHandle;
        return rt.withScratch((arena) => {
            const slots = arena.alloc(24, 4);
            const u32 = rt.exports.HEAPU32;
            const base = slots >> 2;

            rt.checkStatus(
                rt.exports._CpFrameListGetCommands(h, slots, slots + 4),
                "CpFrameListGetCommands",
            );
            rt.checkStatus(
                rt.exports._CpFrameListGetPointArena(h, slots + 8, slots + 12),
                "CpFrameListGetPointArena",
            );
            rt.checkStatus(
                rt.exports._CpFrameListGetTextArena(h, slots + 16, slots + 20),
                "CpFrameListGetTextArena",
            );

            const rawIdx = rt.exports._CpFrameListGetFrameIndex(h);
            return {
                commandsPtr: u32[base]!,
                commandCount: u32[base + 1]!,
                pointArenaPtr: u32[base + 2]!,
                pointCount: u32[base + 3]!,
                textArenaPtr: u32[base + 4]!,
                textByteLength: u32[base + 5]!,
                frameIndex: typeof rawIdx === "bigint" ? Number(rawIdx) : rawIdx,
            };
        });
    }

    public get commandStrideBytes(): number {
        return this.runtime.layout[LayoutIdx.SIZE_DRAW_COMMAND]!;
    }

    public destroy(): void {
        if (this.handle !== 0) {
            this.runtime.exports._CpFrameListDestroy(this.handle);
            this.handle = 0;
        }
    }

    public dispose(): void {
        this.destroy();
    }

    public [Symbol.dispose](): void {
        this.destroy();
    }
}
