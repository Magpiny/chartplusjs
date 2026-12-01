// demo/charts/09_histogram_dist.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: HistogramChart (Freedman-Diaconis binning, density normalization, and getBins() readout)

import {
    ChartCanvasHost,
    CpHistogramBinRule,
    CpHistogramNormalization,
    HistogramChart,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountHistogramDistDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new HistogramChart(
        runtime,
        {
            title: "Frame Build Latency Distribution",
            subtitle: "Freedman-Diaconis Optimal Binning (N = 5,000 samples)",
            xAxisTitle: "Latency (ms)",
            yAxisTitle: "Probability Density",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: { dimension, depthPixels: 18, angleDeg: 32 },
        },
        {
            seriesName: "Build Latency",
            binRule: CpHistogramBinRule.FREEDMAN_DIACONIS,
            normalization: CpHistogramNormalization.DENSITY,
            maxBinCount: 32,
            binGapPx: 1.5,
            color: hexToRgba("#38bdf8"),
            showBinLabels: true,
        },
    );

    // Deterministic Box-Muller normal distribution (mean=1.45 ms, sigma=0.32 ms)
    const sampleCount = 5000;
    const samples = new Float64Array(sampleCount);
    let seed = 42;
    const nextRand = (): number => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return Math.max(1e-7, seed / 0xffffffff);
    };
    for (let i = 0; i < sampleCount; ++i) {
        const z = Math.sqrt(-2 * Math.log(nextRand())) * Math.cos(2 * Math.PI * nextRand());
        samples[i] = 1.45 + z * 0.32;
    }

    chart.setSamples(samples);
    const bins = chart.getBins();

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, { hoverCrosshair: true });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(
        `Statistical Histogram (${sampleCount.toLocaleString()} samples → ${bins.length} optimal bins) • rendered in ${elapsedMs.toFixed(2)} ms`,
    );

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
