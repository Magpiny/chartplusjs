// demo/charts/08_heatmap_matrix.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: HeatmapChart (Viridis color ramp, cell values, in-place cell updates, 3D prism surface)

import {
    ChartCanvasHost,
    CpHeatmapPalette,
    HeatmapChart,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

export function mountHeatmapMatrixDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new HeatmapChart(
        runtime,
        {
            title: "Service Latency Correlation Matrix",
            subtitle: "Viridis Scientific Ramp & 3D Extruded Prism Surface",
            xAxisTitle: "Subsystem",
            yAxisTitle: "Cluster Node",
            themePreset: theme,
            showLegend: true,
            projection3d: { dimension, depthPixels: 22, angleDeg: 32 },
        },
        {
            palette: CpHeatmapPalette.VIRIDIS,
            cellGapPx: 2.0,
            showAxisLabels: true,
            showCellValues: true,
            valuePrecision: 2,
        },
    );

    const rows = 6;
    const cols = 6;
    const matrix = new Float64Array(rows * cols);
    for (let r = 0; r < rows; ++r) {
        for (let c = 0; c < cols; ++c) {
            const diag = Math.exp(-Math.abs(r - c) * 0.48) * 0.88;
            const ripple = Math.abs(Math.sin((r + 1) * (c + 1))) * 0.12;
            matrix[r * cols + c] = Number((diag + ripple).toFixed(2));
        }
    }

    chart
        .setRowLabels(["Node 1", "Node 2", "Node 3", "Node 4", "Node 5", "Node 6"])
        .setColumnLabels(["Auth", "Ingest", "Kernel", "Render", "Cache", "Edge"])
        .setMatrix(rows, cols, matrix)
        .setCellValue(2, 3, 0.99);

    const peakColor = HeatmapChart.samplePalette(runtime, CpHeatmapPalette.VIRIDIS, 1.0);
    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, { hoverCrosshair: true });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(
        `Matrix Heatmap (${rows}×${cols}) • Peak Viridis rgb(${peakColor.r},${peakColor.g},${peakColor.b}) • rendered in ${elapsedMs.toFixed(2)} ms`,
    );

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
