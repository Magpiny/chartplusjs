// demo/main.ts
// SPDX-License-Identifier: Apache-2.0

import wasmUrl from "chartplusjs/wasm?url";
import { CpRenderDimension, CpThemePreset, loadChartplus } from "chartplusjs";
import { mountLineAreaDemo } from "./charts/01_line_area.js";
import { mountScatterClusterDemo } from "./charts/02_scatter_cluster.js";
import { mountColumnGraphDemo } from "./charts/03_column_graph.js";
import { mountBarGraphDemo } from "./charts/04_bar_graph.js";
import { mountComboDualAxisDemo } from "./charts/05_combo_dual_axis.js";
import { mountCandlestickOhlcDemo } from "./charts/06_candlestick_ohlc.js";
import { mountPieDoughnutDemo } from "./charts/07_pie_doughnut.js";
import { mountHeatmapMatrixDemo } from "./charts/08_heatmap_matrix.js";
import { mountHistogramDistDemo } from "./charts/09_histogram_dist.js";
import { mountLiveTelemetryDemo } from "./charts/10_live_telemetry.js";
import type { ChartDemoEntry, DemoMountHandle } from "./types.js";

const DEMOS: readonly ChartDemoEntry[] = [
    {
        id: "line_area",
        label: "1. Multi-Series Line & Area (LTTB)",
        file: "demo/charts/01_line_area.ts",
        mount: mountLineAreaDemo,
    },
    {
        id: "cluster",
        label: "2. Scatter Cluster Plot (2D / 3D Stems)",
        file: "demo/charts/02_scatter_cluster.ts",
        mount: mountScatterClusterDemo,
    },
    {
        id: "column",
        label: "3. Vertical Column Chart (Grouped)",
        file: "demo/charts/03_column_graph.ts",
        mount: mountColumnGraphDemo,
    },
    {
        id: "bar",
        label: "4. Horizontal Bar Chart (Stacked)",
        file: "demo/charts/04_bar_graph.ts",
        mount: mountBarGraphDemo,
    },
    {
        id: "combo",
        label: "5. Dual-Axis Combo (Columns + Line)",
        file: "demo/charts/05_combo_dual_axis.ts",
        mount: mountComboDualAxisDemo,
    },
    {
        id: "candle_stick",
        label: "6. Financial Candlestick & OHLC",
        file: "demo/charts/06_candlestick_ohlc.ts",
        mount: mountCandlestickOhlcDemo,
    },
    {
        id: "pie_chart",
        label: "7. Pie & Annular Doughnut",
        file: "demo/charts/07_pie_doughnut.ts",
        mount: mountPieDoughnutDemo,
    },
    {
        id: "heat_map",
        label: "8. Scientific Matrix Heatmap",
        file: "demo/charts/08_heatmap_matrix.ts",
        mount: mountHeatmapMatrixDemo,
    },
    {
        id: "histogram",
        label: "9. Statistical Histogram (Freedman-Diaconis)",
        file: "demo/charts/09_histogram_dist.ts",
        mount: mountHistogramDistDemo,
    },
    {
        id: "live_telemetry",
        label: "10. Live Telemetry Stream (1,000 Hz ECG)",
        file: "demo/charts/10_live_telemetry.ts",
        mount: mountLiveTelemetryDemo,
    },
];

async function bootstrap(): Promise<void> {
    const abiBadge = document.getElementById("abi-badge")!;
    const perfReadout = document.getElementById("perf-readout")!;
    const sourceFile = document.getElementById("source-file")!;
    const chartSelect = document.getElementById("chart-select") as HTMLSelectElement;
    const themeSelect = document.getElementById("theme-select") as HTMLSelectElement;
    const dimToggle = document.getElementById("dim-toggle") as HTMLButtonElement;
    const canvas = document.getElementById("chart-canvas") as HTMLCanvasElement;

    for (const entry of DEMOS) {
        const option = document.createElement("option");
        option.value = entry.id;
        option.textContent = entry.label;
        chartSelect.appendChild(option);
    }

    const runtime = await loadChartplus({ wasmUrl });
    abiBadge.textContent = `C++23 WASM ABI v${runtime.versionString}`;

    let currentTheme: CpThemePreset = CpThemePreset.MIDNIGHT_PRO;
    let is3D = false;
    let activeHandle: DemoMountHandle | null = null;

    const mountCurrent = (): void => {
        activeHandle?.dispose();
        activeHandle = null;

        const entry = DEMOS.find((d) => d.id === chartSelect.value) ?? DEMOS[0]!;
        sourceFile.textContent = entry.file;
        try {
            activeHandle = entry.mount({
                runtime,
                canvas,
                theme: currentTheme,
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                onStatus: (msg) => {
                    perfReadout.textContent = msg;
                },
            });
        } catch (err) {
            perfReadout.textContent = `Error: ${String(err)}`;
            console.error(err);
        }
    };

    chartSelect.addEventListener("change", mountCurrent);
    themeSelect.addEventListener("change", () => {
        currentTheme = Number(themeSelect.value) as CpThemePreset;
        mountCurrent();
    });
    dimToggle.addEventListener("click", () => {
        is3D = !is3D;
        dimToggle.textContent = is3D ? "Projection: 3D" : "Projection: 2D";
        dimToggle.classList.toggle("active", is3D);
        mountCurrent();
    });

    window.addEventListener("beforeunload", () => {
        activeHandle?.dispose();
        runtime.dispose();
    });

    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    mountCurrent();
}

bootstrap().catch((err) => {
    const badge = document.getElementById("abi-badge");
    if (badge) badge.textContent = "WASM Load Error";
    const readout = document.getElementById("perf-readout");
    if (readout) readout.textContent = String(err);
    console.error(err);
});
