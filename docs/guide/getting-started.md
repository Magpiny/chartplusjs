# Getting Started (Vite + React + TypeScript + pnpm)

This step-by-step guide walks you from an **empty folder** to a working **React + TypeScript** dashboard powered by **Vite**, **pnpm**, and **`chartplusjs`**—covering **all 10 chart types** with zero skipped steps and zero guesswork.

---

## Prerequisites

Open a terminal and check that you have **Node.js `>= 20`** and **`pnpm`** installed:

```bash
node -v   # Should print v20.x.x or newer
pnpm -v   # Should print 9.x.x or 10.x.x
```

::: tip Don't have `pnpm` yet?
Install `pnpm` globally in one command:
```bash
npm install -g pnpm
```
:::

---

## Step 1: Create a New Vite + React + TypeScript Project

Run these exact commands in your terminal to scaffold a fresh project and install `chartplusjs`:

```bash
# 1. Scaffold a new React + TypeScript project using Vite and pnpm
pnpm create vite@latest my-chartplus-app --template react-ts

# 2. Move into the new project folder
cd my-chartplus-app

# 3. Install base React & Vite dependencies
pnpm install

# 4. Install chartplusjs
pnpm add chartplusjs
```

---

## Step 2: Understand the Project Folder Structure

Once finished, your project folder (`my-chartplus-app/`) will have this exact layout. Every file below is provided in full so you can copy and paste directly:

```text
my-chartplus-app/
├── package.json
├── vite.config.ts                        # Configures Vite so WebAssembly loads cleanly
├── src/
│   ├── vite-env.d.ts                     # Enables TypeScript support for Vite ?url imports
│   ├── index.css                         # Page & chart container styling
│   ├── main.tsx                          # React application entry point
│   ├── App.tsx                           # Dashboard switcher mounting any of the 10 charts
│   ├── lib/
│   │   └── chartplus.ts                  # Shared singleton WebAssembly loader helper
│   └── components/
│       ├── LineAreaChartDemo.tsx         # 1. Line & Area Chart
│       ├── ScatterClusterChartDemo.tsx   # 2. Scatter Cluster Plot
│       ├── ColumnChartDemo.tsx           # 3. Vertical Column Chart
│       ├── BarChartDemo.tsx              # 4. Horizontal Bar Chart
│       ├── ComboChartDemo.tsx            # 5. Dual-Axis Combo Chart
│       ├── CandlestickChartDemo.tsx      # 6. Financial Candlestick & OHLC Chart
│       ├── PieDoughnutChartDemo.tsx      # 7. Pie & Annular Doughnut Chart
│       ├── HeatmapChartDemo.tsx          # 8. Scientific Matrix Heatmap
│       ├── HistogramChartDemo.tsx        # 9. Statistical Histogram
│       └── LiveTelemetryChartDemo.tsx    # 10. Real-Time 1,000 Hz Live Telemetry Stream
```

---

## Step 3: Configure Vite & Shared WebAssembly Loader

### 1. Update `vite.config.ts`

Replace the contents of `vite.config.ts` in the project root:

```ts
// File: vite.config.ts
// Directory: my-chartplus-app/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so Vite serves the chartplus_wasm.wasm binary accurately in dev & prod.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    optimizeDeps: {
        exclude: ["chartplusjs"],
    },
});
```

### 2. Verify `src/vite-env.d.ts`

Vite creates this file automatically—confirm it contains this reference line so TypeScript understands `?url` asset imports:

```ts
// File: src/vite-env.d.ts
// Directory: my-chartplus-app/src/
// Purpose: Gives TypeScript type definitions for Vite asset imports such as "chartplusjs/wasm?url".

/// <reference types="vite/client" />
```

### 3. Create `src/lib/chartplus.ts`

Create a `src/lib/` folder and add `chartplus.ts`. Every React chart component will call `getChartplusRuntime()` so the C++23 WebAssembly engine is downloaded and compiled **only once** across your entire app:

```ts
// File: src/lib/chartplus.ts
// Directory: my-chartplus-app/src/lib/
// Purpose: Initializes and caches a single shared ChartplusRuntime WebAssembly instance
//          using Vite's hashed asset URL for chartplus_wasm.wasm.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

---

## Step 4: Create React + TypeScript Components for All 10 Charts

Create the `src/components/` folder. You can create just the chart you need, or all 10 to explore the full dashboard!

::: info Why every React component uses `let cancelled = false`
In development, React's `<StrictMode>` mounts, unmounts, and remounts every component once to test cleanup logic. Checking `if (cancelled) return;` after `await getChartplusRuntime()` and calling `host.dispose()` + `chart.dispose()` in the cleanup function guarantees zero duplicate renders and zero WebAssembly memory leaks.
:::

---

### Chart 1: Line & Area Chart (`LineChart`)

![Line & Area Chart](/showcase/line_area.png)

```tsx
// File: src/components/LineAreaChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a multi-series 2D/3D Line & Area chart with C++23 LTTB decimation,
//          cursor hover readouts, and clickable legend series toggling.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    CpLineDashStyle,
    CpLineSeriesMode,
    CpThemePreset,
    LineChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function LineAreaChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [hoverInfo, setHoverInfo] = useState<string>("Hover over the chart to inspect points");

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            // 1. Create the LineChart instance with titles and theme
            const chart = new LineChart(runtime, {
                title: "Multi-Series Spectral & Area Response",
                subtitle: "25,000 samples per series decimated via C++23 LTTB",
                xAxisTitle: "Frequency (Hz)",
                yAxisTitle: "Amplitude (dB)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showGrid: true,
                showLegend: true,
            });

            // 2. Build interleaved [x0, y0, x1, y1, ...] Float64Array datasets
            const count = 25_000;
            const channelA = new Float64Array(count * 2);
            const channelB = new Float64Array(count * 2);
            for (let i = 0; i < count; i++) {
                const x = (i / (count - 1)) * 100;
                channelA[i * 2] = x;
                channelA[i * 2 + 1] = Math.sin(x * 0.25) * 35 + Math.cos(x * 1.1) * 12 + 50;
                channelB[i * 2] = x;
                channelB[i * 2 + 1] = Math.cos(x * 0.18) * 28 + 38;
            }

            // 3. Add filled-area and dashed-line series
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

            // 4. Mount onto <canvas> with ResizeObserver, hover crosshair & legend click toggle
            const host = new ChartCanvasHost(canvasRef.current, chart, {
                hoverCrosshair: true,
                formatHoverReadout: (hit) =>
                    hit
                        ? `${hit.dataPoint.x.toFixed(1)} Hz → ${hit.dataPoint.y.toFixed(2)} dB`
                        : undefined,
                onHover: (hit) => {
                    setHoverInfo(
                        hit
                            ? `Series #${hit.seriesIdx + 1} (Sample ${hit.sampleIdx}): ${hit.dataPoint.y.toFixed(2)} dB @ ${hit.dataPoint.x.toFixed(2)} Hz`
                            : "Hover over the chart to inspect points",
                    );
                },
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

            // 5. Register deterministic WebAssembly memory cleanup for component unmount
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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
            <p className="chart-status">{hoverInfo}</p>
        </div>
    );
}
```

---

### Chart 2: Scatter Cluster Plot (`ScatterChart`)

![Scatter Cluster Chart](/showcase/cluster.png)

```tsx
// File: src/components/ScatterClusterChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a multi-cluster ScatterChart with 3D floor drop-stem markers
//          and interactive legend visibility toggling.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    CpDecimationAlgorithm,
    CpRenderDimension,
    CpThemePreset,
    ScatterChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

function createCluster(cx: number, cy: number, spread: number, count: number): Float64Array {
    const points = new Float64Array(count * 2);
    for (let i = 0; i < count; i++) {
        const angle = (i * 2.399963) % (Math.PI * 2);
        const radius = Math.sqrt((i + 0.5) / count) * spread;
        points[i * 2] = cx + Math.cos(angle) * radius;
        points[i * 2 + 1] = cy + Math.sin(angle) * radius;
    }
    return points;
}

export function ScatterClusterChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ScatterChart(runtime, {
                title: "Cluster Separation Telemetry",
                subtitle: "3D Scatter Projection with Floor Drop-Stems",
                xAxisTitle: "Feature X",
                yAxisTitle: "Feature Y",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                projection3d: { dimension: CpRenderDimension.DIM_3D, depthPixels: 22, angleDeg: 32 },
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
                createCluster(28, 66, 15, 220),
            );

            chart.addSeries(
                {
                    name: "Cluster Beta",
                    color: hexToRgba("#f472b6"),
                    pointRadius: 4.5,
                    fillAlpha: 215,
                    showDropStemsIn3d: true,
                },
                createCluster(72, 34, 16, 220),
            );

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 3: Vertical Column Chart (`ColumnChart`)

![Vertical Column Chart](/showcase/column.png)

```tsx
// File: src/components/ColumnChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a grouped Vertical Column chart comparing regional quarterly revenue
//          with formatted value labels above each bar.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    ColumnChart,
    CpCategoricalStackMode,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ColumnChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ColumnChart(
                runtime,
                {
                    title: "Quarterly Regional Revenue",
                    subtitle: "Grouped Vertical Columns with Value Labels",
                    xAxisTitle: "Quarter",
                    yAxisTitle: "USD (Millions)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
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

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 4: Horizontal Bar Chart (`BarChart`)

![Horizontal Bar Chart](/showcase/bar.png)

```tsx
// File: src/components/BarChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a stacked Horizontal Bar chart with automatic Y-axis category margin sizing.

import { useEffect, useRef } from "react";
import {
    BarChart,
    ChartCanvasHost,
    CpCategoricalStackMode,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function BarChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new BarChart(
                runtime,
                {
                    title: "Engine Throughput Benchmarks",
                    subtitle: "Stacked Horizontal Bars",
                    xAxisTitle: "Operations / sec (Millions)",
                    yAxisTitle: "Kernel Stage",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                {
                    stackMode: CpCategoricalStackMode.STACKED,
                    categoryFillRatio: 0.72,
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

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onLegendClick: (seriesIdx, nextVisible) => {
                    chart.setSeriesVisible(seriesIdx, nextVisible);
                },
            });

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 5: Dual-Axis Combo Chart (`ComboChart`)

![Dual-Axis Combo Chart](/showcase/combo.png)

```tsx
// File: src/components/ComboChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a Dual-Axis Combo chart combining primary-axis vertical columns
//          with a secondary right-axis conversion rate curve.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    ComboChart,
    CpCategoricalStackMode,
    CpLineSeriesMode,
    CpThemePreset,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ComboChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new ComboChart(
                runtime,
                {
                    title: "Monthly Volume vs. Conversion Yield",
                    subtitle: "Left Y-Axis Columns + Right Secondary Y-Axis Line",
                    xAxisTitle: "Month",
                    yAxisTitle: "Active Sessions (k)",
                    hasSecondaryYAxis: true,
                    secondaryYAxisTitle: "Conversion Yield (%)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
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
                useSecondaryYAxis: true,
                showMarkers: true,
                lineWidth: 2.6,
                values: [3.2, 3.8, 4.1, 4.6, 4.9, 5.4],
            });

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 6: Financial Candlestick & OHLC Chart (`CandlestickChart`)

![Financial Candlestick Chart](/showcase/candle_stick.png)

```tsx
// File: src/components/CandlestickChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a Financial Candlestick OHLC chart validating price invariants
//          and demonstrating live intra-period candle updates.

import { useEffect, useRef } from "react";
import {
    CandlestickChart,
    ChartCanvasHost,
    CpCandleStyle,
    CpThemePreset,
    type OhlcSample,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function CandlestickChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new CandlestickChart(
                runtime,
                {
                    title: "Equities Intraday OHLC",
                    subtitle: "Validated Open-High-Low-Close Candles",
                    xAxisTitle: "Trading Session",
                    yAxisTitle: "Price (USD)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                {
                    style: CpCandleStyle.CANDLESTICK,
                    bodyWidthRatio: 0.68,
                    wickWidthPx: 1.6,
                    hollowBullish: false,
                    showCategoryLabels: true,
                },
            );

            const samples: OhlcSample[] = [];
            let price = 142.0;
            for (let i = 0; i < 30; i++) {
                const open = price;
                const delta = Math.sin(i * 0.5) * 2.8 + Math.cos(i * 1.1) * 1.3;
                const close = Number((open + delta).toFixed(2));
                const high = Number((Math.max(open, close) + 1.4).toFixed(2));
                const low = Number((Math.min(open, close) - 1.3).toFixed(2));
                samples.push({ open, high, low, close, label: `D${i + 1}` });
                price = close;
            }
            chart.setSamples(samples);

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 7: Pie & Annular Doughnut Chart (`PieChart`)

![Pie & Annular Doughnut Chart](/showcase/pie_chart.png)

```tsx
// File: src/components/PieDoughnutChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders an Annular Doughnut chart with an exploded slice, percentage callouts,
//          3D cylinder extrusion, and legend click slice toggling.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    CpRenderDimension,
    CpThemePreset,
    PieChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function PieDoughnutChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new PieChart(
                runtime,
                {
                    title: "Portfolio Asset Allocation",
                    subtitle: "3D Annular Doughnut with Exploded Slice",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    projection3d: { dimension: CpRenderDimension.DIM_3D },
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

            const host = new ChartCanvasHost(canvasRef.current, chart, {
                hoverCrosshair: false,
                onLegendClick: (sliceIdx, nextVisible) => {
                    chart.setSliceVisible(sliceIdx, nextVisible);
                },
            });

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 8: Scientific Matrix Heatmap (`HeatmapChart`)

![Scientific Matrix Heatmap](/showcase/heat_map.png)

```tsx
// File: src/components/HeatmapChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a 6x6 Scientific Matrix Heatmap using the Viridis color ramp
//          with formatted numeric values inside each tile.

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    CpHeatmapPalette,
    CpThemePreset,
    HeatmapChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function HeatmapChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HeatmapChart(
                runtime,
                {
                    title: "Service Latency Correlation Matrix",
                    subtitle: "Viridis Perceptually Uniform Color Ramp",
                    xAxisTitle: "Subsystem",
                    yAxisTitle: "Cluster Node",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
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
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    matrix[r * cols + c] = Number(
                        (Math.exp(-Math.abs(r - c) * 0.48) * 0.9 + 0.08).toFixed(2),
                    );
                }
            }

            chart
                .setRowLabels(["Node 1", "Node 2", "Node 3", "Node 4", "Node 5", "Node 6"])
                .setColumnLabels(["Auth", "Ingest", "Kernel", "Render", "Cache", "Edge"])
                .setMatrix(rows, cols, matrix);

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

### Chart 9: Statistical Histogram (`HistogramChart`)

![Statistical Histogram](/showcase/histogram.png)

```tsx
// File: src/components/HistogramChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Renders a Freedman-Diaconis Statistical Histogram over 5,000 observations
//          and displays the C++23 computed bin count in React state.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpThemePreset,
    HistogramChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function HistogramChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [binSummary, setBinSummary] = useState<string>("");

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HistogramChart(
                runtime,
                {
                    title: "Frame Build Latency Distribution",
                    subtitle: "Freedman-Diaconis Optimal Binning (N = 5,000)",
                    xAxisTitle: "Latency (ms)",
                    yAxisTitle: "Probability Density",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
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

            // Generate 5,000 normal observations via Box-Muller transform
            const samples = new Float64Array(5000);
            let seed = 42;
            const nextRand = () => {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                return Math.max(1e-7, seed / 0xffffffff);
            };
            for (let i = 0; i < samples.length; i++) {
                const z = Math.sqrt(-2 * Math.log(nextRand())) * Math.cos(2 * Math.PI * nextRand());
                samples[i] = 1.45 + z * 0.32;
            }

            chart.setSamples(samples);
            const bins = chart.getBins();
            setBinSummary(`Computed ${bins.length} Freedman-Diaconis bins across 5,000 samples`);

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
            {binSummary && <p className="chart-status">{binSummary}</p>}
        </div>
    );
}
```

---

### Chart 10: Live 1,000 Hz Telemetry Stream (`LiveTelemetryChart`)

![Live Telemetry Stream](/showcase/live_telemetry.png)

```tsx
// File: src/components/LiveTelemetryChartDemo.tsx
// Directory: my-chartplus-app/src/components/
// Purpose: Streams a simulated 1,000 Hz ECG waveform into a lock-free C++23 SpscTelemetryQueue
//          and renders at 60/120 Hz using startLiveLoop().

import { useEffect, useRef } from "react";
import {
    ChartCanvasHost,
    CpChartScaleMode,
    CpDecimationAlgorithm,
    CpLineSeriesMode,
    CpLiveWindowMode,
    CpThemePreset,
    LiveTelemetryChart,
    hexToRgba,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

function sampleEcgMillivolts(sec: number): number {
    const phase = sec % 0.8;
    const p = 0.14 * Math.exp(-Math.pow((phase - 0.16) / 0.03, 2));
    const q = -0.18 * Math.exp(-Math.pow((phase - 0.27) / 0.012, 2));
    const r = 1.25 * Math.exp(-Math.pow((phase - 0.3) / 0.014, 2));
    const s = -0.32 * Math.exp(-Math.pow((phase - 0.33) / 0.014, 2));
    const tw = 0.28 * Math.exp(-Math.pow((phase - 0.52) / 0.055, 2));
    return p + q + r + s + tw + (Math.random() - 0.5) * 0.02;
}

export function LiveTelemetryChartDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new LiveTelemetryChart(
                runtime,
                {
                    title: "ICU Bed 04 — Live ECG Lead II",
                    subtitle: "1,000 Hz Stream via Lock-Free C++23 SPSC Queue",
                    xAxisTitle: "Elapsed Time (s)",
                    yAxisTitle: "Potential (mV)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    scaleMode: CpChartScaleMode.LIVE_SLIDING,
                    liveStreamConfig: {
                        windowMode: CpLiveWindowMode.SLIDING_DURATION,
                        windowDuration: 4.0,
                        yHeadroomRatio: 0.14,
                        includeZeroOrigin: true,
                        adaptiveGridDensity: true,
                    },
                },
                {
                    name: "Lead II (mV)",
                    color: hexToRgba("#22d3ee"),
                    mode: CpLineSeriesMode.LINE_ONLY,
                    decimation: CpDecimationAlgorithm.LTTB,
                    maxRenderPoints: 2000,
                    maxRetainedSamples: 65536,
                    lineWidth: 2.2,
                },
                32768,
            );

            // Seed 1 second of ECG data before first frame
            let t = 0.0;
            for (let i = 0; i < 1000; i++) {
                t += 0.001;
                chart.pushSample(t, sampleEcgMillivolts(t));
            }
            chart.flushQueue(4096);

            let lastTime = performance.now();
            const host = new ChartCanvasHost(canvasRef.current, chart, {
                onBeforeRender: () => {
                    const now = performance.now();
                    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
                    lastTime = now;
                    const steps = Math.max(1, Math.round(dt * 1000));
                    for (let i = 0; i < steps; i++) {
                        t += 0.001;
                        chart.pushSample(t, sampleEcgMillivolts(t));
                    }
                    chart.flushQueue(4096);
                },
            });
            host.startLiveLoop();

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

    return (
        <div className="chart-card">
            <canvas ref={canvasRef} className="chart-canvas" />
        </div>
    );
}
```

---

## Step 5: Wire Up `src/App.tsx`, `src/index.css`, and `src/main.tsx`

Now connect all 10 components into `src/App.tsx` so you can switch between them in your browser:

```tsx
// File: src/App.tsx
// Directory: my-chartplus-app/src/
// Purpose: Root React component providing a dropdown selector to view all 10 chart demos.

import { useState } from "react";
import { LineAreaChartDemo } from "./components/LineAreaChartDemo";
import { ScatterClusterChartDemo } from "./components/ScatterClusterChartDemo";
import { ColumnChartDemo } from "./components/ColumnChartDemo";
import { BarChartDemo } from "./components/BarChartDemo";
import { ComboChartDemo } from "./components/ComboChartDemo";
import { CandlestickChartDemo } from "./components/CandlestickChartDemo";
import { PieDoughnutChartDemo } from "./components/PieDoughnutChartDemo";
import { HeatmapChartDemo } from "./components/HeatmapChartDemo";
import { HistogramChartDemo } from "./components/HistogramChartDemo";
import { LiveTelemetryChartDemo } from "./components/LiveTelemetryChartDemo";

type ChartKey =
    | "line"
    | "scatter"
    | "column"
    | "bar"
    | "combo"
    | "candlestick"
    | "pie"
    | "heatmap"
    | "histogram"
    | "live";

export default function App() {
    const [selected, setSelected] = useState<ChartKey>("line");

    return (
        <div className="app-shell">
            <header className="app-header">
                <h1>ChartplusJS + React + TypeScript</h1>
                <select
                    value={selected}
                    onChange={(e) => setSelected(e.target.value as ChartKey)}
                >
                    <option value="line">1. Line & Area Chart</option>
                    <option value="scatter">2. Scatter Cluster Plot</option>
                    <option value="column">3. Vertical Column Chart</option>
                    <option value="bar">4. Horizontal Bar Chart</option>
                    <option value="combo">5. Dual-Axis Combo Chart</option>
                    <option value="candlestick">6. Candlestick & OHLC</option>
                    <option value="pie">7. Pie & Doughnut Chart</option>
                    <option value="heatmap">8. Matrix Heatmap</option>
                    <option value="histogram">9. Statistical Histogram</option>
                    <option value="live">10. Live 1,000 Hz Telemetry</option>
                </select>
            </header>

            <main className="app-main">
                {selected === "line" && <LineAreaChartDemo />}
                {selected === "scatter" && <ScatterClusterChartDemo />}
                {selected === "column" && <ColumnChartDemo />}
                {selected === "bar" && <BarChartDemo />}
                {selected === "combo" && <ComboChartDemo />}
                {selected === "candlestick" && <CandlestickChartDemo />}
                {selected === "pie" && <PieDoughnutChartDemo />}
                {selected === "heatmap" && <HeatmapChartDemo />}
                {selected === "histogram" && <HistogramChartDemo />}
                {selected === "live" && <LiveTelemetryChartDemo />}
            </main>
        </div>
    );
}
```

Replace `src/index.css` so the `<canvas>` container has a clean layout and explicit height:

```css
/* File: src/index.css */
/* Directory: my-chartplus-app/src/ */
/* Purpose: Styles the page shell and gives the HTML5 <canvas> an explicit responsive height. */

* {
    box-sizing: border-box;
}

body {
    margin: 0;
    font-family: system-ui, -apple-system, sans-serif;
    background: #091428;
    color: #f5f7fa;
}

.app-shell {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

.app-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    padding: 14px 24px;
    background: #0b1d3a;
    border-bottom: 1px solid #1d355c;
}

.app-header h1 {
    margin: 0;
    font-size: 1.1rem;
}

.app-header select {
    background: #122b54;
    color: #f5f7fa;
    border: 1px solid #38bdf8;
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 0.9rem;
}

.app-main {
    flex: 1;
    padding: 20px 24px;
}

.chart-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.chart-canvas {
    width: 100%;
    height: 520px;
    display: block;
    border-radius: 12px;
    border: 1px solid #1d355c;
}

.chart-status {
    margin: 0;
    font-size: 0.85rem;
    color: #7dd3fc;
}
```

Confirm `src/main.tsx` mounts `<App />`:

```tsx
// File: src/main.tsx
// Directory: my-chartplus-app/src/
// Purpose: Mounts the root React <App /> component into #root inside index.html.

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
```

---

## Step 6: Run Your App with `pnpm`!

Start the Vite development server:

```bash
pnpm dev
```

Open **`http://localhost:5173`** in your browser. When you're ready to build for production:

```bash
pnpm build
pnpm preview
```
