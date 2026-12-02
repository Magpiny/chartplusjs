---
layout: home

hero:
  name: "ChartplusJS"
  text: "C++23 & WebAssembly 2D/3D Charting Engine"
  tagline: "Sub-millisecond frame compilation, zero-GC linear-memory command streams, LTTB decimation, and 10 kHz+ lock-free SPSC telemetry for modern TypeScript apps."
  image:
    src: /logo.png
    alt: ChartplusJS Logo
  actions:
    - theme: brand
      text: Get Started →
      link: /guide/getting-started
    - theme: alt
      text: Explore All 10 Charts
      link: /charts/line-and-area
    - theme: alt
      text: API Reference
      link: /api/runtime-and-core
    - theme: alt
      text: Contributor Guide
      link: /contributing/architecture

features:
  - title: 10 Scientific & Financial 2D/3D Kernels
    details: Line & Area, Scatter Cluster, Vertical Column, Horizontal Bar, Dual-Axis Combo, Candlestick/OHLC, Pie/Doughnut, Matrix Heatmap, Histogram, and Live SPSC Telemetry.
  - title: Zero-GC WASM Memory Pipeline
    details: Transient FFI structs bump-allocate inside a reusable ScratchArena while compiled draw commands stream zero-copy from HEAPU8 onto HTML5 Canvas or Worker OffscreenCanvas.
  - title: 10 kHz+ Lock-Free Telemetry & LTTB
    details: Built-in C++23 wait-free SpscTelemetryQueue, RingBuffer, Largest-Triangle-Three-Buckets (LTTB), Min-Maxspike preservation, and O(N) summary statistics.
  - title: Universal Runtime & Bundler Support
    details: Works out of the box in Vite, Webpack, Next.js, Web Workers, Node.js (ESM & CJS), pnpm, Bun, and Deno—with explicit Symbol.dispose memory safety.
---

## Install & Scaffold in Seconds (`pnpm` + Vite + React + TypeScript)

::: code-group

```bash [pnpm (Recommended)]
pnpm create vite@latest my-chartplus-app --template react-ts
cd my-chartplus-app
pnpm install
pnpm add chartplusjs
```

```bash [npm]
npm install chartplusjs
```

```bash [Bun]
bun add chartplusjs
```

```bash [Deno]
deno add npm:chartplusjs
```

:::

## Complete 10-Chart Visual Gallery

Click any chart card below for its full TypeScript code, configuration options, and interactive usage guide.

<div class="cp-showcase-grid">

<div class="cp-showcase-card">

[![Line & Area Chart](/showcase/line_area.png)](./charts/line-and-area)

### [1. Line & Area Chart](./charts/line-and-area)

Multi-series polylines and filled areas with C++23 LTTB / Min-Max decimation and nearest-point cursor hit-testing.

</div>

<div class="cp-showcase-card">

[![Scatter Cluster Chart](/showcase/cluster.png)](./charts/scatter-cluster)

### [2. Scatter Cluster Plot](./charts/scatter-cluster)

High-density 2D point clouds and isometric 3D projections with optional vertical floor drop-stems.

</div>

<div class="cp-showcase-card">

[![Vertical Column Chart](/showcase/column.png)](./charts/column)

### [3. Vertical Column Chart](./charts/column)

Grouped and cumulative stacked 2D/3D vertical columns with formatted value callouts and legend toggling.

</div>

<div class="cp-showcase-card">

[![Horizontal Bar Chart](/showcase/bar.png)](./charts/bar)

### [4. Horizontal Bar Chart](./charts/bar)

Grouped and stacked 2D/3D horizontal bar charts with automatic category margin sizing.

</div>

<div class="cp-showcase-card">

[![Dual-Axis Combo Chart](/showcase/combo.png)](./charts/combo)

### [5. Dual-Axis Combo Chart](./charts/combo)

Primary-axis categorical columns paired with primary or secondary right-axis continuous line/area overlays.

</div>

<div class="cp-showcase-card">

[![Candlestick & OHLC Chart](/showcase/candle_stick.png)](./charts/candlestick)

### [6. Candlestick & OHLC](./charts/candlestick)

Strict price-invariant validated financial candles, classic OHLC tick bars, 3D prisms, and live intra-period updates.

</div>

<div class="cp-showcase-card">

[![Pie & Annular Doughnut Chart](/showcase/pie_chart.png)](./charts/pie-and-doughnut)

### [7. Pie & Doughnut Chart](./charts/pie-and-doughnut)

Solid radial pies and annular doughnuts with exploded wedges, 3D cylinder extrusion, and auto-recomputed share labels.

</div>

<div class="cp-showcase-card">

[![Matrix Heatmap](/showcase/heat_map.png)](./charts/heatmap)

### [8. Scientific Matrix Heatmap](./charts/heatmap)

Viridis, Plasma, Thermal, and Diverging Cool-Warm ramps in 2D tiles or 3D extruded prism surfaces.

</div>

<div class="cp-showcase-card">

[![Statistical Histogram](/showcase/histogram.png)](./charts/histogram)

### [9. Statistical Histogram](./charts/histogram)

Sturges, Scott, Freedman-Diaconis, and fixed-bin partitioning across count, probability, and density scales.

</div>

<div class="cp-showcase-card">

[![Live Telemetry Stream](/showcase/live_telemetry.png)](./charts/live-telemetry)

### [10. Live Telemetry Stream](./charts/live-telemetry)

1 kHz–10 kHz+ real-time waveforms powered by a wait-free SPSC queue, sliding X-windows, and session Y-envelopes.

</div>

</div>
