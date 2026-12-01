// demo/charts/04_bar_graph.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: BarChart (stacked 2D & 3D horizontal bars with value labels & legend toggle)

import {
    BarChart,
    ChartCanvasHost,
    CpCategoricalStackMode,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountBarGraphDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new BarChart(
        runtime,
        {
            title: "Engine Throughput Benchmarks",
            subtitle: "Stacked Horizontal Bars (Core Compute + Arena Emit)",
            xAxisTitle: "Operations / sec (Millions)",
            yAxisTitle: "Kernel Stage",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: { dimension, depthPixels: 18, angleDeg: 32 },
        },
        {
            stackMode: CpCategoricalStackMode.STACKED,
            categoryFillRatio: 0.72,
            groupGapRatio: 0.12,
            showCategoryLabels: true,
            showValueLabels: true,
        },
    );

    chart.setCategories(["LTTB", "SPSC Queue", "2D Render", "3D Extrude"]);
    chart.addSeries({
        name: "Core Compute",
        color: hexToRgba("#818cf8"),
        values: [42, 68, 54, 39],
    });
    chart.addSeries({
        name: "Arena Emit",
        color: hexToRgba("#2dd4bf"),
        values: [18, 24, 21, 19],
    });

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, {
        hoverCrosshair: true,
        onLegendClick: (seriesIdx, nextVisible) => {
            chart.setSeriesVisible(seriesIdx, nextVisible);
        },
    });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(`Horizontal Bar Chart (stacked, 4 stages) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
