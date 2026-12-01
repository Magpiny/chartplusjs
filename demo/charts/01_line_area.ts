// demo/charts/01_line_area.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: LineChart (multi-series Line & Area, LTTB decimation, hit-testing, legend toggling)

import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    CpLineDashStyle,
    CpLineSeriesMode,
    LineChart,
    computeSeriesStats,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountLineAreaDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new LineChart(runtime, {
        title: "Multi-Series Spectral & Area Response",
        subtitle: "25,000 samples per series decimated in C++23 via LTTB",
        xAxisTitle: "Frequency (Hz)",
        yAxisTitle: "Amplitude (dB)",
        themePreset: theme,
        showGrid: true,
        showLegend: true,
        highlightZeroOrigin: true,
        projection3d: { dimension, depthPixels: 22, angleDeg: 32 },
    });

    // Interleaved [x0, y0, x1, y1, ...] Float64Array transfers zero-copy to WASM
    const sampleCount = 25_000;
    const channelA = new Float64Array(sampleCount * 2);
    const channelB = new Float64Array(sampleCount * 2);
    for (let i = 0; i < sampleCount; ++i) {
        const x = (i / (sampleCount - 1)) * 100;
        channelA[i * 2] = x;
        channelA[i * 2 + 1] = Math.sin(x * 0.25) * 35 + Math.cos(x * 1.1) * 12 + 50;
        channelB[i * 2] = x;
        channelB[i * 2 + 1] = Math.cos(x * 0.18) * 28 + 38;
    }

    chart.addSeries(
        {
            name: "Channel A (Area)",
            color: hexToRgba("#38bdf8"),
            mode: CpLineSeriesMode.AREA_FILLED,
            dashStyle: CpLineDashStyle.SOLID,
            decimation: CpDecimationAlgorithm.LTTB,
            maxRenderPoints: 1800,
            lineWidth: 2.2,
        },
        channelA,
    );

    chart.addSeries(
        {
            name: "Channel B (Reference)",
            color: hexToRgba("#34d399"),
            mode: CpLineSeriesMode.LINE_ONLY,
            dashStyle: CpLineDashStyle.DASHED,
            decimation: CpDecimationAlgorithm.LTTB,
            maxRenderPoints: 1800,
            lineWidth: 2.0,
        },
        channelB,
    );

    const stats = computeSeriesStats(runtime, channelA);
    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, {
        hoverCrosshair: true,
        hitRadiusPx: 20,
        formatHoverReadout: (hit) =>
            hit
                ? `Series ${hit.seriesIdx + 1}: x=${hit.dataPoint.x.toFixed(2)} Hz, y=${hit.dataPoint.y.toFixed(2)} dB`
                : undefined,
        onLegendClick: (seriesIdx, nextVisible) => {
            chart.setSeriesVisible(seriesIdx, nextVisible);
        },
    });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(
        `Line & Area (${(sampleCount * 2).toLocaleString()} pts) • Ch A mean=${stats.meanY.toFixed(1)} dB • rendered in ${elapsedMs.toFixed(2)} ms`,
    );

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
