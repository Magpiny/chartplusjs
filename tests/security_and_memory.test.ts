/**
 * @file tests/security_and_memory.test.ts
 * @description Security, memory-leak, lifecycle safety, and data-integrity regression tests
 *              for ChartplusJS v0.2.4.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import {
    CalendarHeatmapChart,
    FrameList,
    LineChart,
    RingBuffer,
    SankeyChart,
    ScratchArena,
    SpscTelemetryQueue,
    TreemapChart,
    WindRoseChart,
    computeSeriesStats,
    loadChartplus,
} from "../src/index.js";

describe("ChartplusJS Security, Memory Safety & Data Integrity (v0.2.4)", () => {
    it("enforces ScratchArena bounds, alignment, shrinking, and use-after-dispose guards", async () => {
        using runtime = await loadChartplus();
        const arena = new ScratchArena(runtime.exports);

        expect(() => arena.alloc(-1)).toThrow(RangeError);
        expect(() => arena.alloc(Number.NaN)).toThrow(RangeError);
        expect(() => arena.alloc(Number.POSITIVE_INFINITY)).toThrow(RangeError);
        expect(() => arena.alloc(300 * 1024 * 1024)).toThrow(RangeError);
        expect(() => arena.alloc(16, 3)).toThrow(RangeError);
        expect(() => arena.alloc(16, 0)).toThrow(RangeError);

        // Oversized transient allocation (> 256 KiB) must unwind and shrink back cleanly
        const saved = arena.saveOffset();
        const bigPtr = arena.alloc(512 * 1024, 8);
        expect(bigPtr).toBeGreaterThan(0);
        arena.restoreOffset(saved);
        expect(arena.saveOffset()).toBe(0);

        // Dispose is idempotent and blocks subsequent allocations
        arena.dispose();
        arena.dispose();
        expect(() => arena.alloc(16)).toThrow(/disposed/i);
    });

    it("prevents double-free and use-after-destroy across native handles", async () => {
        const runtime = await loadChartplus();
        const chart = new LineChart(runtime, { title: "Lifecycle" });
        chart.addSeries({ name: "S1" }, [
            { x: 0, y: 1 },
            { x: 1, y: 2 },
        ]);
        chart.destroy();
        chart.destroy(); // idempotent
        expect(() => chart.buildFrame({ width: 400, height: 300 })).toThrow(/destroyed/i);

        const fl = new FrameList(runtime, { width: 400, height: 300 });
        fl.destroy();
        fl.destroy();
        expect(() => fl.getBufferView()).toThrow(/destroyed/i);

        const q = new SpscTelemetryQueue(runtime, 16);
        q.destroy();
        q.destroy();
        expect(() => q.tryPush(1, 2)).toThrow(/destroyed/i);

        const rb = new RingBuffer(runtime, 16);
        rb.destroy();
        rb.destroy();
        expect(() => rb.tryPush(1, 2)).toThrow(/destroyed/i);

        runtime.destroy();
        runtime.destroy();
        expect(() => runtime.withScratch(() => 1)).toThrow(/destroyed/i);
    });

    it("has zero WASM heap growth across 200 chart create/render/export/destroy cycles", async () => {
        using runtime = await loadChartplus();
        const vp = { width: 640, height: 360 };
        const pts = new Float64Array(400);
        for (let i = 0; i < 200; ++i) {
            pts[i * 2] = i;
            pts[i * 2 + 1] = Math.sin(i * 0.1) * 20;
        }

        // Warm up allocator pools
        for (let i = 0; i < 10; ++i) {
            using c = new LineChart(runtime, { title: "Warmup" });
            c.addSeries({ name: "W" }, pts);
            c.buildFrame(vp);
        }
        const baselineHeapBytes = runtime.exports.HEAPU8.byteLength;

        for (let i = 0; i < 200; ++i) {
            using c = new LineChart(runtime, { title: `Cycle ${i}` });
            c.addSeries({ name: "S" }, pts);
            const frame = c.buildFrame(vp);
            expect(frame.getBufferView().commandCount).toBeGreaterThan(5);

            using tm = new TreemapChart(runtime, { title: "T" });
            tm.setNodes([
                { id: "r", label: "Root" },
                { id: "a", parentId: "r", label: "A", value: 30 },
                { id: "b", parentId: "r", label: "B", value: 70 },
            ]);
            tm.buildFrame(vp);
        }

        const afterHeapBytes = runtime.exports.HEAPU8.byteLength;
        expect(afterHeapBytes).toBe(baselineHeapBytes);
    });

    it("preserves exact Float64 telemetry data with zero corruption across SPSC & RingBuffer", async () => {
        using runtime = await loadChartplus();
        const N = 512;
        using queue = new SpscTelemetryQueue(runtime, N + 1);
        using ring = new RingBuffer(runtime, N);

        for (let i = 0; i < N; ++i) {
            const x = i * 0.125;
            const y = Math.sin(i * 0.05) * 1000.25 - 42.5;
            expect(queue.tryPush(x, y)).toBe(true);
            expect(ring.tryPush(x, y)).toBe(true);
        }

        const drained = new Float64Array(N * 2);
        const drainedCount = queue.drainInto(drained);
        expect(drainedCount).toBe(N);

        const snap = ring.copySnapshot();
        expect(snap.length).toBe(N * 2);

        for (let i = 0; i < N; ++i) {
            const expectedX = i * 0.125;
            const expectedY = Math.sin(i * 0.05) * 1000.25 - 42.5;
            expect(drained[i * 2]).toBe(expectedX);
            expect(drained[i * 2 + 1]).toBe(expectedY);
            expect(snap[i * 2]).toBe(expectedX);
            expect(snap[i * 2 + 1]).toBe(expectedY);
        }

        const stats = computeSeriesStats(runtime, drained);
        expect(stats.count).toBe(N);
        expect(Number.isFinite(stats.meanY)).toBe(true);
        expect(Number.isFinite(stats.stdDevY)).toBe(true);
    });

    it("rejects malformed/corrupt inputs and escapes SVG XML/script payloads", async () => {
        using runtime = await loadChartplus();
        const vp = { width: 640, height: 360 };

        // XSS / XML injection payload in title & series name must be escaped in SVG output
        using xssChart = new LineChart(runtime, {
            title: '<script>alert("xss")</script> & "quotes"',
        });
        xssChart.addSeries({ name: '<img src=x onerror=alert(1)>' }, [
            { x: 0, y: 1 },
            { x: 1, y: 2 },
        ]);
        const svg = xssChart.exportSvg(vp);
        expect(svg).toContain("<svg");
        expect(svg).not.toContain("<script>");
        expect(svg).not.toContain("<img ");
        expect(svg).toContain("&lt;script&gt;");

        // Non-finite data rejection
        using line = new LineChart(runtime);
        expect(() =>
            line.addSeries({ name: "Bad" }, [
                { x: 0, y: Number.NaN },
                { x: 1, y: 2 },
            ]),
        ).toThrow();
        expect(() =>
            line.addSeries({ name: "Inf" }, [
                { x: 0, y: Number.POSITIVE_INFINITY },
                { x: 1, y: 2 },
            ]),
        ).toThrow();

        // Domain-specific invalid input guards
        using wr = new WindRoseChart(runtime, undefined, 4);
        expect(() => wr.addBand("Neg", [1, -1, 2, 3])).toThrow();

        using sk = new SankeyChart(runtime);
        sk.addNode({ id: "a" });
        expect(() => sk.addLink({ sourceId: "a", targetId: "a", value: 5 })).toThrow();

        using tm = new TreemapChart(runtime);
        expect(() => tm.addNode({ id: "bad", value: -10 })).toThrow();

        using cal = new CalendarHeatmapChart(runtime);
        expect(() => cal.addSample({ year: 2025, month: 2, day: 29, value: 1 })).toThrow();
    });
});
