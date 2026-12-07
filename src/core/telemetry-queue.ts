/**
 * @file src/core/telemetry-queue.ts
 * @description Lock-free C++23 SPSC telemetry queue and fixed-capacity circular `RingBuffer`
 *              wrappers with deterministic cleanup and `FinalizationRegistry` safety nets.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { LayoutIdx } from "../abi/layout-indices.js";
import { CpOverflowPolicy, CpStatus } from "../types/enums.js";
import type { DataPoint2D, Point2DInput } from "../types/common.js";
import { registerNativeFinalizer, unregisterNativeFinalizer } from "./finalizer.js";
import type { ChartplusRuntime } from "./runtime.js";

/** Lock-free Single-Producer Single-Consumer (SPSC) telemetry queue backed by C++23. */
export class SpscTelemetryQueue implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    public constructor(runtime: ChartplusRuntime, capacity = 4096) {
        this.runtime = runtime;
        const handle = runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpSpscQueueCreate(capacity, outPtr);
            runtime.checkStatus(status, "CpSpscQueueCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        this.handle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpSpscQueueDestroy(handle);
        });
    }

    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("SpscTelemetryQueue has already been destroyed.");
        }
        return this.handle;
    }

    public tryPush(x: number, y: number): boolean;
    public tryPush(point: DataPoint2D): boolean;
    public tryPush(pointOrX: DataPoint2D | number, maybeY?: number): boolean {
        const h = this.rawHandle;
        const pt: DataPoint2D =
            typeof pointOrX === "number" ? { x: pointOrX, y: maybeY! } : pointOrX;
        return this.runtime.withScratch((arena) => {
            const ptPtr = arena.writePoint2D(pt);
            const status = this.runtime.exports._CpSpscQueueTryPush(h, ptPtr);
            if (status === (CpStatus.BUFFER_FULL as number)) {
                return false;
            }
            this.runtime.checkStatus(status, "CpSpscQueueTryPush");
            return true;
        });
    }

    /** Enqueues as many samples from `points` as fit; returns the number pushed. */
    public pushBatch(points: Point2DInput): number {
        let pushed = 0;
        if (points instanceof Float64Array) {
            const count = Math.floor(points.length / 2);
            for (let i = 0; i < count; ++i) {
                if (!this.tryPush(points[i * 2]!, points[i * 2 + 1]!)) {
                    break;
                }
                pushed++;
            }
            return pushed;
        }
        for (let i = 0; i < points.length; ++i) {
            const pt = points[i]!;
            if (!this.tryPush(pt.x, pt.y)) {
                break;
            }
            pushed++;
        }
        return pushed;
    }

    public tryPop(): DataPoint2D | null {
        const h = this.rawHandle;
        return this.runtime.withScratch((arena) => {
            const outPtr = arena.alloc(this.runtime.layout[LayoutIdx.SIZE_DATA_POINT_2D]!, 8);
            const status = this.runtime.exports._CpSpscQueueTryPop(h, outPtr);
            if (status === (CpStatus.BUFFER_EMPTY as number)) {
                return null;
            }
            this.runtime.checkStatus(status, "CpSpscQueueTryPop");
            const base = outPtr >> 3;
            return {
                x: this.runtime.exports.HEAPF64[base]!,
                y: this.runtime.exports.HEAPF64[base + 1]!,
            };
        });
    }

    public drainInto(target: Float64Array, maxCount: number = target.length >> 1): number {
        const h = this.rawHandle;
        const capacityPairs = Math.min(maxCount, target.length >> 1);
        if (capacityPairs <= 0) {
            return 0;
        }
        return this.runtime.withScratch((arena) => {
            const bufPtr = arena.alloc(capacityPairs * 16, 8);
            const countPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpSpscQueueDrainTo(
                h,
                bufPtr,
                capacityPairs,
                countPtr,
            );
            this.runtime.checkStatus(status, "CpSpscQueueDrainTo");

            const drained = this.runtime.exports.HEAPU32[countPtr >> 2]!;
            if (drained > 0) {
                const srcBase = bufPtr >> 3;
                target.set(
                    this.runtime.exports.HEAPF64.subarray(srcBase, srcBase + drained * 2),
                );
            }
            return drained;
        });
    }

    public get readAvailable(): number {
        return this.runtime.exports._CpSpscQueueReadAvailable(this.rawHandle);
    }

    public get availableToRead(): number {
        return this.readAvailable;
    }

    public get writeAvailable(): number {
        return this.runtime.exports._CpSpscQueueWriteAvailable(this.rawHandle);
    }

    public reset(): void {
        this.runtime.exports._CpSpscQueueReset(this.rawHandle);
    }

    public destroy(): void {
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpSpscQueueDestroy(this.handle);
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

/** Fixed-capacity circular sample buffer backed by C++23 `RingBuffer<DataPoint2D>`. */
export class RingBuffer implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    public constructor(
        runtime: ChartplusRuntime,
        capacity: number,
        policy: CpOverflowPolicy = CpOverflowPolicy.OVERWRITE_OLDEST,
    ) {
        this.runtime = runtime;
        const handle = runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpRingBufferCreate(capacity, policy, outPtr);
            runtime.checkStatus(status, "CpRingBufferCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        this.handle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpRingBufferDestroy(handle);
        });
    }

    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("RingBuffer has already been destroyed.");
        }
        return this.handle;
    }

    public tryPush(x: number, y: number): boolean;
    public tryPush(point: DataPoint2D): boolean;
    public tryPush(pointOrX: DataPoint2D | number, maybeY?: number): boolean {
        const h = this.rawHandle;
        const pt: DataPoint2D =
            typeof pointOrX === "number" ? { x: pointOrX, y: maybeY! } : pointOrX;
        return this.runtime.withScratch((arena) => {
            const ptPtr = arena.writePoint2D(pt);
            const status = this.runtime.exports._CpRingBufferTryPush(h, ptPtr);
            if (status === (CpStatus.BUFFER_FULL as number)) {
                return false;
            }
            this.runtime.checkStatus(status, "CpRingBufferTryPush");
            return true;
        });
    }

    public copySnapshot(): Float64Array {
        const h = this.rawHandle;
        const count = this.size;
        if (count === 0) {
            return new Float64Array(0);
        }
        return this.runtime.withScratch((arena) => {
            const destPtr = arena.alloc(count * 16, 8);
            const writtenPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpRingBufferCopySnapshotTo(
                h,
                destPtr,
                count,
                writtenPtr,
            );
            this.runtime.checkStatus(status, "CpRingBufferCopySnapshotTo");
            const written = this.runtime.exports.HEAPU32[writtenPtr >> 2]!;
            const base = destPtr >> 3;
            return this.runtime.exports.HEAPF64.slice(base, base + written * 2);
        });
    }

    public get size(): number {
        return this.runtime.exports._CpRingBufferSize(this.rawHandle);
    }

    public get capacity(): number {
        return this.runtime.exports._CpRingBufferCapacity(this.rawHandle);
    }

    public clear(): void {
        this.runtime.exports._CpRingBufferClear(this.rawHandle);
    }

    public destroy(): void {
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpRingBufferDestroy(this.handle);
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

export { RingBuffer as TelemetryRingBuffer };
