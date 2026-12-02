# 9. Statistical Histogram (`HistogramChart`)

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Kernel: CP_CHART_HISTOGRAM</span>
  <span class="cp-pill">Sturges • Scott • Freedman-Diaconis • Probability Density</span>
</div>

![Statistical Histogram](/showcase/histogram.png)

`HistogramChart` partitions raw continuous `Float64Array` or `number[]` observations into contiguous intervals in C++23 using **Sturges**, **Scott**, **Freedman-Diaconis**, or **Fixed Count** rules, supporting raw frequency counts (`COUNT`), relative frequency (`PROBABILITY`), or probability density (`DENSITY`), and exposing computed bins back to TypeScript via `chart.getBins()`.

---

## Step 1: Create the Project with `pnpm` & Vite

```bash
pnpm create vite@latest histogram-chart-demo --template react-ts
cd histogram-chart-demo
pnpm install
pnpm add chartplusjs
```

### Project Directory Layout

Create `src/lib/chartplus.ts` and `src/components/LatencyDistributionHistogram.tsx` so your folder looks like this:

```text
histogram-chart-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── LatencyDistributionHistogram.tsx
```

---

## Step 2: Add Every File (Copy & Paste Ready)

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: histogram-chart-demo/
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
// Directory: histogram-chart-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: histogram-chart-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once for the entire app.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/LatencyDistributionHistogram.tsx`

```tsx
// File: src/components/LatencyDistributionHistogram.tsx
// Directory: histogram-chart-demo/src/components/
// Purpose: Generates 2,500 Gaussian API response-time samples via Box-Muller transform,
//          bins them in WebAssembly with HistogramChart, lets the user switch binning
//          estimators and normalizations, and inspects chart.getBins() in React state.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpHistogramBinRule,
    CpHistogramNormalization,
    CpThemePreset,
    hexToRgba,
    HistogramChart,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

// Deterministic pseudo-random Gaussian sample generator (N = 2,500)
function generateGaussianSamples(count: number, mean: number, stdDev: number): Float64Array {
    const out = new Float64Array(count);
    let seed = 42;
    const nextRand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return Math.max(seed / 0x100000000, 1e-9);
    };
    for (let i = 0; i < count; i += 2) {
        const u1 = nextRand();
        const u2 = nextRand();
        const mag = stdDev * Math.sqrt(-2.0 * Math.log(u1));
        out[i] = mean + mag * Math.cos(2.0 * Math.PI * u2);
        if (i + 1 < count) {
            out[i + 1] = mean + mag * Math.sin(2.0 * Math.PI * u2);
        }
    }
    return out;
}

const SAMPLES = generateGaussianSamples(2500, 48.0, 9.5);

type RuleChoice = "freedman-diaconis" | "sturges" | "scott" | "fixed";
type NormChoice = "count" | "probability" | "density";

const RULE_MAP: Record<RuleChoice, CpHistogramBinRule> = {
    "freedman-diaconis": CpHistogramBinRule.FREEDMAN_DIACONIS,
    sturges: CpHistogramBinRule.STURGES,
    scott: CpHistogramBinRule.SCOTT,
    fixed: CpHistogramBinRule.FIXED_COUNT,
};

const NORM_MAP: Record<NormChoice, CpHistogramNormalization> = {
    count: CpHistogramNormalization.COUNT,
    probability: CpHistogramNormalization.PROBABILITY,
    density: CpHistogramNormalization.DENSITY,
};

export function LatencyDistributionHistogram() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<HistogramChart | null>(null);
    const hostRef = useRef<ChartCanvasHost | null>(null);

    const [binRule, setBinRule] = useState<RuleChoice>("freedman-diaconis");
    const [normalization, setNormalization] = useState<NormChoice>("density");
    const [binSummary, setBinSummary] = useState<string>("Loading WebAssembly...");

    // 1. Mount and feed the 2,500 continuous samples once
    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HistogramChart(
                runtime,
                {
                    title: "API Response Time Distribution (N = 2,500)",
                    subtitle: "C++23 Automatic Interval Partitioning & Density Scaling",
                    xAxisTitle: "Response Latency (ms)",
                    yAxisTitle: "Probability Density",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                    showGrid: true,
                    showLegend: true,
                },
                {
                    seriesName: "Gateway Latency (ms)",
                    binRule: CpHistogramBinRule.FREEDMAN_DIACONIS,
                    normalization: CpHistogramNormalization.DENSITY,
                    fixedBinCount: 24,
                    maxBinCount: 64,
                    binGapPx: 1.5,
                    color: hexToRgba("#38bdf8"),
                    showBinLabels: false,
                },
            );

            chart.setSamples(SAMPLES);

            const bins = chart.getBins();
            setBinSummary(
                `Computed ${bins.length} contiguous bins spanning [${bins[0]?.lower.toFixed(1)} ms, ${bins[bins.length - 1]?.upper.toFixed(1)} ms]`,
            );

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

    // 2. Recompute histogram bins in C++ whenever the estimator or Y-scale changes
    useEffect(() => {
        const chart = chartRef.current;
        const host = hostRef.current;
        if (!chart || !host) return;

        chart.setOptions({
            seriesName: "Gateway Latency (ms)",
            binRule: RULE_MAP[binRule],
            normalization: NORM_MAP[normalization],
            fixedBinCount: 24,
            maxBinCount: 64,
            binGapPx: 1.5,
            color: hexToRgba("#38bdf8"),
            showBinLabels: binRule === "sturges",
        });

        chart.setConfig({
            title: "API Response Time Distribution (N = 2,500)",
            subtitle: "C++23 Automatic Interval Partitioning & Density Scaling",
            xAxisTitle: "Response Latency (ms)",
            yAxisTitle:
                normalization === "count"
                    ? "Sample Count"
                    : normalization === "probability"
                      ? "Relative Probability"
                      : "Probability Density",
            themePreset: CpThemePreset.MIDNIGHT_PRO,
            showGrid: true,
            showLegend: true,
        });

        const bins = chart.getBins();
        if (bins.length > 0) {
            setBinSummary(
                `Computed ${bins.length} contiguous bins spanning [${bins[0]!.lower.toFixed(1)} ms, ${bins[bins.length - 1]!.upper.toFixed(1)} ms]`,
            );
        }

        host.requestRender();
    }, [binRule, normalization]);

    return (
        <div>
            <div style={{ display: "flex", gap: 16, marginBottom: 12, flexWrap: "wrap", alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>Binning Rule:</span>
                    <select
                        value={binRule}
                        onChange={(e) => setBinRule(e.target.value as RuleChoice)}
                        style={{ padding: "8px 12px", borderRadius: 8 }}
                    >
                        <option value="freedman-diaconis">Freedman-Diaconis (IQR)</option>
                        <option value="scott">Scott (StdDev)</option>
                        <option value="sturges">Sturges (Log2 N)</option>
                        <option value="fixed">Fixed Count (24 Bins)</option>
                    </select>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>Y Normalization:</span>
                    <select
                        value={normalization}
                        onChange={(e) => setNormalization(e.target.value as NormChoice)}
                        style={{ padding: "8px 12px", borderRadius: 8 }}
                    >
                        <option value="density">Probability Density</option>
                        <option value="probability">Relative Probability</option>
                        <option value="count">Raw Frequency Count</option>
                    </select>
                </label>

                <span style={{ color: "#38bdf8", fontSize: 14 }}>{binSummary}</span>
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
// Directory: histogram-chart-demo/src/
// Purpose: Root React component mounting the LatencyDistributionHistogram demo.

import { LatencyDistributionHistogram } from "./components/LatencyDistributionHistogram";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>9. Statistical Histogram</h1>
            <LatencyDistributionHistogram />
        </main>
    );
}
```

---

## Step 3: Start the Dev Server

```bash
pnpm dev
```

Switch **Binning Rule** between Freedman-Diaconis, Scott, Sturges, and Fixed Count, or switch **Y Normalization** between Density, Probability, and Count to see the C++23 kernel repartition all 2,500 observations instantaneously.

---

## `HistogramOptions` Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `seriesName` | `string` | `"Distribution"` | Legend label for the histogram series. |
| `binRule` | `CpHistogramBinRule \| "sturges" \| "scott" \| "freedman-diaconis" \| "fixed"` | `"sturges"` | Statistical bin-width estimator. |
| `normalization` | `CpHistogramNormalization \| "count" \| "probability" \| "density"` | `"count"` | Y-axis scaling mode. |
| `fixedBinCount` | `number` | `20` | Exact bin count when `binRule` is `"fixed"` (`FIXED_COUNT`). |
| `maxBinCount` | `number` | `128` | Safety cap preventing degenerate micro-bins on extreme outliers. |
| `binGapPx` | `number` | `1.0` | Horizontal pixel gap between adjacent histogram bars. |
| `color` | `ColorInput` | Theme primary | Bar fill color (`#hex` or RGBA). |
| `showBinLabels` | `boolean` | `false` | Prints numeric counts/densities above each histogram bar. |
