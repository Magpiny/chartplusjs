# 6. Financial Candlestick & OHLC Chart (`CandlestickChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_CANDLESTICK</span>
  <span class="cp-pill">Strict OHLC Validation + Live Intra-Bar Ticks</span>
</div>

![Financial Candlestick & OHLC Chart](/showcase/candle_stick.png)

`CandlestickChart` renders financial Open-High-Low-Close (OHLC) price action as either Japanese candlesticks (`CpCandleStyle.CANDLESTICK`) or classic tick bars (`CpCandleStyle.OHLC_BAR`), in 2D or extruded 3D (`CpRenderDimension.DIM_3D`), with live intra-period updates via `updateLastSample()` and `appendSample()`.

::: warning Price Invariant Rule
Every `OhlcSample` is strictly validated by the C++23 engine and **must** satisfy:
`high >= Math.max(open, close) >= Math.min(open, close) >= low`.
Passing invalid bounds throws a `ChartplusError` (`CpStatus.INVALID_ARGUMENT`).
:::

---

## Step 1: Create the Project with `pnpm` & Vite

Open your terminal and scaffold a brand-new React + TypeScript project using `pnpm`:

```bash
pnpm create vite@latest candlestick-chart-demo --template react-ts
cd candlestick-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

Create `src/lib/chartplus.ts` and `src/components/FinancialCandlestickChart.tsx` so your folder looks like this:

```text
candlestick-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── FinancialCandlestickChart.tsx
```

---

## Step 2: Add Every File (Copy & Paste Ready)

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: candlestick-chart-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling
//          so its .wasm binary URL resolves cleanly in dev and production builds.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    optimizeDeps: {
        exclude: ["chartplusjs"],
    },
});
```

### 2. `src/vite-env.d.ts`

```ts
// File: src/vite-env.d.ts
// Directory: candlestick-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: candlestick-chart-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once for the entire app.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/FinancialCandlestickChart.tsx`

```tsx
// File: src/components/FinancialCandlestickChart.tsx
// Directory: candlestick-chart-demo/src/components/
// Purpose: Renders an interactive OHLC / Japanese Candlestick chart in React + TypeScript
//          with buttons to switch between Candlestick & OHLC bars, toggle 2D/3D mode,
//          and simulate live intra-candle market ticks via updateLastSample().

import { useEffect, useRef, useState } from "react";
import {
    CandlestickChart,
    ChartCanvasHost,
    CpCandleStyle,
    CpRenderDimension,
    CpThemePreset,
    hexToRgba,
    type OhlcSample,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

const INITIAL_SESSIONS: OhlcSample[] = [
    { label: "09:30", open: 182.4, high: 185.1, low: 181.8, close: 184.6 },
    { label: "10:00", open: 184.6, high: 186.9, low: 183.9, close: 186.2 },
    { label: "10:30", open: 186.2, high: 186.7, low: 183.1, close: 183.7 },
    { label: "11:00", open: 183.7, high: 184.8, low: 181.2, close: 181.9 },
    { label: "11:30", open: 181.9, high: 185.4, low: 181.5, close: 185.0 },
    { label: "12:00", open: 185.0, high: 188.2, low: 184.7, close: 187.6 },
    { label: "12:30", open: 187.6, high: 189.0, low: 186.1, close: 186.8 },
    { label: "13:00", open: 186.8, high: 190.4, low: 186.5, close: 189.9 },
    { label: "13:30", open: 189.9, high: 191.2, low: 188.0, close: 188.5 },
    { label: "14:00", open: 188.5, high: 192.6, low: 188.2, close: 192.1 },
];

export function FinancialCandlestickChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<CandlestickChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);
    const lastCandleRef = useRef<OhlcSample>({ ...INITIAL_SESSIONS[INITIAL_SESSIONS.length - 1]! });

    const [candleStyle, setCandleStyle] = useState<"candlestick" | "ohlc">("candlestick");
    const [is3D, setIs3D] = useState(false);

    // 1. Mount and initialize the WASM CandlestickChart once
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new CandlestickChart(
                runtime,
                {
                    title: "TECH / USD — 30-Minute Intraday Price Action",
                    subtitle: "Validated OHLC Invariants + Live Intra-Period Tick Updates",
                    xAxisTitle: "Trading Window (EST)",
                    yAxisTitle: "Price (USD)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showGrid: true,
                    showLegend: false,
                },
                {
                    style: CpCandleStyle.CANDLESTICK,
                    bodyWidthRatio: 0.62,
                    wickWidthPx: 1.8,
                    hollowBullish: false,
                    showCategoryLabels: true,
                    bullishColor: hexToRgba("#22c55e"),
                    bearishColor: hexToRgba("#ef4444"),
                },
            );

            chart.setSamples(INITIAL_SESSIONS);

            const host = new ChartCanvasHost(canvasRef.current, chart);
            chartRef.current = chart;
            hostRef.current = host;

            cleanup = () => {
                chartRef.current = null;
                hostRef.current = null;
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    // 2. Sync React controls (Candlestick vs OHLC, 2D vs 3D) without recreating WASM handles
    useEffect(() => {
        const chart = chartRef.current;
        const host = hostRef.current;
        if (!chart || !host) return;

        chart.setOptions({
            style: candleStyle === "candlestick" ? CpCandleStyle.CANDLESTICK : CpCandleStyle.OHLC_BAR,
            bodyWidthRatio: 0.62,
            wickWidthPx: 1.8,
            hollowBullish: false,
            showCategoryLabels: true,
            bullishColor: hexToRgba("#22c55e"),
            bearishColor: hexToRgba("#ef4444"),
        });

        chart.setConfig({
            title: "TECH / USD — 30-Minute Intraday Price Action",
            subtitle: "Validated OHLC Invariants + Live Intra-Period Tick Updates",
            xAxisTitle: "Trading Window (EST)",
            yAxisTitle: "Price (USD)",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            showGrid: true,
            showLegend: false,
            projection3d: {
                dimension: is3D ? CpRenderDimension.DIM_3D : CpRenderDimension.DIM_2D,
                depthPixels: 12,
                angleDeg: 35,
            },
        });

        host.requestRender();
    }, [candleStyle, is3D]);

    // 3. Simulate a live intra-bar price tick while preserving OHLC invariants
    const handleSimulateTick = () => {
        const chart = chartRef.current;
        const host = hostRef.current;
        if (!chart || !host) return;

        const current = lastCandleRef.current;
        const delta = (Math.random() - 0.48) * 1.8;
        const nextClose = Number((current.close + delta).toFixed(2));
        const updated: OhlcSample = {
            ...current,
            close: nextClose,
            high: Math.max(current.high, current.open, nextClose),
            low: Math.min(current.low, current.open, nextClose),
        };

        lastCandleRef.current = updated;
        chart.updateLastSample(updated);
        host.requestRender();
    };

    return (
        <div>
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                <button
                    type="button"
                    onClick={() =>
                        setCandleStyle((prev) => (prev === "candlestick" ? "ohlc" : "candlestick"))
                    }
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Style: {candleStyle === "candlestick" ? "Japanese Candlestick" : "OHLC Tick Bar"}
                </button>
                <button
                    type="button"
                    onClick={() => setIs3D((prev) => !prev)}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Projection: {is3D ? "3D Extruded" : "2D Flat"}
                </button>
                <button
                    type="button"
                    onClick={handleSimulateTick}
                    style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer" }}
                >
                    Simulate Live Price Tick (14:00 Candle)
                </button>
            </div>

            <canvas
                ref={canvasRef}
                style={{ width: "100%", height: 500, display: "block", borderRadius: 12 }}
            />
        </div>
    );
}
```

### 5. `src/App.tsx`

```tsx
// File: src/App.tsx
// Directory: candlestick-chart-demo/src/
// Purpose: Root React component mounting the FinancialCandlestickChart demo.

import { FinancialCandlestickChart } from "./components/FinancialCandlestickChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>6. Financial Candlestick & OHLC Chart</h1>
            <FinancialCandlestickChart />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

Open the localhost URL printed by Vite. Click **Style** to switch between Japanese candlesticks and OHLC tick bars, **Projection** to extrude 3D candle bodies, or **Simulate Live Price Tick** to watch the 14:00 candle update in real time.

---

## `CandlestickOptions` & `OhlcSample` Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `style` | `CpCandleStyle \| "candlestick" \| "ohlc"` | `"candlestick"` | Japanese filled bodies + wicks or classic left/right OHLC ticks. |
| `bodyWidthRatio` | `number` | `0.62` | Candle body width as a fraction of the time slot (`(0, 1]`). |
| `wickWidthPx` | `number` | `1.5` | Stroke width of high-low wicks in CSS pixels. |
| `hollowBullish` | `boolean` | `false` | Draws bullish (`close >= open`) candles with hollow interiors when `true`. |
| `showCategoryLabels` | `boolean` | `true` | Displays `sample.label` timestamps along the X-axis. |
| `bullishColor` | `ColorInput` | `#22c55e` | Color for upward (`close >= open`) sessions. |
| `bearishColor` | `ColorInput` | `#ef4444` | Color for downward (`close < open`) sessions. |
