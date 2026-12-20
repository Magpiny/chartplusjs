---
layout: home

hero:
  name: "ChartplusJS"
  text: "33 Fast 2D/3D Charts + SVG, PNG & PDF Export"
  tagline: "Built with C++23 & WebAssembly so your dashboards stay silky smooth from 10 points to 100,000+ live readings — with zero runtime dependencies."
  image:
    src: /logo.png
    alt: ChartplusJS Logo
  actions:
    - theme: brand
      text: Get Started →
      link: /guide/getting-started
    - theme: alt
      text: Live Playground
      link: /playground
    - theme: alt
      text: Explore All 33 Charts
      link: /charts/line-and-area
    - theme: alt
      text: Technical API Docs (TypeDoc)
      link: /typedoc/index.html
      target: _self

features:
  - title: 33 Scientific, Financial & Business Charts
    details: Line & Area, Scatter, Column, Bar, Combo, Candlestick, Heikin-Ashi, Renko, Kagi, Volume Profile, Pie, Doughnut, Heatmap, Calendar Heatmap, Histogram, Box & Whisker, Violin, Bubble, Contour, Error Bar, Horizon, Radar, Gantt, Waterfall, Polar, Smith, Funnel, Wind Rose, Sunburst, Sankey, Treemap, Live Telemetry, and Composite Overlays.
  - title: Built-In SVG, PNG, PDF & Clipboard Export
    details: Export publication-grade vector SVG, multi-page vector PDF reports, Retina PNGs, or copy directly to the clipboard (including Safari) with a single function call.
  - title: 10 kHz+ Real-Time Streaming & Zero-GC Rendering
    details: Powered by a wait-free C++23 SPSC queue, LTTB / Min-Max decimation, and a zero-GC Canvas 2D renderer for HTML5 Canvas and Web Worker OffscreenCanvas.
  - title: Works Everywhere JavaScript Runs
    details: Drop into Vite, React, Next.js, Webpack, Web Workers, Node.js (ESM & CJS), pnpm, Bun, and Deno — with deterministic Symbol.dispose cleanup and FinalizationRegistry safety.
---

::: tip What's New in v2.0.0
- **3 New Charts (33 Total):** Build **`SankeyChart`** flow diagrams, **`TreemapChart`** hierarchical breakdowns (try it live in the [Interactive Playground](/playground)!), and GitHub-style **`CalendarHeatmapChart`** activity grids right out of the box.
- **Smaller & Faster to Load (~19.1 KB Gzipped):** Trimmed the JavaScript bundle down to **~19.1 KB gzipped** (`72 KB` minified) and shrank the WebAssembly binary by **26%** (`965 KB` → **`710 KB`**) for faster page loads.
- **Safer, Cleaner & Easier to Inspect:** Added runtime compatibility and capability checks (`checkAbiCompatibility()` and `getAbiCapabilities()`), cached default layout margins for smoother frames, and added dedicated memory-leak and data-integrity tests.
:::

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

## Complete 33-Chart Visual Gallery

Click any card below for step-by-step Vite + React + TypeScript + `pnpm` code and options.

### Core Everyday Charts (1–10)

<div class="cp-showcase-grid">

<div class="cp-showcase-card">

[![Line & Area Chart](/showcase/line_area.png)](./charts/line-and-area)

### [1. Line & Area Chart](./charts/line-and-area)

Multi-series polylines and filled areas with LTTB / Min-Max decimation and nearest-point cursor hit-testing.

</div>

<div class="cp-showcase-card">

[![Scatter Cluster Chart](/showcase/cluster.png)](./charts/scatter-cluster)

### [2. Scatter Cluster Plot](./charts/scatter-cluster)

High-density 2D point clouds and isometric 3D projections with optional vertical floor drop-stems.

</div>

<div class="cp-showcase-card">

[![Vertical Column Chart](/showcase/column.png)](./charts/column)

### [3. Vertical Column Chart](./charts/column)

Grouped and stacked 2D/3D vertical columns with formatted value callouts and legend toggling.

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

Price-invariant validated Japanese candles, classic OHLC tick bars, 3D prisms, and live intra-period updates.

</div>

<div class="cp-showcase-card">

[![Pie & Annular Doughnut Chart](/showcase/pie_chart.png)](./charts/pie-and-doughnut)

### [7. Pie & Doughnut Chart](./charts/pie-and-doughnut)

Solid radial pies and annular doughnuts with exploded wedges, 3D cylinder extrusion, and auto-recomputed shares.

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

1 kHz–10 kHz+ real-time waveforms powered by a wait-free SPSC queue, sliding X-windows, and paged sweep mode.

</div>

</div>

### Financial Extended Charts (11–14)

<div class="cp-showcase-grid">

<div class="cp-showcase-card">

[![Heikin-Ashi Chart](/showcase/heikin_ashi.png)](./charts/financial-extended#11-heikin-ashi-chart)

### [11. Heikin-Ashi](./charts/financial-extended#11-heikin-ashi-chart)

Smoothed trend-following averaged candlesticks computed directly in C++23.

</div>

<div class="cp-showcase-card">

[![Renko Brick Chart](/showcase/renko.png)](./charts/financial-extended#12-renko-brick-chart)

### [12. Renko Bricks](./charts/financial-extended#12-renko-brick-chart)

Time-independent fixed-step price movement bricks that filter out market noise.

</div>

<div class="cp-showcase-card">

[![Kagi Reversal Chart](/showcase/kagi.png)](./charts/financial-extended#13-kagi-reversal-chart)

### [13. Kagi Reversal](./charts/financial-extended#13-kagi-reversal-chart)

Thick Yang / thin Yin supply-and-demand inflection lines triggered by percentage or point reversals.

</div>

<div class="cp-showcase-card">

[![Volume Profile Chart](/showcase/volume_profile.png)](./charts/financial-extended#14-volume-profile-chart)

### [14. Volume Profile](./charts/financial-extended#14-volume-profile-chart)

Horizontal volume-by-price histogram with automatic Point of Control (POC) and Value Area brackets.

</div>

</div>

### Statistical & Scientific Charts (15–20)

<div class="cp-showcase-grid">

<div class="cp-showcase-card">

[![Box & Whisker Chart](/showcase/box_whisker.png)](./charts/statistical-and-scientific#15-box-whisker-chart)

### [15. Box & Whisker](./charts/statistical-and-scientific#15-box-whisker-chart)

Tukey quartiles, 95% median confidence notches, whiskers, and `1.5 × IQR` outlier dots.

</div>

<div class="cp-showcase-card">

[![Violin Chart](/showcase/violin.png)](./charts/statistical-and-scientific#16-violin-kde-chart)

### [16. Violin (KDE)](./charts/statistical-and-scientific#16-violin-kde-chart)

Mirrored Kernel Density Estimation curves paired with an optional inner quartile box.

</div>

<div class="cp-showcase-card">

[![Bubble Chart](/showcase/bubble.png)](./charts/statistical-and-scientific#17-bubble-chart)

### [17. Bubble Plot](./charts/statistical-and-scientific#17-bubble-chart)

3-variable proportional-area bubble scatter plots with configurable min/max pixel radii.

</div>

<div class="cp-showcase-card">

[![Contour Chart](/showcase/contour.png)](./charts/statistical-and-scientific#18-contour-isoline-chart)

### [18. Contour Isolines](./charts/statistical-and-scientific#18-contour-isoline-chart)

Marching-squares filled bands and smooth isolines over uniform 2D scalar grids.

</div>

<div class="cp-showcase-card">

[![Error Bar Chart](/showcase/error_bar.png)](./charts/statistical-and-scientific#19-error-bar-confidence-band-chart)

### [19. Error Bars & Confidence Bands](./charts/statistical-and-scientific#19-error-bar-confidence-band-chart)

Asymmetric X/Y uncertainty whiskers with optional connected trendlines and shaded confidence bands.

</div>

<div class="cp-showcase-card">

[![Horizon Chart](/showcase/horizon.png)](./charts/statistical-and-scientific#20-horizon-chart)

### [20. Horizon Chart](./charts/statistical-and-scientific#20-horizon-chart)

Ultra-compact multi-lane folded time-series telemetry for comparing dozens of metrics at once.

</div>

</div>

### Specialized, Engineering & Composite Overlays (21–33)

<div class="cp-showcase-grid">

<div class="cp-showcase-card">

[![Radar Chart](/showcase/radar.png)](./charts/specialized-and-engineering#21-radar-spider-chart)

### [21. Radar / Spider](./charts/specialized-and-engineering#21-radar-spider-chart)

Multivariate comparison across polygonal or circular concentric spoke grids.

</div>

<div class="cp-showcase-card">

[![Gantt Chart](/showcase/gantt.png)](./charts/specialized-and-engineering#22-gantt-timeline-chart)

### [22. Gantt Timeline](./charts/specialized-and-engineering#22-gantt-timeline-chart)

Grouped project schedules with completion progress fills and diamond milestones.

</div>

<div class="cp-showcase-card">

[![Waterfall Chart](/showcase/waterfall.png)](./charts/specialized-and-engineering#23-waterfall-bridge-chart)

### [23. Waterfall Bridge](./charts/specialized-and-engineering#23-waterfall-bridge-chart)

Cumulative financial bridges with delta bars, subtotals, totals, and dashed connectors.

</div>

<div class="cp-showcase-card">

[![Polar Chart](/showcase/polar.png)](./charts/specialized-and-engineering#24-polar-coordinate-chart)

### [24. Polar Plot](./charts/specialized-and-engineering#24-polar-coordinate-chart)

Degree or radian polar traces for antenna radiation patterns, acoustics, and wind roses.

</div>

<div class="cp-showcase-card">

[![Smith Chart](/showcase/smith.png)](./charts/specialized-and-engineering#25-rf-smith-chart)

### [25. RF Smith Chart](./charts/specialized-and-engineering#25-rf-smith-chart)

Normalized impedance, admittance, and complex reflection coefficient (`Γ`) RF traces.

</div>

<div class="cp-showcase-card">

[![Funnel Chart](/showcase/funnel.png)](./charts/specialized-and-engineering#26-funnel-conversion-chart)

### [26. Funnel Chart](./charts/specialized-and-engineering#26-funnel-conversion-chart)

Smooth trapezoid or stepped conversion-pipeline drop-off charts.

</div>

<div class="cp-showcase-card">

[![Wind Rose Chart](/showcase/wind_rose.png)](./charts/specialized-and-engineering#27-wind-rose-chart)

### [27. Wind Rose](./charts/specialized-and-engineering#27-wind-rose-chart)

Directional stacked-petal wind roses with configurable compass sectors, calm-center ratio, and speed band toggling.

</div>

<div class="cp-showcase-card">

[![Sunburst Chart](/showcase/sunburst.png)](./charts/specialized-and-engineering#28-sunburst-hierarchical-chart)

### [28. Hierarchical Sunburst](./charts/specialized-and-engineering#28-sunburst-hierarchical-chart)

Concentric hierarchical part-to-whole rings for nested budgets, disk trees, and taxonomies with branch visibility toggling.

</div>

<div class="cp-showcase-card">

[![Sankey Flow Diagram](/showcase/sankey.png)](./charts/specialized-and-engineering#29-sankey-flow-diagram)

### [29. Sankey Flow Diagram](./charts/specialized-and-engineering#29-sankey-flow-diagram)

Directed weighted flow ribbons with barycenter crossing minimization and source/target/gradient coloring.

</div>

<div class="cp-showcase-card">

[![Squarified Treemap](/showcase/treemap.png)](./charts/specialized-and-engineering#30-squarified-treemap)

### [30. Squarified Treemap](./charts/specialized-and-engineering#30-squarified-treemap)

Hierarchical space-filling rectangles with group headers and interactive branch visibility toggling.

</div>

<div class="cp-showcase-card">

[![Calendar Heatmap](/showcase/calendar_heatmap.png)](./charts/specialized-and-engineering#31-calendar-heatmap)

### [31. Calendar Heatmap](./charts/specialized-and-engineering#31-calendar-heatmap)

GitHub-style daily activity matrices with 5 color ramps, Monday/Sunday week alignment, and leap-year validation.

</div>

<div class="cp-showcase-card">

[![Doughnut Chart](/showcase/doughnut.png)](./charts/pie-and-doughnut)

### [32. Annular Doughnut](./charts/pie-and-doughnut)

Dedicated annular cutout mode with outer leader lines, percentages, and 3D depth.

</div>

<div class="cp-showcase-card">

[![Composite Chart](/showcase/composite.png)](./charts/composite-overlays)

### [33. Composite Multi-Layer Overlay](./charts/composite-overlays)

Combine multiple charts onto shared primary & secondary Y-axes with per-layer visibility toggling.

</div>

</div>
