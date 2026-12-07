# Exporting SVG, PNG, PDF & Clipboard

<div class="cp-badge-row">
  <span class="cp-pill">Vite + React + TypeScript + pnpm</span>
  <span class="cp-pill">Vector SVG & PDF 1.4</span>
  <span class="cp-pill">HiDPI PNG & Safari-Safe Clipboard</span>
</div>

Every ChartplusJS chart — all 28 of them — can be exported directly from WebAssembly into **vector SVG**, **vector PDF** (single-page or multi-page reports), **Retina PNG**, or copied straight to the user's **clipboard**, with zero external libraries or server round-trips.

---

## Step 1: Create a React + TypeScript Project with `pnpm`

```bash
pnpm create vite@latest export-charts-demo --template react-ts
cd export-charts-demo
pnpm install
pnpm add chartplusjs
```

```text
export-charts-demo/
├── vite.config.ts
└── src/
    ├── vite-env.d.ts
    ├── App.tsx
    ├── lib/
    │   └── chartplus.ts
    └── components/
        └── ExportableLineChart.tsx
```

---

## Step 2: Add Every File

### 1. `vite.config.ts`

```ts
// File: vite.config.ts
// Directory: export-charts-demo/
// Purpose: Configures Vite for React and excludes chartplusjs from pre-bundling.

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
// Directory: export-charts-demo/src/
// Purpose: Enables Vite asset URL imports such as "chartplusjs/wasm?url" in TypeScript.

/// <reference types="vite/client" />
```

### 3. `src/lib/chartplus.ts`

```ts
// File: src/lib/chartplus.ts
// Directory: export-charts-demo/src/lib/
// Purpose: Loads and caches the ChartplusJS WebAssembly runtime once.

import wasmUrl from "chartplusjs/wasm?url";
import { initChartplus, type ChartplusRuntime } from "chartplusjs";

export function getChartplusRuntime(): Promise<ChartplusRuntime> {
    return initChartplus({ wasmUrl });
}
```

### 4. `src/components/ExportableLineChart.tsx`

```tsx
// File: src/components/ExportableLineChart.tsx
// Directory: export-charts-demo/src/components/
// Purpose: Renders a LineChart with one-click Download SVG, Download PNG (2x Retina),
//          Download PDF, and Copy to Clipboard buttons.

import { useEffect, useRef, useState } from "react";
import {
    ChartCanvasHost,
    CpLineSeriesMode,
    CpPdfOrientation,
    CpPdfPageSize,
    CpThemePreset,
    LineChart,
    copyChartToClipboard,
    downloadPdf,
    downloadPng,
    downloadSvg,
} from "chartplusjs";
import { getChartplusRuntime } from "../lib/chartplus";

export function ExportableLineChart() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<LineChart | null>(null);
    const [status, setStatus] = useState<string>("Ready to export");

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        (async () => {
            const runtime = await getChartplusRuntime();
            if (cancelled || !canvasRef.current) return;

            const chart = new LineChart(runtime, {
                title: "Quarterly Revenue Trend",
                subtitle: "Export crisp vector SVG/PDF or 2x Retina PNG directly in the browser",
                xAxisTitle: "Month",
                yAxisTitle: "Revenue ($k)",
                themePreset: CpThemePreset.MIDNIGHT_PRO,
                showGrid: true,
                showLegend: true,
            });

            chart.addSeries(
                {
                    name: "Recurring Revenue",
                    color: "#38bdf8",
                    mode: CpLineSeriesMode.AREA_FILLED,
                    lineWidth: 2.2,
                },
                [
                    { x: 1, y: 120 },
                    { x: 2, y: 142 },
                    { x: 3, y: 168 },
                    { x: 4, y: 195 },
                    { x: 5, y: 234 },
                    { x: 6, y: 278 },
                ],
            );

            const host = new ChartCanvasHost(canvasRef.current, chart);
            chartRef.current = chart;

            cleanup = () => {
                chartRef.current = null;
                host.dispose();
                chart.dispose();
            };
        })();

        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, []);

    const exportViewport = { width: 1200, height: 675 };

    const handleSvg = () => {
        if (!chartRef.current) return;
        downloadSvg(chartRef.current, exportViewport, "revenue-trend.svg", {
            svgResponsive: true,
            title: "Quarterly Revenue Trend",
        });
        setStatus("Downloaded revenue-trend.svg");
    };

    const handlePng = () => {
        if (!chartRef.current) return;
        downloadPng(chartRef.current, exportViewport, "revenue-trend-2x.png", {
            scale: 2,
        });
        setStatus("Downloaded revenue-trend-2x.png (2400×1350)");
    };

    const handlePdf = () => {
        if (!chartRef.current) return;
        downloadPdf(chartRef.current, exportViewport, "revenue-trend.pdf", {
            pdfPageSize: CpPdfPageSize.A4,
            pdfOrientation: CpPdfOrientation.LANDSCAPE,
            title: "Quarterly Revenue Trend",
            author: "ChartplusJS",
        });
        setStatus("Downloaded revenue-trend.pdf");
    };

    const handleCopy = async () => {
        if (!chartRef.current) return;
        try {
            const format = await copyChartToClipboard(chartRef.current, exportViewport, {
                scale: 2,
            });
            setStatus(`Copied chart to clipboard as ${format.toUpperCase()}!`);
        } catch (err) {
            setStatus(`Clipboard copy failed: ${(err as Error).message}`);
        }
    };

    return (
        <div>
            <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
                <button type="button" onClick={handleSvg}>Download SVG</button>
                <button type="button" onClick={handlePng}>Download 2x PNG</button>
                <button type="button" onClick={handlePdf}>Download PDF (A4)</button>
                <button type="button" onClick={handleCopy}>Copy to Clipboard</button>
                <span style={{ color: "#38bdf8", fontSize: 14 }}>{status}</span>
            </div>
            <canvas
                ref={canvasRef}
                style={{ width: "100%", height: 480, display: "block", borderRadius: 12 }}
            />
        </div>
    );
}
```

### 5. `src/App.tsx`

```tsx
// File: src/App.tsx
// Directory: export-charts-demo/src/
// Purpose: Root React component mounting ExportableLineChart.

import { ExportableLineChart } from "./components/ExportableLineChart";

export default function App() {
    return (
        <main style={{ minHeight: "100vh", padding: 24, background: "#091428", color: "#f5f7fa" }}>
            <h1 style={{ marginTop: 0 }}>Exporting SVG, PNG, PDF & Clipboard</h1>
            <ExportableLineChart />
        </main>
    );
}
```

---

## Multi-Page PDF Reports (`PdfDocument`)

Need to combine multiple charts into a single downloadable PDF report? Use `PdfDocument`:

```ts
// File: src/lib/buildPdfReport.ts
// Directory: export-charts-demo/src/lib/
// Purpose: Combines multiple charts into one multi-page vector PDF using PdfDocument.

import {
    CpPdfOrientation,
    CpPdfPageSize,
    PdfDocument,
    type ChartBase,
    type ChartplusRuntime,
} from "chartplusjs";

export function buildMultiPagePdf(runtime: ChartplusRuntime, charts: readonly ChartBase[]): Uint8Array {
    using doc = new PdfDocument(runtime, {
        pdfPageSize: CpPdfPageSize.A4,
        pdfOrientation: CpPdfOrientation.LANDSCAPE,
        title: "Executive Analytics Report",
    });

    const viewport = { width: 1200, height: 675 };
    for (const chart of charts) {
        const frame = chart.buildFrame(viewport);
        doc.addFrame(frame);
    }

    return doc.finalize();
}
```

---

## `ExportOptions` Quick Reference

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `scale` | `number` | `1.0` | Raster scale multiplier for PNG (`2` = Retina). |
| `transparentBackground` | `boolean` | `false` | Omits the solid background fill rectangle. |
| `deterministic` | `boolean` | `false` | Produces byte-for-byte repeatable SVG/PDF output. |
| `svgResponsive` | `boolean` | `false` | Uses responsive `viewBox` without fixed pixel width/height. |
| `pdfPageSize` | `CpPdfPageSize` | `VIEWPORT` | `VIEWPORT`, `A4`, `LETTER`, or `CUSTOM_MM`. |
| `pdfOrientation` | `CpPdfOrientation` | `AUTO` | `AUTO`, `PORTRAIT`, or `LANDSCAPE`. |
| `fontHandle` | `number` | `0` | Optional `FontFace.fromBytes(runtime, ttfBytes).rawHandle` for custom embedded fonts. |
