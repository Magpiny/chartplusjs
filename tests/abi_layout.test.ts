/**
 * @file tests/abi_layout.test.ts
 * @description Integration test suite verifying the 220-entry wasm32 C ABI layout table,
 *              all 33 chart classes, `CompositeChart`, telemetry queues, decimation,
 *              and native C++23 SVG, PNG, and PDF export.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import {
    BarChart,
    BoxWhiskerChart,
    BubbleChart,
    CalendarHeatmapChart,
    CandlestickChart,
    ColumnChart,
    ComboChart,
    CompositeChart,
    ContourChart,
    CpAbiFeatureFlag,
    CpCalendarColorRamp,
    CpCandleStyle,
    CpCategoricalStackMode,
    CpChartType,
    CpCompositeYAxis,
    CpContourRenderMode,
    CpHeatmapPalette,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpLineSeriesMode,
    CpRenderDimension,
    CpSankeyLinkColorMode,
    CpSmithInputMode,
    CpThemePreset,
    CpWaterfallStepKind,
    ErrorBarChart,
    FrameList,
    FunnelChart,
    GanttChart,
    HeatmapChart,
    HeikinAshiChart,
    HistogramChart,
    HorizonChart,
    KagiChart,
    LineChart,
    LiveTelemetryChart,
    PdfDocument,
    PieChart,
    PolarChart,
    RadarChart,
    RenkoChart,
    RingBuffer,
    SankeyChart,
    ScatterChart,
    SmithChart,
    SpscTelemetryQueue,
    SunburstChart,
    TreemapChart,
    ViolinChart,
    VolumeProfileChart,
    WaterfallChart,
    WindRoseChart,
    computeSeriesStats,
    decimateLttb,
    decimateMinMax,
    exportFrameToPdf,
    exportFrameToPng,
    exportFrameToSvg,
    loadChartplus,
} from "../src/index.js";
import { LayoutIdx } from "../src/abi/layout-indices.js";

describe("ChartplusJS WebAssembly C ABI & Engine Integration (v0.2.4)", () => {
    it("loads both built ESM (dist/index.js) and CJS (dist/index.cjs) bundles", async () => {
        const esm = await import("../dist/index.js");
        expect(typeof esm.loadChartplus).toBe("function");
        using esmRt = await esm.loadChartplus();
        expect(esmRt.layout.length).toBe(220);

        const require = createRequire(import.meta.url);
        const cjs = require("../dist/index.cjs") as {
            loadChartplus: typeof loadChartplus;
        };
        expect(typeof cjs.loadChartplus).toBe("function");
        using cjsRt = await cjs.loadChartplus();
        expect(cjsRt.layout.length).toBe(220);
    });

    it("verifies C++23 ABI struct layout table matches TypeScript LayoutIdx constants", async () => {
        using runtime = await loadChartplus();
        expect(runtime.abiVersion.major).toBe(0);
        expect(runtime.abiVersion.minor).toBe(2);
        expect(runtime.abiVersion.patch).toBe(4);
        expect(runtime.abiVersion.structAbi).toBeGreaterThanOrEqual(1);
        expect(runtime.versionString).toBe("0.2.4");

        expect(runtime.checkAbiCompatibility(0, 2, 1)).toBe(true);
        expect(runtime.checkAbiCompatibility(0, 1, 1)).toBe(true);
        expect(runtime.checkAbiCompatibility(0, 99, 1)).toBe(false);
        expect(runtime.checkAbiCompatibility(99, 0, 1)).toBe(false);

        const caps = runtime.getAbiCapabilities();
        expect(caps.chartTypeCount).toBe(31);
        expect(caps.pointerWidthBytes).toBe(4);
        expect((caps.featureFlags & CpAbiFeatureFlag.LEGEND_TOGGLE) !== 0).toBe(true);
        expect((caps.featureFlags & CpAbiFeatureFlag.SVG_EXPORT) !== 0).toBe(true);
        expect(caps.maxStringBytes).toBeGreaterThan(0);
        expect(caps.maxElementCount).toBeGreaterThan(0);

        const margins = runtime.getDefaultMargins();
        expect(margins).toEqual({ left: 56, right: 20, top: 24, bottom: 40 });

        const L = runtime.layout;
        expect(L.length).toBe(220);
        expect(L[LayoutIdx.SIZE_PTR]).toBe(4);
        expect(L[LayoutIdx.SIZE_COLOR_RGBA]).toBe(4);
        expect(L[LayoutIdx.SIZE_DATA_POINT_2D]).toBe(16);
        expect(L[LayoutIdx.SIZE_VIEWPORT]).toBe(48);
        expect(L[LayoutIdx.SIZE_CHART_CONFIG]).toBeGreaterThanOrEqual(80);
        expect(L[LayoutIdx.SIZE_DRAW_COMMAND]).toBeGreaterThanOrEqual(64);
        expect(L[LayoutIdx.OFF_CMD_PAYLOAD]).toBe(8);
        expect(L[LayoutIdx.SIZE_EXPORT_OPTIONS]).toBeGreaterThanOrEqual(64);
        expect(L[LayoutIdx.SIZE_OHLC_VOLUME_SAMPLE]).toBe(40);
        expect(L[LayoutIdx.SIZE_BUBBLE_POINT]).toBe(24);
        expect(L[LayoutIdx.SIZE_ERROR_BAR_POINT]).toBe(48);
        expect(L[LayoutIdx.SIZE_POLAR_POINT]).toBe(16);
        expect(L[LayoutIdx.SIZE_SMITH_POINT]).toBe(16);
    });

    it("renders a multi-series LineChart with hover overlay, bounds, legend, hit-testing, and SVG/PNG/PDF export", async () => {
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

        const bounds = chart.getPrimaryDataBounds();
        expect(bounds).not.toBeNull();
        expect(bounds!.minX).toBe(0);
        expect(bounds!.maxX).toBe(6);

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

        // SVG, PNG, PDF & multi-page PdfDocument exports
        const svg = exportFrameToSvg(frame, { title: "Voltage Report", deterministic: true });
        expect(svg).toContain("<svg");
        expect(svg).toContain("</svg>");

        const png = exportFrameToPng(frame, { scale: 1 });
        expect(png.byteLength).toBeGreaterThan(128);
        // PNG magic signature: 89 50 4E 47
        expect(Array.from(png.subarray(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);

        const pdf = exportFrameToPdf(frame, { title: "Voltage Report", author: "Magpiny" });
        const pdfHeader = new TextDecoder().decode(pdf.subarray(0, 5));
        expect(pdfHeader).toBe("%PDF-");

        using doc = new PdfDocument(runtime, { title: "Multi-Page Report" });
        doc.addFrame(frame).addFrame(frame);
        const multiPdf = doc.finalize();
        expect(new TextDecoder().decode(multiPdf.subarray(0, 5))).toBe("%PDF-");
        expect(multiPdf.byteLength).toBeGreaterThan(pdf.byteLength);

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
        expect(queue.pushBatch(payload)).toBe(100);
        expect(queue.availableToRead).toBe(100);

        expect(chart.drainTelemetryQueue(sIdx, queue, 256)).toBe(100);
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

    it("validates Core 10 charts (Scatter, Column, Bar, Combo, Pie, Candlestick, Heatmap, Histogram) & Decimation", async () => {
        using runtime = await loadChartplus();
        const vp = { width: 800, height: 450 };

        using scatter = new ScatterChart(runtime, { theme: "nordic-slate", dimension: "3d" });
        scatter.addSeries({ name: "Cloud", pointRadius: 4.5, decimation: "none" }, [
            { x: 1, y: 2 },
            { x: 3, y: 5 },
            { x: 6, y: 4 },
        ]);
        expect(scatter.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using col = new ColumnChart(runtime, { title: "Quarterly" }, { stackMode: "grouped" });
        col.setCategories(["Q1", "Q2", "Q3"]).addSeries({ name: "East", values: [10, 20, 30] });
        expect(col.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using bar = new BarChart(runtime, { title: "Throughput" }, { stackMode: CpCategoricalStackMode.STACKED });
        bar.setCategories(["LTTB", "SPSC"]).addSeries({ name: "Core", values: [42, 68] });
        expect(bar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using combo = new ComboChart(runtime, { hasSecondaryYAxis: true });
        combo.setCategories(["Jan", "Feb"]);
        combo.addColumnSeries({ name: "Vol", values: [120, 145] });
        combo.addLineSeries({ name: "Yield", useSecondaryYAxis: true, values: [3.2, 3.8] });
        expect(combo.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using pie = new PieChart(runtime, { dimension: "3d" }, { innerRadiusRatio: 0.45 });
        pie.setSlices([
            { label: "Equities", value: 60, exploded: true },
            { label: "Bonds", value: 40 },
        ]);
        expect(pie.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(3);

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

    it("validates all 22 extended charts, circular chart audit, and CompositeChart in v0.2.4", async () => {
        using runtime = await loadChartplus();
        const vp = { width: 800, height: 450 };

        // Financial Extended: Heikin-Ashi, Renko, Kagi, Volume Profile
        using heikin = new HeikinAshiChart(runtime, { title: "Heikin-Ashi" });
        heikin.setSamples([
            { open: 100, high: 105, low: 98, close: 104, label: "D1" },
            { open: 104, high: 109, low: 102, close: 108, label: "D2" },
            { open: 108, high: 112, low: 106, close: 111, label: "D3" },
        ]);
        expect(heikin.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using renko = new RenkoChart(runtime, { title: "Renko" }, 2.0);
        renko.setPrices([100, 102.5, 105, 107.2, 104.5, 101.8, 106.4]);
        expect(renko.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using kagi = new KagiChart(runtime, { title: "Kagi" }, true, 2.5);
        kagi.setPrices([100, 104, 108, 103, 101, 107, 112]);
        expect(kagi.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using volProf = new VolumeProfileChart(runtime, { title: "Volume Profile" }, 12, 0.7);
        volProf.setBars([
            { open: 100, high: 105, low: 99, close: 104, volume: 1200 },
            { open: 104, high: 108, low: 102, close: 106, volume: 1850 },
            { open: 106, high: 109, low: 103, close: 105, volume: 950 },
        ]);
        expect(volProf.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Statistical & Scientific: BoxWhisker, Violin, Bubble, Contour, ErrorBar, Horizon
        using box = new BoxWhiskerChart(runtime, { title: "Box" }, true, true);
        box.addGroup("Control", [10, 12, 14, 15, 18, 21, 35], "#38bdf8");
        box.addGroup("Variant", [14, 16, 19, 20, 22, 24, 26], "#22c55e");
        expect(box.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using violin = new ViolinChart(runtime, { title: "Violin" }, true);
        violin.addGroup("A", [10, 11, 12, 14, 15, 15, 16, 18, 22], "#38bdf8");
        violin.addGroup("B", [15, 17, 18, 19, 20, 21, 22, 25, 27], "#a855f7");
        expect(violin.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using bubble = new BubbleChart(runtime, { title: "Bubble" }, 5, 28);
        bubble.addSeries("Clusters", [
            { x: 1, y: 10, size: 20 },
            { x: 3, y: 22, size: 65 },
            { x: 5, y: 15, size: 40 },
        ], "#38bdf8");
        expect(bubble.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using contour = new ContourChart(runtime, { title: "Contour" }, 8, CpContourRenderMode.FILLED_AND_LINES);
        const grid = new Float64Array(16);
        for (let r = 0; r < 4; ++r) {
            for (let c = 0; c < 4; ++c) {
                grid[r * 4 + c] = Math.sin(r) + Math.cos(c);
            }
        }
        contour.setUniformGrid(4, 4, 0, 3, 0, 3, grid);
        expect(contour.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using errBar = new ErrorBarChart(runtime, { title: "ErrorBar" });
        errBar.addSeries(
            "Trial 1",
            [
                { x: 1, y: 10, yErrLow: 1.2, yErrHigh: 1.5 },
                { x: 2, y: 14, yErrLow: 1.0, yErrHigh: 1.1 },
                { x: 3, y: 19, yErrLow: 1.8, yErrHigh: 1.4 },
            ],
            { connectLine: true, showConfidenceBand: true, color: "#38bdf8" },
        );
        expect(errBar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using horizon = new HorizonChart(runtime, { title: "Horizon" }, 3, 0);
        horizon.addSeries("CPU 0", [
            { x: 0, y: 0.4 },
            { x: 1, y: 1.8 },
            { x: 2, y: -0.9 },
            { x: 3, y: 2.3 },
        ]);
        expect(horizon.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        // Specialized & Engineering: Radar, Gantt, Waterfall, Polar, Smith, Funnel, WindRose, Sunburst
        using pie = new PieChart(runtime, { title: "Pie" });
        pie.setSlices([
            { label: "A", value: 60, exploded: true },
            { label: "B", value: 40 },
        ]);
        expect(pie.hasCartesianAxes()).toBe(false);
        expect(pie.getPrimaryDataBounds()).toBeNull();
        const pieSvg = pie.exportSvg(vp);
        expect(pieSvg).toContain("<svg");
        expect(pieSvg).not.toContain(">-1.5</text>");
        expect(pieSvg).not.toContain(">1.5</text>");

        using radar = new RadarChart(runtime, { title: "Radar" }, false, 5);
        radar.setAxes([
            { label: "Speed", minValue: 0, maxValue: 100 },
            { label: "Memory", minValue: 0, maxValue: 100 },
            { label: "DX", minValue: 0, maxValue: 100 },
            { label: "Export", minValue: 0, maxValue: 100 },
        ]);
        radar.addSeries("ChartplusJS", [98, 95, 92, 96], { fillArea: true, color: "#38bdf8" });
        expect(radar.hasCartesianAxes()).toBe(false);
        expect(radar.getPrimaryDataBounds()).toBeNull();
        expect(radar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        radar.setSeriesVisible(0, false);
        expect(radar.computeLegendItems(vp)[0]!.visible).toBe(false);
        radar.setSeriesVisible(0, true);

        using gantt = new GanttChart(runtime, { title: "Gantt" }, true);
        gantt.addTask({ label: "WASM Sync", group: "Core", start: 0, end: 3, progress: 1.0 });
        gantt.addTask({ label: "Release", group: "Core", start: 4, end: 4, isMilestone: true });
        expect(gantt.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using waterfall = new WaterfallChart(runtime, { title: "Waterfall" }, true);
        waterfall
            .addStep({ label: "Start", value: 100, kind: CpWaterfallStepKind.TOTAL })
            .addStep({ label: "Sales", value: 45, kind: CpWaterfallStepKind.DELTA })
            .addStep({ label: "Costs", value: -20, kind: CpWaterfallStepKind.DELTA })
            .addStep({ label: "Net", value: 125, kind: CpWaterfallStepKind.TOTAL });
        expect(waterfall.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);

        using polar = new PolarChart(runtime, { title: "Polar" }, false, false);
        polar.addSeries(
            "Antenna",
            [
                { angle: 0, radius: 10 },
                { angle: 90, radius: 7 },
                { angle: 180, radius: 4 },
                { angle: 270, radius: 8 },
            ],
            { closeLoop: true, fillArea: true, color: "#38bdf8" },
        );
        expect(polar.hasCartesianAxes()).toBe(false);
        expect(polar.getPrimaryDataBounds()).toBeNull();
        expect(polar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        polar.setSeriesVisible(0, false);
        expect(polar.computeLegendItems(vp)[0]!.visible).toBe(false);

        using smith = new SmithChart(runtime, { title: "Smith" });
        smith.addTrace(
            "S11",
            [
                { realPart: 0.5, imagPart: 0.2 },
                { realPart: 1.0, imagPart: 0.0 },
                { realPart: 1.5, imagPart: -0.4 },
            ],
            { inputMode: CpSmithInputMode.NORMALIZED_IMPEDANCE, showMarkers: true, color: "#38bdf8" },
        );
        expect(smith.hasCartesianAxes()).toBe(false);
        expect(smith.getPrimaryDataBounds()).toBeNull();
        expect(smith.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        smith.setTraceVisible(0, false);
        expect(smith.computeLegendItems(vp)[0]!.visible).toBe(false);

        using funnel = new FunnelChart(runtime, { title: "Funnel" }, false);
        funnel
            .addStage({ label: "Visitors", value: 10000 })
            .addStage({ label: "Signups", value: 3200 })
            .addStage({ label: "Customers", value: 840 });
        expect(funnel.hasCartesianAxes()).toBe(false);
        expect(funnel.getPrimaryDataBounds()).toBeNull();
        expect(funnel.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        funnel.setStageVisible(1, false);
        expect(funnel.computeLegendItems(vp)[1]!.visible).toBe(false);

        using windRose = new WindRoseChart(runtime, { title: "Wind Rose" }, 8, 0.08);
        windRose.addBand("0-10 kt", [4, 3, 2, 1.5, 3.5, 5, 6, 4.5], "#38bdf8");
        windRose.addBand("10-20 kt", [2, 1, 0.5, 0.5, 1.5, 3, 4, 2]);
        expect(windRose.chartType).toBe(CpChartType.WIND_ROSE);
        expect(windRose.hasCartesianAxes()).toBe(false);
        expect(windRose.getPrimaryDataBounds()).toBeNull();
        expect(windRose.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(15);
        windRose.setBandVisible(1, false);
        expect(windRose.computeLegendItems(vp)[1]!.visible).toBe(false);
        windRose.setBandVisible(1, true);
        expect(windRose.exportSvg(vp)).toContain("<svg");
        expect(() => windRose.addBand("Bad", [1, -2, 3, 4, 5, 6, 7, 8])).toThrow();

        using sunburst = new SunburstChart(runtime, { title: "Sunburst" }, 0.22, true);
        sunburst.addNode({ id: "compute", label: "Compute", color: "#0ea5e9" });
        sunburst.addNode({ id: "k8s", parentId: "compute", label: "K8s", value: 45 });
        sunburst.addNode({ id: "gpu", parentId: "compute", label: "GPU", value: 30 });
        sunburst.addNode({ id: "storage", label: "Storage", value: 35 });
        expect(sunburst.chartType).toBe(CpChartType.SUNBURST);
        expect(sunburst.hasCartesianAxes()).toBe(false);
        expect(sunburst.getPrimaryDataBounds()).toBeNull();
        expect(sunburst.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(6);
        sunburst.setBranchVisible(1, false);
        expect(sunburst.computeLegendItems(vp)[1]!.visible).toBe(false);
        sunburst.setNodeVisible(3, true);
        expect(sunburst.computeLegendItems(vp)[1]!.visible).toBe(true);
        expect(sunburst.exportSvg(vp)).toContain("<svg");
        expect(() => sunburst.addNode({ id: "k8s", value: 10 })).toThrow();

        using sankey = new SankeyChart(
            runtime,
            { title: "Energy Sankey" },
            { colorMode: CpSankeyLinkColorMode.GRADIENT_MIDPOINT },
        );
        sankey.setGraph(
            [
                { id: "geo", label: "Geothermal", color: "#38bdf8" },
                { id: "grid", label: "Grid" },
                { id: "homes", label: "Homes" },
            ],
            [
                { sourceId: "geo", targetId: "grid", value: 46 },
                { sourceId: "grid", targetId: "homes", value: 46 },
            ],
        );
        expect(sankey.chartType).toBe(CpChartType.SANKEY);
        expect(sankey.hasCartesianAxes()).toBe(false);
        expect(sankey.getPrimaryDataBounds()).toBeNull();
        expect(sankey.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        sankey.setNodeVisible(0, false);
        expect(sankey.computeLegendItems(vp)[0]!.visible).toBe(false);
        sankey.setNodeVisible(0, true);
        expect(sankey.exportSvg(vp)).toContain("<svg");
        expect(() =>
            sankey.addLink({ sourceId: "geo", targetId: "geo", value: 10 }),
        ).toThrow();

        using treemap = new TreemapChart(runtime, { title: "Sector Treemap" });
        treemap.setNodes([
            { id: "agri", label: "Agriculture", color: "#22c55e" },
            { id: "tea", parentId: "agri", label: "Tea", value: 38 },
            { id: "horti", parentId: "agri", label: "Horticulture", value: 31 },
            { id: "energy", label: "Clean Energy", value: 45 },
        ]);
        expect(treemap.chartType).toBe(CpChartType.TREEMAP);
        expect(treemap.hasCartesianAxes()).toBe(false);
        expect(treemap.getPrimaryDataBounds()).toBeNull();
        expect(treemap.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(5);
        treemap.setBranchVisible(1, false);
        expect(treemap.computeLegendItems(vp)[1]!.visible).toBe(false);
        treemap.setNodeVisible(3, true);
        expect(treemap.exportSvg(vp)).toContain("<svg");
        expect(() => treemap.addNode({ id: "neg", value: -5 })).toThrow();

        using calendar = new CalendarHeatmapChart(
            runtime,
            { title: "2024 Activity" },
            { colorRamp: CpCalendarColorRamp.VIRIDIS, weekStartsMonday: true },
        );
        calendar.setSamples([
            { year: 2024, month: 2, day: 28, value: 3 },
            { year: 2024, month: 2, day: 29, value: 9 },
            { year: 2024, month: 3, day: 1, value: 5 },
        ]);
        expect(calendar.chartType).toBe(CpChartType.CALENDAR_HEATMAP);
        expect(calendar.hasCartesianAxes()).toBe(false);
        expect(calendar.getPrimaryDataBounds()).toBeNull();
        expect(calendar.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(4);
        expect(calendar.exportSvg(vp)).toContain("<svg");
        expect(() => calendar.addSample({ year: 2025, month: 2, day: 29, value: 1 })).toThrow();

        // Multi-Layer CompositeChart
        using baseLine = new LineChart(runtime);
        baseLine.addSeries({ name: "Primary" }, [
            { x: 0, y: 10 },
            { x: 1, y: 20 },
            { x: 2, y: 18 },
        ]);
        expect(baseLine.hasCartesianAxes()).toBe(true);
        using overlayLine = new LineChart(runtime);
        overlayLine.addSeries({ name: "Secondary" }, [
            { x: 0, y: 100 },
            { x: 1, y: 140 },
            { x: 2, y: 120 },
        ]);
        using composite = new CompositeChart(runtime, {
            title: "Composite Overlay",
            hasSecondaryYAxis: true,
        });
        const l0 = composite.addLayer(baseLine, CpCompositeYAxis.PRIMARY);
        const l1 = composite.addLayer(overlayLine, CpCompositeYAxis.SECONDARY);
        expect(l0).toBe(0);
        expect(l1).toBe(1);
        expect(composite.hasCartesianAxes()).toBe(true);
        expect(composite.buildFrame(vp).getBufferView().commandCount).toBeGreaterThan(10);
        composite.setLayerVisible(l1, false);
        expect(composite.exportSvg(vp)).toContain("<svg");
    });
});
