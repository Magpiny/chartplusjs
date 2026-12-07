# 15–20. Statistical & Scientific Charts

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Box & Whisker • Violin • Bubble • Contour • Error Bar • Horizon</span>
</div>

All six statistical & scientific charts use the standard Vite + React + TypeScript + `pnpm` setup (`pnpm add chartplusjs`, `optimizeDeps: { exclude: ["chartplusjs"] }` in `vite.config.ts`, and `src/lib/chartplus.ts` exporting `getChartplusRuntime()`).

---

## 15. Box & Whisker Chart

![Box & Whisker Chart](/showcase/box_whisker.png)

`BoxWhiskerChart` computes Tukey quartiles, whiskers, optional 95% median confidence notches, and `1.5 × IQR` outliers directly in C++23.

```tsx
// File: src/components/BoxWhiskerDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Compares latency distributions across 3 services with notched Tukey box plots.

import { useEffect, useRef } from "react";
import { BoxWhiskerChart, ChartCanvasHost, CpThemePreset } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function BoxWhiskerDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new BoxWhiskerChart(
                runtime,
                {
                    title: "API Latency by Region (ms)",
                    yAxisTitle: "Latency (ms)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                true, // notched
                true, // showOutliers
            );

            chart
                .addGroup("us-east", [14, 16, 18, 19, 21, 22, 24, 41], "#38bdf8")
                .addGroup("eu-west", [18, 20, 21, 23, 25, 27, 29, 31], "#22c55e")
                .addGroup("ap-south", [24, 27, 30, 32, 35, 38, 42, 68], "#f59e0b");

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 16. Violin (KDE) Chart

![Violin KDE Chart](/showcase/violin.png)

`ViolinChart` renders mirrored Gaussian Kernel Density Estimation curves alongside an optional inner quartile box.

```tsx
// File: src/components/ViolinDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Plots mirrored KDE violin distributions for two experimental cohorts.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, ViolinChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ViolinDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ViolinChart(
                runtime,
                {
                    title: "Model Inference Distribution (KDE)",
                    yAxisTitle: "Tokens / sec",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                true, // showInnerBox
            );

            chart
                .addGroup("FP16", [82, 85, 88, 91, 92, 95, 97, 102, 105], "#38bdf8")
                .addGroup("INT8", [124, 130, 132, 135, 139, 141, 148, 152, 158], "#a855f7");

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 17. Bubble Chart

![Bubble Chart](/showcase/bubble.png)

`BubbleChart` encodes a third variable (`size`) as proportional circle area mapped between `minRadiusPx` and `maxRadiusPx`.

```tsx
// File: src/components/BubbleDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Renders a 3-variable bubble scatter plot (throughput vs latency vs memory).

import { useEffect, useRef } from "react";
import { BubbleChart, ChartCanvasHost, CpThemePreset } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function BubbleDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new BubbleChart(
                runtime,
                {
                    title: "Throughput vs. Latency (Size = RAM GB)",
                    xAxisTitle: "Latency (ms)",
                    yAxisTitle: "Throughput (k req/s)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showLegend: true,
                },
                6,  // minRadiusPx
                28, // maxRadiusPx
            );

            chart.addSeries(
                "Edge Nodes",
                [
                    { x: 12, y: 45, size: 16 },
                    { x: 18, y: 72, size: 32 },
                    { x: 25, y: 96, size: 64 },
                ],
                "#38bdf8",
            );

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 18. Contour Isoline Chart

![Contour Isoline Chart](/showcase/contour.png)

`ContourChart` runs Marching Squares in C++23 over a uniform 2D scalar field (`rows × cols`).

```tsx
// File: src/components/ContourDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Renders a 2D scalar field as filled contour bands + isolines.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    ContourChart,
    CpContourRenderMode,
    CpThemePreset,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ContourDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ContourChart(
                runtime,
                {
                    title: "2D Thermal Potential Field",
                    xAxisTitle: "X (mm)",
                    yAxisTitle: "Y (mm)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                10,
                CpContourRenderMode.FILLED_AND_LINES,
            );

            const rows = 24;
            const cols = 24;
            const grid = new Float64Array(rows * cols);
            for (let r = 0; r < rows; ++r) {
                for (let c = 0; c < cols; ++c) {
                    const x = (c / (cols - 1)) * 4 - 2;
                    const y = (r / (rows - 1)) * 4 - 2;
                    grid[r * cols + c] = Math.exp(-(x * x + y * y)) * Math.cos(x * 1.5);
                }
            }
            chart.setUniformGrid(rows, cols, -2, 2, -2, 2, grid);

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 19. Error Bar & Confidence Band Chart

![Error Bar Chart](/showcase/error_bar.png)

`ErrorBarChart` plots asymmetric `yErrLow`/`yErrHigh` (and optional `xErrLow`/`xErrHigh`) whiskers plus shaded confidence bands.

```tsx
// File: src/components/ErrorBarDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Plots experimental measurements with error whiskers and a shaded confidence band.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, ErrorBarChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ErrorBarDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ErrorBarChart(runtime, {
                title: "Sensor Calibration Curve (±1σ)",
                xAxisTitle: "Applied Load (N)",
                yAxisTitle: "Output (mV)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showLegend: true,
            });

            chart.addSeries(
                "Strain Gauge A",
                [
                    { x: 10, y: 12.1, yErrLow: 0.8, yErrHigh: 0.9 },
                    { x: 20, y: 24.4, yErrLow: 1.1, yErrHigh: 1.0 },
                    { x: 30, y: 36.0, yErrLow: 1.4, yErrHigh: 1.3 },
                    { x: 40, y: 48.2, yErrLow: 1.2, yErrHigh: 1.5 },
                ],
                { connectLine: true, showConfidenceBand: true, color: "#38bdf8" },
            );

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```

---

## 20. Horizon Chart

![Horizon Chart](/showcase/horizon.png)

`HorizonChart` folds high-amplitude time-series waves into compact color-intensity bands so you can monitor many parallel lanes simultaneously.

```tsx
// File: src/components/HorizonDemo.tsx
// Directory: science-charts/src/components/
// Purpose: Renders compact folded horizon lanes for multi-core CPU telemetry.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, HorizonChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function HorizonDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HorizonChart(
                runtime,
                {
                    title: "Cluster CPU Load Deviation (3 Folded Bands)",
                    xAxisTitle: "Minute",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                3, // bandCount
                0, // baseline
            );

            const makeWave = (phase: number) =>
                Array.from({ length: 60 }, (_, i) => ({
                    x: i,
                    y: Math.sin(i * 0.2 + phase) * 2.4,
                }));

            chart.addSeries("Core 0", makeWave(0));
            chart.addSeries("Core 1", makeWave(1.2));
            chart.addSeries("Core 2", makeWave(2.4));

            const host = new ChartCanvasHost(canvasRef.current, chart);
            cleanup = () => {
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    return <canvas ref={canvasRef} style={{ width: "100%", height: 440, display: "block" }} />;
}
```
