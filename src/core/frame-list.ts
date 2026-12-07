/**
 * @file src/core/frame-list.ts
 * @description Wrapper around the native C++23 compiled `FrameList` binary draw command stream.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import type { Viewport } from "../types/common.js";
import { registerNativeFinalizer, unregisterNativeFinalizer } from "./finalizer.js";
import type { ChartplusRuntime } from "./runtime.js";

export { resolveSafeViewport } from "./runtime.js";

/**
 * Zero-copy linear-memory pointers and counts for a compiled `FrameList`.
 */
export interface FrameBufferView {
    readonly commandsPtr: number;
    readonly commandCount: number;
    readonly pointArenaPtr: number;
    readonly pointCount: number;
    readonly textArenaPtr: number;
    readonly textByteLength: number;
    readonly frameIndex: number;
}

/**
 * Reusable native container holding compiled 2D/3D draw commands, vertex buffers,
 * and UTF-8 text arenas emitted by `ChartBase.buildFrame()`.
 */
export class FrameList implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    /** Allocates a native `FrameList` initialized for `initialViewport`. */
    public constructor(
        runtime: ChartplusRuntime,
        initialViewport: Viewport = { width: 800, height: 450 },
    ) {
        this.runtime = runtime;
        const vp = runtime.resolveViewport(initialViewport);
        const handle = runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpFrameListCreate(vpPtr, outPtr);
            runtime.checkStatus(status, "CpFrameListCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        this.handle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpFrameListDestroy(handle);
        });
    }

    /** Returns the live native WASM handle, throwing if already destroyed. */
    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("FrameList has already been destroyed.");
        }
        return this.handle;
    }

    /** Pre-allocates internal command, vertex, and text capacities to avoid mid-frame growth. */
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

    /** Clears compiled commands and updates the target viewport for the next frame. */
    public reset(viewport: Viewport): this {
        const vp = this.runtime.resolveViewport(viewport);
        this.runtime.withScratch((arena) => {
            const vpPtr = arena.writeViewport(vp);
            const status = this.runtime.exports._CpFrameListReset(this.rawHandle, vpPtr);
            this.runtime.checkStatus(status, "CpFrameListReset");
        });
        return this;
    }

    /** Reads linear-memory pointers and element counts for zero-copy rendering. */
    public getBufferView(): FrameBufferView {
        const rt = this.runtime;
        const h = this.rawHandle;
        return rt.withScratch((arena) => {
            const slots = arena.alloc(24, 4);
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

            const u32 = rt.exports.HEAPU32;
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

    /** Byte size of a single `CpDrawCommand` entry in WASM linear memory. */
    public get commandStrideBytes(): number {
        return this.runtime.layout[LayoutIdx.SIZE_DRAW_COMMAND]!;
    }

    /** Deterministically frees the native `FrameList` handle. */
    public destroy(): void {
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpFrameListDestroy(this.handle);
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
}
