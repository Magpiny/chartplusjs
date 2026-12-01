// demo/charts/05_combo_dual_axis.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: ComboChart (primary vertical columns + secondary Y-axis line overlay)

import {
    ChartCanvasHost,
    ComboChart,
    CpCategoricalStackMode,
    CpLineDashStyle,
    CpLineSeriesMode,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountComboDualAxisDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new ComboChart(
        runtime,
        {
            title: "Monthly Volume vs. Conversion Yield",
            subtitle: "Primary Vertical Columns + Secondary Right Y-Axis Curve",
            xAxisTitle: "Month",
            yAxisTitle: "Active Sessions (k)",
            hasSecondaryYAxis: true,
            secondaryYAxisTitle: "Conversion Yield (%)",
            themePreset: theme,
            showGrid: true,
            showLegend: true,
            projection3d: { dimension, depthPixels: 20, angleDeg: 32 },
        },
        CpCategoricalStackMode.GROUPED,
    );

    chart.setCategories(["Jan", "Feb", "Mar", "Apr", "May", "Jun"]);

    chart.addColumnSeries({
        name: "Sessions (k)",
        color: hexToRgba("#38bdf8"),
        values: [120, 145, 162, 190, 215, 248],
    });

    chart.addLineSeries({
        name: "Conversion (%)",
        color: hexToRgba("#fbbf24"),
        mode: CpLineSeriesMode.LINE_ONLY,
        dashStyle: CpLineDashStyle.SOLID,
        useSecondaryYAxis: true,
        showMarkers: true,
        lineWidth: 2.6,
        values: [3.2, 3.8, 4.1, 4.6, 4.9, 5.4],
    });

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, { hoverCrosshair: true });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(`Dual-Axis Combo Chart (Columns + Secondary Line) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
