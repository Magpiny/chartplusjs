# chartplusjs

[![npm version](https://img.shields.io/npm/v/chartplusjs?color=0284c7&label=npm)](https://www.npmjs.com/package/chartplusjs)
[![CI](https://github.com/Magpiny/chartplusjs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Magpiny/chartplusjs/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-68%25%20overall%20%7C%2087%25%20charts-22c55e)](https://github.com/Magpiny/chartplusjs/actions/workflows/ci.yml)
[![User & Technical Docs](https://img.shields.io/badge/docs-magpiny.github.io%2Fchartplusjs-0b1d3a)](https://magpiny.github.io/chartplusjs/)
[![License](https://img.shields.io/badge/license-Apache--2.0-38bdf8)](./LICENSE)
[![Socket Badge](https://badge.socket.dev/npm/package/chartplusjs/1.9.2)](https://badge.socket.dev/npm/package/chartplusjs/1.9.2)

**Charts that stay silky smooth — whether you are plotting 12 monthly sales numbers or 100,000 live sensor readings.**

Most web charting libraries feel great right up until your product succeeds. Suddenly your users zoom into a year of financial candles, stream real-time telemetry from a device, or try to export a crisp report to PDF — and the browser tab starts to stutter.

We built **ChartplusJS** because data visualization on the web shouldn't force you to choose between beauty and speed. Under the hood, a fast WebAssembly engine does all the heavy math while you write clean, friendly TypeScript. There are **zero runtime dependencies**, **30 chart types out of the box**, and one-line **SVG, PNG, and PDF export**.

### Documentation & Live Playground

- 📖 **Library Documentation:** **https://magpiny.github.io/chartplusjs/**
- 🎮 **Interactive Live Playground:** **https://magpiny.github.io/chartplusjs/playground**
- 🛠️ **Technical API Reference (TypeDoc):** **https://magpiny.github.io/chartplusjs/typedoc/**

### What's New in v1.9.2

- **30 Charts Out of the Box:** Added **`WindRoseChart`** (directional stacked-petal compass sectors) and **`SunburstChart`** (concentric hierarchical trees) with full C++23 WebAssembly parity and an interactive Sunburst tab in the Live Playground.
- **Circular Chart Audit & Zero-Config Legend Toggling:** Non-Cartesian charts (`Pie`, `Radar`, `Polar`, `Smith`, `Funnel`, `WindRose`, `Sunburst`) now use `RadialChartConfig`, omit Cartesian axes/crosshairs (`hasCartesianAxes()`), and support built-in click-to-toggle legends (`setLegendItemVisible()`).
- **Smaller, Faster & Hardened npm Bundle:** Cut minified bundle size by **~52%** (~21.5 KB gzipped) via esbuild minification and tree-shaking, added Canvas2D font/state caching, and hardened filename sanitization and WASM memory bounds checks.

---

## Your First Chart in 30 Seconds

Here is a real chart rendered with ChartplusJS — smooth area fill, crisp axes, hover crosshairs, and automatic resizing:

![Weekly Server Response Time chart created with ChartplusJS](https://raw.githubusercontent.com/Magpiny/chartplusjs/main/docs/public/showcase/readme_example.png)

### 1. Install `chartplusjs`

```bash
pnpm add chartplusjs
# or: npm install chartplusjs | bun add chartplusjs | deno add npm:chartplusjs
```

### 2. Create the chart

```ts
import wasmUrl from "chartplusjs/wasm?url";
import {
    ChartCanvasHost,
    CpLineSeriesMode,
    CpThemePreset,
    LineChart,
    downloadPng,
    downloadSvg,
    initChartplus,
} from "chartplusjs";

// 1. Load the engine once
const runtime = await initChartplus({ wasmUrl });

// 2. Create a Line & Area chart with a clean dark theme
const chart = new LineChart(runtime, {
    title: "Weekly Server Response Time",
    subtitle: "Smooth curves that stay fast at any scale",
    xAxisTitle: "Day",
    yAxisTitle: "Latency (ms)",
    themePreset: CpThemePreset.MIDNIGHT_PRO,
    showGrid: true,
    showLegend: true,
});

// 3. Add your data
chart.addSeries(
    {
        name: "API Gateway",
        color: "#38bdf8",
        mode: CpLineSeriesMode.AREA_FILLED,
        lineWidth: 2.2,
    },
    [
        { x: 1, y: 42 },
        { x: 2, y: 38 },
        { x: 3, y: 45 },
        { x: 4, y: 31 },
        { x: 5, y: 29 },
        { x: 6, y: 34 },
        { x: 7, y: 27 },
    ],
);

// 4. Mount onto any <canvas id="chart"> with automatic resizing & hover crosshairs
const canvas = document.querySelector<HTMLCanvasElement>("#chart")!;
const host = new ChartCanvasHost(canvas, chart);

// 5. Optional: export to SVG, PNG, or PDF in one line!
// downloadSvg(chart, { width: 1200, height: 600 }, "latency.svg");
// downloadPng(chart, { width: 1200, height: 600 }, "latency.png", { scale: 2 });
```

> **Using Vite?** Add `optimizeDeps: { exclude: ["chartplusjs"] }` to `vite.config.ts` so Vite serves the WebAssembly file cleanly. Full copy-pasteable React + TypeScript + Vite guides live in the [Getting Started Guide](https://magpiny.github.io/chartplusjs/guide/getting-started).

---

## All 30 Charts Included

Every chart shares the same consistent API, themes, and export pipeline:

- **Everyday Essentials:** Line & Area, Scatter Cluster, Vertical Column, Horizontal Bar, Dual-Axis Combo, Pie & Doughnut, Live Streaming Telemetry
- **Financial & Trading:** Candlestick & OHLC, Heikin-Ashi, Renko Bricks, Kagi Reversal, Volume Profile
- **Statistics & Science:** Histogram, Matrix Heatmap, Box & Whisker, Violin (KDE), Bubble, Contour Isolines, Error Bars & Confidence Bands, Horizon, Wind Rose
- **Planning, Business & Engineering:** Radar / Spider, Gantt Timeline, Waterfall Bridge, Funnel, Polar, RF Smith Chart, Hierarchical Sunburst, and multi-layer `CompositeChart` overlays

---

## Export Anywhere — SVG, PNG, PDF & Clipboard

Need to drop a chart into a slide deck, download a printable PDF report, or copy a crisp Retina PNG straight to the clipboard? Everything is built right in:

```ts
import {
    copyChartToClipboard,
    downloadPdf,
    downloadPng,
    downloadSvg,
} from "chartplusjs";

const size = { width: 1200, height: 675 };

downloadSvg(chart, size, "report.svg");
downloadPng(chart, size, "report.png", { scale: 2 });
downloadPdf(chart, size, "report.pdf");
await copyChartToClipboard(chart, size, { scale: 2 });
```

---

## Works Wherever JavaScript Runs

- **Browsers & Frameworks:** React, Vue, Svelte, Angular, or plain HTML `<canvas>`
- **Bundlers:** Vite, Webpack, Next.js, Rollup, esbuild
- **Off-Main-Thread & Server:** Web Workers (`OffscreenCanvas`), Node.js (ESM & CJS), Bun, and Deno

---

## Learn More & Contribute

- **Step-by-step tutorials & all 30 chart guides:** [https://magpiny.github.io/chartplusjs/](https://magpiny.github.io/chartplusjs/)
- **Technical API & internals (TypeDoc):** [https://magpiny.github.io/chartplusjs/typedoc/](https://magpiny.github.io/chartplusjs/typedoc/)
- **Contributing & coding guidelines:** [CONTRIBUTING.md](./CONTRIBUTING.md) · [CODING_GUIDELINES.md](./CODING_GUIDELINES.md)

## License

Apache-2.0 © [Magpiny](https://github.com/Magpiny)
