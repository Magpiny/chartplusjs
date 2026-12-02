# chartplusjs

[![npm version](https://img.shields.io/npm/v/chartplusjs?color=0284c7&label=npm)](https://www.npmjs.com/package/chartplusjs)
[![Docs](https://img.shields.io/badge/docs-magpiny.github.io%2Fchartplusjs-0b1d3a)](https://magpiny.github.io/chartplusjs/)
[![License](https://img.shields.io/badge/license-Apache--2.0-38bdf8)](./LICENSE)

High-performance C++23 & WebAssembly 2D/3D charting engine for HTML5 `<canvas>` and `OffscreenCanvas` — built for browsers, Web Workers, Vite, Node.js, Bun, and Deno.

📖 **Full Documentation & Contributor Guide:** **[https://magpiny.github.io/chartplusjs/](https://magpiny.github.io/chartplusjs/)**

## Features

- **10 chart families (2D & isometric 3D):** `LineChart`, `ScatterChart`, `ColumnChart`, `BarChart`, `ComboChart`, `CandlestickChart`, `PieChart`, `HeatmapChart`, `HistogramChart`, and `LiveTelemetryChart`.
- **Zero-GC WASM pipeline:** Runtime C ABI layout introspection (`_CpWasmGetLayoutTable`), reusable bump-allocated `ScratchArena`, and zero-copy `FrameList` command streams decoded directly from `HEAPU8` onto HTML5 `<canvas>`.
- **High-frequency telemetry:** Wait-free C++23 `SpscTelemetryQueue`, bounded `RingBuffer`, LTTB / Min-Max decimation, and single-pass `computeSeriesStats`.
- **Deterministic resource cleanup:** Every native wrapper implements `.destroy()`, `.dispose()`, and `Symbol.dispose` (`using`).

---

## Chart Showcase & TypeScript Examples

Each chart below has a dedicated, standalone TypeScript usage example in [`demo/charts/`](./demo/charts/) that you can run live in the interactive Vite workbench.

| 1. Line & Area (`LineChart`) | 2. Scatter Cluster (`ScatterChart`) |
| :---: | :---: |
| ![Line and Area Chart](./demo/showcase/line_area.png) | ![Scatter Cluster Chart](./demo/showcase/cluster.png) |
| [`demo/charts/01_line_area.ts`](./demo/charts/01_line_area.ts) | [`demo/charts/02_scatter_cluster.ts`](./demo/charts/02_scatter_cluster.ts) |

| 3. Vertical Column (`ColumnChart`) | 4. Horizontal Bar (`BarChart`) |
| :---: | :---: |
| ![Vertical Column Chart](./demo/showcase/column.png) | ![Horizontal Bar Chart](./demo/showcase/bar.png) |
| [`demo/charts/03_column_graph.ts`](./demo/charts/03_column_graph.ts) | [`demo/charts/04_bar_graph.ts`](./demo/charts/04_bar_graph.ts) |

| 5. Dual-Axis Combo (`ComboChart`) | 6. Financial Candlestick & OHLC (`CandlestickChart`) |
| :---: | :---: |
| ![Dual-Axis Combo Chart](./demo/showcase/combo.png) | ![Financial Candlestick Chart](./demo/showcase/candle_stick.png) |
| [`demo/charts/05_combo_dual_axis.ts`](./demo/charts/05_combo_dual_axis.ts) | [`demo/charts/06_candlestick_ohlc.ts`](./demo/charts/06_candlestick_ohlc.ts) |

| 7. Pie & Annular Doughnut (`PieChart`) | 8. Scientific Matrix Heatmap (`HeatmapChart`) |
| :---: | :---: |
| ![Pie and Doughnut Chart](./demo/showcase/pie_chart.png) | ![Matrix Heatmap Chart](./demo/showcase/heat_map.png) |
| [`demo/charts/07_pie_doughnut.ts`](./demo/charts/07_pie_doughnut.ts) | [`demo/charts/08_heatmap_matrix.ts`](./demo/charts/08_heatmap_matrix.ts) |

| 9. Statistical Histogram (`HistogramChart`) | 10. Live 1,000 Hz Telemetry (`LiveTelemetryChart`) |
| :---: | :---: |
| ![Statistical Histogram Chart](./demo/showcase/histogram.png) | ![Live Telemetry Stream Chart](./demo/showcase/live_telemetry.png) |
| [`demo/charts/09_histogram_dist.ts`](./demo/charts/09_histogram_dist.ts) | [`demo/charts/10_live_telemetry.ts`](./demo/charts/10_live_telemetry.ts) |

---

## Installation

```bash
# npm
npm install chartplusjs

# pnpm
pnpm add chartplusjs

# Bun
bun add chartplusjs

# Deno
deno add npm:chartplusjs
```

## Quick Start

```ts
import {
    ChartCanvasHost,
    CpLineSeriesMode,
    CpRenderDimension,
    CpThemePreset,
    LineChart,
    loadChartplus,
} from "chartplusjs";

const runtime = await loadChartplus();

const chart = new LineChart(runtime, {
    title: "Reactor Coolant Pressure",
    xAxisTitle: "Time (s)",
    yAxisTitle: "Pressure (bar)",
    themePreset: CpThemePreset.MIDNIGHT_PRO,
    projection3d: { dimension: CpRenderDimension.DIM_2D },
});

chart.addSeries(
    {
        name: "Primary Loop",
        mode: CpLineSeriesMode.AREA_FILLED,
        showMarkers: false,
    },
    new Float64Array([0, 142.1, 1, 143.4, 2, 142.9, 3, 144.2]),
);

const canvas = document.querySelector<HTMLCanvasElement>("#chart")!;
const host = new ChartCanvasHost(canvas, chart, {
    hoverCrosshair: true,
    onHover: (hit) => {
        if (hit) {
            console.log(`Series ${hit.seriesIdx}: (${hit.dataPoint.x}, ${hit.dataPoint.y})`);
        }
    },
});
```

### Vite & Bundlers (Explicit WASM URL)

```ts
import wasmUrl from "chartplusjs/wasm?url";
import { loadChartplus } from "chartplusjs";

const runtime = await loadChartplus({ wasmUrl });
```

---

## Running the Interactive 10-Chart Vite Demo

The [`demo/`](./demo/) folder contains a Vite showcase workbench that mounts all 10 TypeScript chart examples (`demo/charts/01_line_area.ts` through `demo/charts/10_live_telemetry.ts`) with live theme switching, 2D/3D projection toggling, hover crosshairs, and legend click toggling.

### 1. Install dependencies

```bash
npm install
```

### 2. Start the Vite development server

```bash
npm run demo:dev
```

This runs `vite --config demo/vite.config.ts --open` and opens the workbench at `http://localhost:5173`. Use the dropdown in the header to switch between all 10 chart examples, change Material/scientific themes, or toggle 2D/3D projection.

### 3. Build & preview the production Vite bundle

```bash
npm run demo:build
npm run demo:preview
```

`demo:build` outputs a self-contained static bundle (including the hashed `.wasm` binary) to `demo/dist/`, and `demo:preview` serves it locally via Vite.

---

## Development & Verification

```bash
# Sync locally compiled WASM artifacts from chartplus core
npm run sync:wasm -- --local /path/to/chartplus/bindings/js/wasm-dist

# Typecheck library + all 10 demo TypeScript files
npm run typecheck

# Build ESM, CJS, and .d.ts / .d.cts bundles
npm run build

# Run ABI integration + npm/pnpm/Bun/Deno/Vite consumer tests
npm test

# Build VitePress documentation
npm run docs:build
```

## License

Apache-2.0
