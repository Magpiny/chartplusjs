# Telemetry Queues, Decimation & Math API

## `SpscTelemetryQueue`

Wait-free Single-Producer Single-Consumer circular telemetry queue (`chartplus::ds::SpscTelemetryQueue`, `implements Disposable`).

```ts
const queue = new SpscTelemetryQueue(runtime, 16_384);
```

| Member | Signature | Description |
| :--- | :--- | :--- |
| `tryPush` | `(x: number, y: number) => boolean` or `(pt: DataPoint2D) => boolean` | Enqueues one validated finite sample (`false` if full). |
| `pushBatch` | `(points: Point2DInput) => number` | Enqueues sequential samples until full; returns count pushed. |
| `tryPop` | `() => DataPoint2D \| null` | Pops oldest sample (`null` if empty). |
| `drainInto` | `(target: Float64Array, maxCount?: number) => number` | Bulk-drains up to `maxCount` `[x, y]` pairs into `target`; returns pair count. |
| `readAvailable` / `availableToRead` | `number` | Approximate queued sample count ready to read. |
| `writeAvailable` | `number` | Approximate remaining write slots. |
| `reset()` | `() => void` | Resets read/write cursors without freeing backing storage. |
| `dispose()` / `destroy()` | `() => void` | Frees native ring storage. |

---

## `RingBuffer` (`TelemetryRingBuffer`)

Bounded circular sample buffer (`chartplus::ds::RingBuffer<DataPoint2D>`, `implements Disposable`) with configurable overflow behavior (`CpOverflowPolicy.OVERWRITE_OLDEST` or `CpOverflowPolicy.REJECT_NEW`).

```ts
import { CpOverflowPolicy, RingBuffer } from "chartplusjs";

const ring = new RingBuffer(runtime, 4096, CpOverflowPolicy.OVERWRITE_OLDEST);
ring.tryPush(1.0, 42.5);
const chronologicalXy: Float64Array = ring.copySnapshot();
```

| Member | Signature | Description |
| :--- | :--- | :--- |
| `tryPush` | `(x: number, y: number) => boolean` or `(pt: DataPoint2D) => boolean` | Inserts a finite sample according to `policy`. |
| `copySnapshot()` | `() => Float64Array` | Copies active samples oldest-to-newest as interleaved `[x0, y0, ...]`. |
| `size` | `number` | Current stored sample count. |
| `capacity` | `number` | Maximum sample capacity. |
| `clear()` | `() => void` | Clears logical contents without freeing memory. |
| `dispose()` / `destroy()` | `() => void` | Frees native buffer. |

---

## C++23 Downsampling & Summary Statistics

### `decimateLttb(runtime, points, targetCount): Float64Array`
Downsamples `points` (`Point2DInput`) to `targetCount` (`>= 3`) points using **Largest-Triangle-Three-Buckets**, preserving visual shape and endpoints. Returns an interleaved `Float64Array` (`length === written * 2`).

### `decimateMinMax(runtime, points, bucketCount): Float64Array`
Partitions `points` into `bucketCount` horizontal buckets and preserves exact vertical minimum and maximum extrema in each bucket so transient spikes are never lost.

### `computeSeriesStats(runtime, points): SeriesSummaryStats`
Computes single-pass Welford summary statistics in $O(N)$ time:

```ts
export interface SeriesSummaryStats {
    count: number;
    minY: number;
    maxY: number;
    meanY: number;
    varianceY: number;
    stdDevY: number;
}
```
