// demo/charts/03_column_graph.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: ColumnChart (grouped 2D & 3D vertical columns with value labels & legend toggle)

import {
    ChartCanvasHost,
    ColumnChart,
    CpCategoricalStackMode,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountColumnGraphDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new ColumnChart(
        runtime,
        {
            title: "Quarterly Regional Revenue",
            subtitle: "Grouped 2D / Isometric 3D Vertical Columns",
            xAxisTitle: "Quarter",
            yAxisTitle: "USD (Millions)",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: { dimension, depthPixels: 20, angleDeg: 32 },
        },
        {
            stackMode: CpCategoricalStackMode.GROUPED,
            categoryFillRatio: 0.74,
            groupGapRatio: 0.14,
            showCategoryLabels: true,
            showValueLabels: true,
        },
    );

    chart.setCategories(["Q1", "Q2", "Q3", "Q4"]);
    chart.addSeries({
        name: "East Africa",
        color: hexToRgba("#38bdf8"),
        values: [14.2, 18.6, 22.1, 27.4],
    });
    chart.addSeries({
        name: "EMEA",
        color: hexToRgba("#34d399"),
        values: [19.5, 21.0, 20.4, 25.8],
    });
    chart.addSeries({
        name: "North America",
        color: hexToRgba("#fbbf24"),
        values: [24.0, 26.2, 29.5, 33.1],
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

    onStatus?.(`Vertical Column Chart (3 series × 4 quarters) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
