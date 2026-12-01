// demo/charts/07_pie_doughnut.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: PieChart (annular doughnut, exploded wedge, 3D cylinder extrusion, slice toggling)

import {
    ChartCanvasHost,
    PieChart,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountPieDoughnutDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new PieChart(
        runtime,
        {
            title: "Portfolio Asset Allocation",
            subtitle: "Annular Doughnut with Exploded Slice & 3D Extruded Cylinder",
            themePreset: theme,
            showLegend: true,
            projection3d: { dimension, depthPixels: 24, angleDeg: 32 },
        },
        {
            innerRadiusRatio: 0.48,
            startAngleDeg: -90,
            explodeOffsetPx: 14,
            extrudeDepthPx: 22,
            showSliceLabels: true,
            showPercentages: true,
        },
    );

    chart.setSlices([
        { label: "Equities", value: 44, color: hexToRgba("#38bdf8"), exploded: true },
        { label: "Fixed Income", value: 26, color: hexToRgba("#34d399") },
        { label: "Infrastructure", value: 18, color: hexToRgba("#fbbf24") },
        { label: "Liquidity", value: 12, color: hexToRgba("#f472b6") },
    ]);

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, {
        hoverCrosshair: false,
        onLegendClick: (sliceIdx, nextVisible) => {
            chart.setSliceVisible(sliceIdx, nextVisible);
        },
    });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(`Pie & Annular Doughnut (4 slices — click legend to toggle) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
