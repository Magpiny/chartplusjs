// tests/abi_layout.test.ts
// SPDX-License-Identifier: Apache-2.0

import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import {
    BarChart,
    CandlestickChart,
    ColumnChart,
    ComboChart,
    CpCandleStyle,
    CpCategoricalStackMode,
    CpChartType,
    CpHeatmapPalette,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpLineSeriesMode,
    CpRenderDimension,
    CpThemePreset,
    FrameList,
    HeatmapChart,
    HistogramChart,
    LayoutIdx,
    LineChart,
    LiveTelemetryChart,
    PieChart,
    RingBuffer,
    ScatterChart,
    SpscTelemetryQueue,
    computeSeriesStats,
    decimateLttb,
    decimateMinMax,
    loadChartplus,
} from "../src/index.js";

describe("ChartplusJS WebAssembly C ABI & Engine Integration", () => {
    it("loads both built ESM (dist/index.js) and CJS (dist/index.cjs) bundles", async () => {
        const esm = await import("../dist/index.js");
        expect(typeof esm.loadChartplus).toBe("function");
        using esmRt = await esm.loadChartplus();
        expect(esmRt.layout.length).toBe(190);

        const require = createRequire(import.meta.url);
        const cjs = require("../dist/index.cjs") as {
            loadChartplus: typeof loadChartplus;
        };
        expect(typeof cjs.loadChartplus).toBe("function");
        using cjsRt = await cjs.loadChartplus();
        expect(cjsRt.layout.length).toBe(190);
    });

    it("verifies C++23 ABI struct layout table matches TypeScript LayoutIdx constants", async () => {
        using runtime = await loadChartplus();
        expect(runtime.abiVersion.structAbi).toBeGreaterThanOrEqual(1);
        expect(runtime.versionString).toMatch(/^\d+\.\d+\.\d+$/);

        const margins = runtime.getDefaultMargins();
        expect(margins).toEqual({ left: 56, right: 20, top: 24, bottom: 40 });

        const L = runtime.layout;
        expect(L.length).toBe(190);
        expect(L[LayoutIdx.SIZE_PTR]).toBe(4);
        expect(L[LayoutIdx.SIZE_COLOR_RGBA]).toBe(4);
        expect(L[LayoutIdx.SIZE_DATA_POINT_2D]).toBe(16);
        expect(L[LayoutIdx.SIZE_VIEWPORT]).toBe(48);
        expect(L[LayoutIdx.SIZE_CHART_CONFIG]).toBeGreaterThanOrEqual(80);
        expect(L[LayoutIdx.SIZE_DRAW_COMMAND]).toBeGreaterThanOrEqual(64);
        expect(L[LayoutIdx.OFF_CMD_PAYLOAD]).toBe(8);
        expect(L[LayoutIdx.OFF_BIN_UPPER]).toBe(8);
        expect(L[LayoutIdx.OFF_BIN_COUNT]).toBe(16);
        expect(L[LayoutIdx.OFF_BIN_NORM_VAL]).toBe(24);
    });

    it("renders a multi-series LineChart with string & enum configs, hover overlay, legend, and hit-testing", async () => {
        using runtime = await loadChartplus();
        using chart = new LineChart(runtime, {
            title: "Telemetry Voltage",
            xLabel: "Time (s)",
            yLabel: "Voltage (V)",
            theme: CpThemePreset.MIDNIGHT_PRO,
            dimension: CpRenderDimension.DIM_2D,
            showLegend: true,
        });
        expect(chart.chartType).toBe(CpChartType.LINE);

        const idx = chart.addSeries(
            {
                name: "Bus A",
                mode: "area",
                dashStyle: "solid",
                decimation: "lttb",
                color: "#22d3ee",
                showMarkers: true,
            },
            new Float64Array([0, 12.1, 1, 12.4, 2, 12.2, 3, 12.5]),
        );
        expect(idx).toBe(0);

        chart.pushLiveSample(idx, 4, 12.8);
        chart.pushLiveSamples(idx, new Float64Array([5, 12.7, 6, 12.9]));
        chart.setHoverOverlay({
            active: true,
            cursorPos: { x: 240, y: 180 },
            readoutText: "Bus A: 12.5 V",
        });

        using frame = new FrameList(runtime);
        chart.renderFrame(frame, { width: 800, height: 450 });
        const buf = frame.getBufferView();
        expect(buf.commandCount).toBeGreaterThan(10);
        expect(buf.pointCount).toBeGreaterThan(0);
        expect(buf.textByteLength).toBeGreaterThan(0);

        const legend = chart.computeLegendItems({ width: 800, height: 450 });
        expect(legend).toHaveLength(1);
        expect(legend[0]!.seriesIdx).toBe(0);
        expect(legend[0]!.visible).toBe(true);

        const hit = chart.hitTest({ width: 800, height: 450 }, { x: 400, y: 225 }, 500);
        expect(hit).not.toBeNull();
        expect(hit!.seriesIdx).toBe(0);

        chart.clearHoverOverlay();
    });

    it("streams high-frequency points through SpscTelemetryQueue, RingBuffer, and LiveTelemetryChart", async () => {
        using runtime = await loadChartplus();
        using queue = new SpscTelemetryQueue(runtime, 1024);
        using chart = new LineChart(runtime, { scaleMode: "live-sliding" });

        const sIdx = chart.addSeries({ name: "10 kHz Sensor", mode: CpLineSeriesMode.LINE_ONLY });
        expect(sIdx).toBe(0);

        const payload = new Float64Array(200);
        for (let i = 0; i < 100; ++i) {
            payload[i * 2] = i * 0.1;
            payload[i * 2 + 1] = Math.sin(i * 0.1);
        }
        const pushed = queue.pushBatch(payload);
        expect(pushed).toBe(100);
        expect(queue.availableToRead).toBe(100);

        const drained = chart.drainTelemetryQueue(sIdx, queue, 256);
        expect(drained).toBe(100);
        expect(queue.availableToRead).toBe(0);

        using frame = new FrameList(runtime);
        chart.renderFrame(frame, { width: 640, height: 360 });
        expect(frame.getBufferView().commandCount).toBeGreaterThan(5);

        using ring = new RingBuffer(runtime, 4);
        for (let i = 0; i < 6; ++i) {
            expect(ring.tryPush(i, i * 2)).toBe(true);
        }
        expect(ring.size).toBe(4);
        expect(Array.from(ring.copySnapshot())).toEqual([2, 4, 3, 6, 4, 8, 5, 10]);

        using live = new LiveTelemetryChart(runtime, { title: "Live ECG" }, { name: "Lead II" }, 256);
        expect(live.pushBatch(payload)).toBe(100);
        expect(live.flushQueue(256)).toBe(100);
        expect(live.buildFrame({ width: 640, height: 360 }).getBufferView().commandCount).toBeGreaterThan(5);
    });

    it("validates Scatter, Column, Bar, Combo, Pie, Candlestick, Heatmap, Histogram, and Decimation", async () => {
        using runtime = await loadChartplus();
        const vp = { width: 800, height: 450 };

        // Scatter
        using scatter = new ScatterChart(runtime, { theme: "nordic-slate", dimension: "3d" });
        scatter.addSeries({ name: "Cloud", pointRadius: 4.5, decimation: "none" }, [
            { x: 1, y: 2 },
            { x: 3, y: 5 },
            { x: 6, y: 4 },
        ]);
        expect(scatter.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Column & Bar
        using col = new ColumnChart(runtime, { title: "Quarterly" }, { stackMode: "grouped" });
        col.setCategories(["Q1", "Q2", "Q3"]).addSeries({ name: "East", values: [10, 20, 30] });
        expect(col.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using bar = new BarChart(runtime, { title: "Throughput" }, { stackMode: CpCategoricalStackMode.STACKED });
        bar.setCategories(["LTTB", "SPSC"]).addSeries({ name: "Core", values: [42, 68] });
        expect(bar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Combo
        using combo = new ComboChart(runtime, { hasSecondaryYAxis: true });
        combo.setCategories(["Jan", "Feb"]);
        combo.addColumnSeries({ name: "Vol", values: [120, 145] });
        combo.addLineSeries({ name: "Yield", useSecondaryYAxis: true, values: [3.2, 3.8] });
        expect(combo.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Pie
        using pie = new PieChart(runtime, { dimension: "3d" }, { innerRadiusRatio: 0.45 });
        pie.setSlices([
            { label: "Equities", value: 60, exploded: true },
            { label: "Bonds", value: 40 },
        ]);
        expect(pie.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(3);

        // Candlestick
        using candle = new CandlestickChart(
            runtime,
            { dimension: CpRenderDimension.DIM_3D },
            { style: CpCandleStyle.CANDLESTICK },
        );
        candle.setSamples([
            { open: 100, high: 108, low: 98, close: 105, label: "D1" },
            { open: 105, high: 112, low: 103, close: 104, label: "D2" },
        ]);
        candle.updateLastSample({ open: 105, high: 115, low: 103, close: 114, label: "D2" });
        expect(candle.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Heatmap
        const cLow = HeatmapChart.samplePalette(runtime, CpHeatmapPalette.VIRIDIS, 0.0);
        const cHigh = HeatmapChart.samplePalette(runtime, CpHeatmapPalette.VIRIDIS, 1.0);
        expect(cLow.a).toBe(255);
        expect(cHigh.r).toBeGreaterThan(cLow.r);

        using heatmap = new HeatmapChart(runtime, {}, { palette: "viridis", showCellValues: true });
        heatmap
            .setRowLabels(["R1", "R2"])
            .setColumnLabels(["C1", "C2"])
            .setMatrix(2, 2, [1.0, 2.0, 3.0, 4.0])
            .setCellValue(0, 1, 2.5);
        expect(heatmap.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(4);

        // Histogram
        using hist = new HistogramChart(
            runtime,
            {},
            {
                binRule: CpHistogramBinRule.FIXED_COUNT,
                fixedBinCount: 4,
                normalization: CpHistogramNormalization.PROBABILITY,
            },
        );
        hist.setSamples([1, 2, 3, 4, 5, 6, 7, 8]);
        const bins = hist.getBins();
        expect(bins).toHaveLength(4);
        const totalProb = bins.reduce((acc, b) => acc + b.normalizedValue, 0);
        expect(totalProb).toBeCloseTo(1.0, 6);
        expect(hist.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Decimation & Summary Stats
        const dense = new Float64Array(400);
        for (let i = 0; i < 200; ++i) {
            dense[i * 2] = i;
            dense[i * 2 + 1] = Math.sin(i * 0.1) * 50;
        }
        expect(decimateLttb(runtime, dense, 25).length).toBe(50);
        expect(decimateMinMax(runtime, dense, 16).length).toBeGreaterThan(0);
        const stats = computeSeriesStats(runtime, dense);
        expect(stats.count).toBe(200);
        expect(stats.maxY).toBeGreaterThan(stats.minY);
    });
});
