/**
 * @file src/abi/scratch-arena.ts
 * @description Bump-allocated, auto-shrinking WebAssembly scratch arena for zero-GC
 *              FFI marshaling of transient structs, strings, and typed numeric arrays.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { ChartplusWasmExports } from "./exports.js";
import type { Point2DInput, ResolvedViewport, ScreenPoint } from "../types/common.js";

const DEFAULT_SCRATCH_BYTES = 64 * 1024;
const MAX_RETAINED_SCRATCH_BYTES = 256 * 1024;
const MAX_SINGLE_SCRATCH_BYTES = 256 * 1024 * 1024;

/**
 * Reusable bump allocator backed by WASM linear memory (`_malloc` / `_free`).
 *
 * @remarks
 * Supports nested scopes via `saveOffset()` / `restoreOffset()` and automatically
 * shrinks oversized transient buffers (e.g., 1M-point uploads) back to 64 KiB
 * once the outermost scope unwinds.
 */
export class ScratchArena {
    private readonly exports: ChartplusWasmExports;
    private basePtr: number;
    private capacity: number;
    private offset = 0;
    private retiredPtrs: number[] = [];
    private disposed = false;

    /**
     * Allocates a new scratch arena with the specified initial byte capacity.
     *
     * @param exports - Active WebAssembly module exports.
     * @param initialBytes - Initial capacity in bytes (default: 65,536).
     */
    public constructor(exports: ChartplusWasmExports, initialBytes = DEFAULT_SCRATCH_BYTES) {
        this.exports = exports;
        this.capacity = initialBytes;
        this.basePtr = exports._malloc(initialBytes);
        if (this.basePtr === 0) {
            throw new Error("Failed to allocate Wasm scratch arena.");
        }
    }

    /** Returns the current bump offset so nested scopes can unwind safely. */
    public saveOffset(): number {
        return this.offset;
    }

    /**
     * Restores the bump offset to `savedOffset`, freeing retired growth buffers
     * and shrinking oversized buffers back to 64 KiB when returning to offset `0`.
     */
    public restoreOffset(savedOffset: number): void {
        this.offset = savedOffset;
        if (savedOffset === 0) {
            if (this.retiredPtrs.length > 0) {
                for (let i = 0; i < this.retiredPtrs.length; ++i) {
                    this.exports._free(this.retiredPtrs[i]!);
                }
                this.retiredPtrs = [];
            }
            if (this.capacity > MAX_RETAINED_SCRATCH_BYTES && this.basePtr !== 0) {
                this.exports._free(this.basePtr);
                this.basePtr = this.exports._malloc(DEFAULT_SCRATCH_BYTES);
                this.capacity = this.basePtr !== 0 ? DEFAULT_SCRATCH_BYTES : 0;
            }
        }
    }

    /**
     * Allocates `bytes` aligned to `alignment` (power of two) within the scratch buffer.
     *
     * @param bytes - Number of bytes to reserve.
     * @param alignment - Byte alignment (default: `8`).
     * @returns Pointer offset inside WebAssembly linear memory.
     */
    public alloc(bytes: number, alignment = 8): number {
        if (this.disposed) {
            throw new Error("Cannot allocate from a disposed Wasm scratch arena.");
        }
        if (!Number.isFinite(bytes) || bytes < 0 || bytes > MAX_SINGLE_SCRATCH_BYTES) {
            throw new RangeError(`Invalid Wasm scratch allocation size: ${String(bytes)}`);
        }
        if (alignment < 1 || (alignment & (alignment - 1)) !== 0) {
            throw new RangeError(`Invalid Wasm scratch alignment: ${String(alignment)}`);
        }
        const size = Math.max(Math.trunc(bytes), 1);
        let aligned = (this.offset + (alignment - 1)) & ~(alignment - 1);
        if (aligned + size > this.capacity || this.basePtr === 0) {
            const nextCap = Math.max(this.capacity * 2, aligned + size + 4096);
            if (nextCap > 0x7fffffff) {
                throw new RangeError(`Wasm scratch allocation overflow: ${nextCap} bytes.`);
            }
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

    /** Allocates and zero-initializes `bytes` aligned to `alignment`. */
    public zero(bytes: number, alignment = 8): number {
        const ptr = this.alloc(bytes, alignment);
        this.exports.HEAPU8.fill(0, ptr, ptr + bytes);
        return ptr;
    }

    /** Encodes a JavaScript string as NUL-terminated UTF-8 in scratch memory. */
    public writeUtf8(text: string): number {
        const maxBytes = this.exports.lengthBytesUTF8(text) + 1;
        const ptr = this.alloc(maxBytes, 1);
        this.exports.stringToUTF8(text, ptr, maxBytes);
        return ptr;
    }

    /** Writes a `const char*[]` array of UTF-8 strings safely across WASM memory growth. */
    public writeStringArray(strings: readonly string[]): number {
        const ptrArray = this.alloc(Math.max(strings.length * 4, 4), 4);
        const sPtrs: number[] = new Array<number>(strings.length);
        for (let i = 0; i < strings.length; ++i) {
            sPtrs[i] = this.writeUtf8(strings[i]!);
        }
        // Acquire HEAPU32 strictly AFTER all writeUtf8 allocations so memory.grow cannot detach it.
        const u32 = this.exports.HEAPU32;
        const base = ptrArray >> 2;
        for (let i = 0; i < strings.length; ++i) {
            u32[base + i] = sPtrs[i]!;
        }
        return ptrArray;
    }

    /** Copies a `Float64Array` or `number[]` into 8-byte aligned scratch memory. */
    public writeFloat64Array(
        values: readonly number[] | Float64Array,
    ): { ptr: number; count: number } {
        const count = values.length;
        if (count === 0) {
            return { ptr: 0, count: 0 };
        }
        const ptr = this.alloc(count * 8, 8);
        const f64 = this.exports.HEAPF64;
        if (values instanceof Float64Array) {
            f64.set(values, ptr >> 3);
        } else {
            const base = ptr >> 3;
            for (let i = 0; i < count; ++i) {
                f64[base + i] = values[i]!;
            }
        }
        return { ptr, count };
    }

    /** Marshals interleaved `Float64Array` or `DataPoint2D[]` into `CpDataPoint2D[]`. */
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

    /** Writes a single `{ x, y }` pair (`CpDataPoint2D` / `CpScreenPoint`). */
    public writePoint2D(pt: ScreenPoint): number {
        const ptr = this.alloc(16, 8);
        const f64 = this.exports.HEAPF64;
        const base = ptr >> 3;
        f64[base] = pt.x;
        f64[base + 1] = pt.y;
        return ptr;
    }

    /** Writes a resolved `CpViewport` struct (6 `f64` fields, 48 bytes). */
    public writeViewport(vp: ResolvedViewport): number {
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

    /** Resets the arena offset to `0` and releases any retired growth chunks. */
    public reset(): void {
        this.restoreOffset(0);
    }

    /** Frees all native WASM scratch memory owned by this arena. */
    public dispose(): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.reset();
        if (this.basePtr !== 0) {
            this.exports._free(this.basePtr);
            this.basePtr = 0;
            this.capacity = 0;
        }
    }
}
