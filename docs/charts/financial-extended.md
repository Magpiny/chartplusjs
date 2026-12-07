# 11–14. Financial Extended Charts

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Heikin-Ashi • Renko • Kagi • Volume Profile</span>
</div>

All four financial extended charts share the same Vite + React + TypeScript + `pnpm` project setup (`pnpm create vite@latest financial-charts --template react-ts && cd financial-charts && pnpm install && pnpm add chartplusjs`, with `optimizeDeps: { exclude: ["chartplusjs"] }` in `vite.config.ts` and `src/lib/chartplus.ts` exporting `getChartplusRuntime()`).

---

## 11. Heikin-Ashi Chart

![Heikin-Ashi Chart](/showcase/heikin_ashi.png)

`HeikinAshiChart` averages each OHLC session in C++23 to smooth out choppy intraday noise and reveal sustained trends.

```tsx
// File: src/components/HeikinAshiDemo.tsx
// Directory: financial-charts/src/components/
// Purpose: Renders a trend-smoothed Heikin-Ashi candlestick chart in React + TypeScript.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, HeikinAshiChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function HeikinAshiDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new HeikinAshiChart(runtime, {
                title: "Heikin-Ashi Trend View",
                xAxisTitle: "Session",
                yAxisTitle: "Price (USD)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
            });

            chart.setSamples([
                { label: "D1", open: 142.0, high: 146.5, low: 140.8, close: 145.2 },
                { label: "D2", open: 145.2, high: 149.0, low: 144.1, close: 148.4 },
                { label: "D3", open: 148.4, high: 151.2, low: 147.0, close: 150.6 },
                { label: "D4", open: 150.6, high: 151.8, low: 146.9, close: 147.5 },
                { label: "D5", open: 147.5, high: 149.4, low: 145.0, close: 146.2 },
            ]);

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

## 12. Renko Brick Chart

![Renko Brick Chart](/showcase/renko.png)

`RenkoChart` ignores time and plots a new brick only when price moves by at least `brickSize`.

```tsx
// File: src/components/RenkoDemo.tsx
// Directory: financial-charts/src/components/
// Purpose: Renders a time-independent Renko brick chart using fixed $2.00 bricks.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, RenkoChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function RenkoDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new RenkoChart(
                runtime,
                {
                    title: "Renko Bricks (Brick Size = $2.00)",
                    yAxisTitle: "Price (USD)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                2.0,
            );

            chart.setPrices([100, 102.4, 105.1, 107.6, 104.8, 101.9, 104.2, 108.5, 111.0]);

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

## 13. Kagi Reversal Chart

![Kagi Reversal Chart](/showcase/kagi.png)

`KagiChart` tracks supply-and-demand shifts with thick Yang (bullish) and thin Yin (bearish) segments triggered by a percentage or fixed-point reversal threshold.

```tsx
// File: src/components/KagiDemo.tsx
// Directory: financial-charts/src/components/
// Purpose: Renders a Kagi reversal chart with a 3% reversal threshold.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, KagiChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function KagiDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new KagiChart(
                runtime,
                {
                    title: "Kagi Reversal (3% Threshold)",
                    yAxisTitle: "Price (USD)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                true, // usePercentage
                3.0,  // reversalValue (%)
            );

            chart.setPrices([100, 104, 109, 104, 101, 106, 113, 108, 115]);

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

## 14. Volume Profile Chart

![Volume Profile Chart](/showcase/volume_profile.png)

`VolumeProfileChart` aggregates trading volume by price level and highlights the **Point of Control (POC)** and **Value Area (70%)**.

```tsx
// File: src/components/VolumeProfileDemo.tsx
// Directory: financial-charts/src/components/
// Purpose: Renders a horizontal Volume-by-Price profile chart with 18 price buckets.

import { useEffect, useRef } from "react";
import { ChartCanvasHost, CpThemePreset, VolumeProfileChart } from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function VolumeProfileDemo() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new VolumeProfileChart(
                runtime,
                {
                    title: "Session Volume Profile (POC + 70% Value Area)",
                    xAxisTitle: "Volume",
                    yAxisTitle: "Price (USD)",
                    themePreset: CpThemePreset.MIDNIGHT_PRO,
                },
                18,  // rowCount
                0.7, // valueAreaRatio
            );

            chart.setBars([
                { open: 100, high: 104, low: 99, close: 103, volume: 18500 },
                { open: 103, high: 107, low: 102, close: 106, volume: 32400 },
                { open: 106, high: 108, low: 104, close: 105, volume: 27900 },
                { open: 105, high: 109, low: 103, close: 108, volume: 21100 },
            ]);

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
