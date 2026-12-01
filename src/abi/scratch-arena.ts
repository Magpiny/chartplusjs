// src/abi/scratch-arena.ts
// SPDX-License-Identifier: Apache-2.0

import type { ChartplusWasmExports } from "./exports.js";
import type { Point2DInput, ResolvedViewport, ScreenPoint } from "../types/common.js";

export class ScratchArena {
    private readonly exports: ChartplusWasmExports;
    private basePtr: number;
    private capacity: number;
    private offset = 0;
    private retiredPtrs: number[] = [];

    public constructor(exports: ChartplusWasmExports, initialBytes = 65536) {
        this.exports = exports;
        this.capacity = initialBytes;
        this.basePtr = exports._malloc(initialBytes);
        if (this.basePtr === 0) {
            throw new Error("Failed to allocate Wasm scratch arena.");
        }
    }

    public saveOffset(): number {
        return this.offset;
    }

    public restoreOffset(savedOffset: number): void {
        this.offset = savedOffset;
        if (savedOffset === 0 && this.retiredPtrs.length > 0) {
            for (const stale of this.retiredPtrs) {
                this.exports._free(stale);
            }
            this.retiredPtrs = [];
        }
    }

    public alloc(bytes: number, alignment = 8): number {
        const size = Math.max(bytes, 1);
        let aligned = (this.offset + (alignment - 1)) & ~(alignment - 1);
        if (aligned + size > this.capacity) {
            const nextCap = Math.max(this.capacity * 2, aligned + size + 4096);
            const nextPtr = this.exports._malloc(nextCap);
            if (nextPtr === 0) {
                throw new Error(`Out of Wasm memory allocating ${nextCap} bytes.`);
            }
            if (this.offset > 0) {
                this.retiredPtrs.push(this.basePtr);
            } else if (this.basePtr !== 0) {
                this.exports._free(this.basePtr);
            }
            this.basePtr = nextPtr;
            this.capacity = nextCap;
            aligned = 0;
        }
        const ptr = this.basePtr + aligned;
        this.offset = aligned + size;
        return ptr;
    }

    public zero(bytes: number, alignment = 8): number {
        const ptr = this.alloc(bytes, alignment);
        this.exports.HEAPU8.fill(0, ptr, ptr + bytes);
        return ptr;
    }

    public writeUtf8(text: string): number {
        const maxBytes = this.exports.lengthBytesUTF8(text) + 1;
        const ptr = this.alloc(maxBytes, 1);
        this.exports.stringToUTF8(text, ptr, maxBytes);
        return ptr;
    }

    public writeStringArray(strings: readonly string[]): number {
        const ptrArray = this.alloc(Math.max(strings.length * 4, 4), 4);
        const base = ptrArray >> 2;
        for (let i = 0; i < strings.length; ++i) {
            const sPtr = this.writeUtf8(strings[i]!);
            this.exports.HEAPU32[base + i] = sPtr;
        }
        return ptrArray;
    }

    public writeFloat64Array(values: readonly number[] | Float64Array): { ptr: number; count: number } {
        const count = values.length;
        if (count === 0) {
            return { ptr: 0, count: 0 };
        }
        const ptr = this.alloc(count * 8, 8);
        if (values instanceof Float64Array) {
            this.exports.HEAPF64.set(values, ptr >> 3);
        } else {
            const f64 = this.exports.HEAPF64;
            const base = ptr >> 3;
            for (let i = 0; i < count; ++i) {
                f64[base + i] = values[i]!;
            }
        }
        return { ptr, count };
    }

    public writePoints2D(points?: Point2DInput): { ptr: number; count: number } {
        if (!points) {
            return { ptr: 0, count: 0 };
        }
        if (points instanceof Float64Array) {
            const count = Math.floor(points.length / 2);
            if (count === 0) {
                return { ptr: 0, count: 0 };
            }
            const ptr = this.alloc(count * 16, 8);
            this.exports.HEAPF64.set(points.subarray(0, count * 2), ptr >> 3);
            return { ptr, count };
        }
        const count = points.length;
        if (count === 0) {
            return { ptr: 0, count: 0 };
        }
        const ptr = this.alloc(count * 16, 8);
        const f64 = this.exports.HEAPF64;
        const base = ptr >> 3;
        for (let i = 0; i < count; ++i) {
            const pt = points[i]!;
            f64[base + i * 2] = pt.x;
            f64[base + i * 2 + 1] = pt.y;
        }
        return { ptr, count };
    }

    public writePoint2D(pt: ScreenPoint): number {
        const ptr = this.alloc(16, 8);
        const base = ptr >> 3;
        this.exports.HEAPF64[base] = pt.x;
        this.exports.HEAPF64[base + 1] = pt.y;
        return ptr;
    }

    public writeViewport(vp: ResolvedViewport): number {
        // CpViewport (48 bytes): width, height, left, right, top, bottom (6 x f64)
        const ptr = this.alloc(48, 8);
        const f64 = this.exports.HEAPF64;
        const base = ptr >> 3;
        f64[base] = vp.width;
        f64[base + 1] = vp.height;
        f64[base + 2] = vp.left;
        f64[base + 3] = vp.right;
        f64[base + 4] = vp.top;
        f64[base + 5] = vp.bottom;
        return ptr;
    }

    public reset(): void {
        this.restoreOffset(0);
    }

    public dispose(): void {
        this.reset();
        if (this.basePtr !== 0) {
            this.exports._free(this.basePtr);
            this.basePtr = 0;
        }
    }
}
