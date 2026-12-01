// demo/charts/02_scatter_cluster.ts
// SPDX-License-Identifier: Apache-2.0
// Demonstrates: ScatterChart (multi-cluster 2D point cloud & 3D drop-stem markers)

import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    ScatterChart,
    hexToRgba,
} from "chartplusjs";
import type { DemoMountHandle, DemoMountOptions } from "../types.js";

function generateCluster(cx: number, cy: number, spread: number, count: number): Float64Array {
    const pts = new Float64Array(count * 2);
    for (let i = 0; i < count; ++i) {
        const angle = (i * 2.399963) % (Math.PI * 2);
        const radius = Math.sqrt((i + 0.5) / count) * spread;
        pts[i * 2] = cx + Math.cos(angle) * radius;
        pts[i * 2 + 1] = cy + Math.sin(angle) * radius;
    }
    return pts;
}

export function mountScatterClusterDemo({
    runtime,
    canvas,
    theme,
    dimension,
    onStatus,
}: DemoMountOptions): DemoMountHandle {
    const chart = new ScatterChart(runtime, {
        title: "Cluster Separation Telemetry",
        subtitle: "2D Point Cloud & 3D Floor Drop-Stem Projection",
        xAxisTitle: "Feature X",
        yAxisTitle: "Feature Y",
        themePreset: theme,
        showGrid: true,
        showLegend: true,
        projection3d: { dimension, depthPixels: 22, angleDeg: 32 },
    });

    chart.addSeries(
        {
            name: "Cluster Alpha",
            color: hexToRgba("#38bdf8"),
            pointRadius: 4.5,
            fillAlpha: 215,
            showDropStemsIn3d: true,
            decimation: CpDecimationAlgorithm.NONE,
        },
        generateCluster(28, 66, 15, 220),
    );

    chart.addSeries(
        {
            name: "Cluster Beta",
            color: hexToRgba("#f472b6"),
            pointRadius: 4.5,
            fillAlpha: 215,
            showDropStemsIn3d: true,
            decimation: CpDecimationAlgorithm.NONE,
        },
        generateCluster(72, 34, 16, 220),
    );

    chart.addSeries(
        {
            name: "Cluster Gamma",
            color: hexToRgba("#34d399"),
            pointRadius: 4.2,
            fillAlpha: 210,
            showDropStemsIn3d: true,
            decimation: CpDecimationAlgorithm.NONE,
        },
        generateCluster(52, 74, 11, 140),
    );

    const t0 = performance.now();
    const host = new ChartCanvasHost(canvas, chart, {
        hoverCrosshair: true,
        onLegendClick: (seriesIdx, nextVisible) => {
            chart.setSeriesVisible(seriesIdx, nextVisible);
        },
    });
    host.renderNow();
    const elapsedMs = performance.now() - t0;

    onStatus?.(`Scatter Cluster (580 points across 3 clusters) • rendered in ${elapsedMs.toFixed(2)} ms`);

    return {
        dispose() {
            host.dispose();
            chart.dispose();
        },
    };
}
