# Changelog

All notable changes to `chartplusjs` are documented in this file.

## [2.0.0] - 2026-12-20

### Added
- **Full Feature Parity with `chartplus` `v0.2.4` (33 Charts Total):**
  - `SankeyChart` (`CpChartType.SANKEY`): directed weighted flow diagrams with barycenter crossing minimization, `CpSankeyLinkColorMode`, `addNode()`, `addLink()`, `setGraph()`, and `setNodeVisible()`.
  - `TreemapChart` (`CpChartType.TREEMAP`): squarified hierarchical treemaps with group headers, `addNode()`, `setNodes()`, `setNodeVisible()`, and `setBranchVisible()`, plus an interactive **Treemap** tab in the VitePress Live Playground.
  - `CalendarHeatmapChart` (`CpChartType.CALENDAR_HEATMAP`): GitHub-style daily activity matrices with `CpCalendarColorRamp`, Monday/Sunday week start, `addSample()`, and bulk `setSamples()`.
- **ABI Compatibility & Capabilities Introspection:**
  - Added `ChartplusRuntime.checkAbiCompatibility()`, `ChartplusRuntime.getAbiCapabilities()`, `AbiCapabilities`, and `CpAbiFeatureFlag`.
- **Dedicated `chartplusjs/abi` Subpath Export:** Moved runtime `LayoutIdx` into `chartplusjs/abi` while keeping TypeScript `LayoutIdx` type re-exported from root.

### Fixed & Improved
- **Ultra-Lean JS & WASM Footprint:** Inlined `LayoutIdx.*` numeric offsets at build time, converted enums to zero-reverse-mapping `as const` objects, removed 27 per-instance offset fields from `Canvas2DRenderer`, and unified `attachInteractiveCanvas()` onto `ChartCanvasHost` — cutting `dist/index.js` to **72 KB minified / ~19.1 KB gzipped** (beating uPlot's 21.34 KB) alongside the **-26.4% LTO WASM binary** (`710 KB`).
- **Performance & Security:** Cached default viewport margins in `ChartplusRuntime`, added bounds-checking in `Canvas2DRenderer.traceVertices`, guarded `ScratchArena` against use-after-dispose / invalid alignment / oversized allocations, and added dedicated security, memory-leak, and data-integrity tests.

## [1.9.2] - 2026-12-13

### Added
- **Full Feature Parity with `chartplus` `v1.9.2` (30 Charts Total):**
  - `WindRoseChart` (`CpChartType.WIND_ROSE`): directional stacked-petal wind rose with configurable compass sector count, calm-center ratio, speed/intensity bands, and `setBandVisible()`.
  - `SunburstChart` (`CpChartType.SUNBURST`): concentric hierarchical sunburst with parent/child `SunburstNodeSpec` tree, inner radius ratio, label toggle, `setNodeVisible()`, and `setBranchVisible()`.
- **Circular & Non-Cartesian Chart Audit:**
  - Added `ChartBase.hasCartesianAxes()` (`CpChartHasCartesianAxes`) and `RadialChartConfig` (base interface of `ChartConfig`) for `PieChart`, `RadarChart`, `PolarChart`, `SmithChart`, `FunnelChart`, `WindRoseChart`, and `SunburstChart`.
  - Omitted Cartesian axes, ticks, and hover crosshairs on circular/stage charts in both the C++23 WASM engine and `ChartCanvasHost` / `ChartBase.attachInteractiveCanvas()`.
- **Unified Polymorphic Legend Toggling:**
  - Added `ChartBase.setLegendItemVisible()` (`CpChartSetLegendItemVisible`) and typed helpers `RadarChart.setSeriesVisible()`, `PolarChart.setSeriesVisible()`, `SmithChart.setTraceVisible()`, `FunnelChart.setStageVisible()`, `WindRoseChart.setBandVisible()`, `SunburstChart.setNodeVisible()`, and `SunburstChart.setBranchVisible()`.
  - Enabled zero-config click-to-toggle legends by default in `ChartCanvasHost` and `ChartBase.attachInteractiveCanvas()`.
- **Live Playground & Docs Refresh:**
  - Added an interactive **Sunburst** chart to the VitePress Live Playground (6 live WASM charts) and refreshed circular chart showcase screenshots alongside new Wind Rose and Sunburst guides.

### Fixed & Improved
- **Smaller npm Bundle (Minified & Gzipped):** Enabled esbuild minification and tree-shaking in `tsup.config.ts` and dropped heavy `.map` files from published `dist/`.
- **Faster Canvas2D Rendering:** Cached CSS font strings and tracked `textAlign`/`textBaseline` state in `Canvas2DRenderer` to eliminate per-label string allocations and redundant context mutations.
- **Security & Robustness:** Hardened `sanitizeFilename` (strips ASCII control chars and leading dots, caps length), clamped browser PNG export scale/canvas dimensions, guarded `Canvas2DRenderer` arc radii and text-arena bounds, fixed CSS-scaled canvas click coordinates in `ChartCanvasHost`, and added allocation bounds/overflow guards in `ScratchArena`.

## [0.1.8] - 2026-12-07

### Added
- **Full Feature Parity with `chartplus` `v0.1.8-7` (28 Charts Total):**
  - Financial: `HeikinAshiChart`, `RenkoChart`, `KagiChart`, `VolumeProfileChart`
  - Statistical & Scientific: `BoxWhiskerChart`, `ViolinChart`, `BubbleChart`, `ContourChart`, `ErrorBarChart`, `HorizonChart`
  - Specialized & Engineering: `RadarChart`, `GanttChart`, `WaterfallChart`, `PolarChart`, `SmithChart`, `FunnelChart`
  - Multi-Layer Overlays: `CompositeChart` with primary and secondary Y-axis layers
- **Native SVG, PNG & PDF Export + Clipboard:**
  - `exportFrameToSvg`, `exportFrameToPdf`, `exportFrameToPng`, `FontFace`, and multi-page `PdfDocument`
  - `ChartBase.exportSvg()`, `ChartBase.exportPdf()`, `ChartBase.exportPng()`, and `ChartBase.getPrimaryDataBounds()`
  - Browser helpers `downloadSvg`, `downloadPdf`, `downloadPng`, and Safari-safe `copyChartToClipboard`
- **Live Streaming Paged Sweep:** Added `CpLiveWindowMode.PAGED_SWEEP` and `LiveStreamConfig.pageAdvanceRatio`.
- **Coding Guidelines & Technical Docs:** Imported `CODING_GUIDELINES.md` + strict `eslint.config.mjs`, added TypeDoc API generation unified with VitePress docs, and upgraded the docs site for fluid 4K/desktop/mobile rendering with dark/light mode.

### Fixed & Improved
- Removed hardcoded `CMD_PAYLOAD_OFFSET` from `Canvas2DRenderer`, switched polygon/arc fills to `"evenodd"`, cached `DataView` and RGBA CSS strings (bounded at 512 entries), and reused constant line-dash arrays.
- Added automatic scratch-arena shrinking (`> 256 KiB` → `64 KiB`) in `ScratchArena` so large transient uploads do not stay resident.
- Added `FinalizationRegistry` leak-prevention safety nets on native WASM handle wrappers (`ChartBase`, `FrameList`, `SpscTelemetryQueue`, `RingBuffer`, `FontFace`, `PdfDocument`, `ChartplusRuntime`).
- Hardened `scripts/sync-wasm.mjs` with strict artifact allowlist verification and input validation.

## [0.1.1] - 2026-12-02

### Added
- Comprehensive VitePress user documentation (Vite + React + TypeScript + `pnpm` guides) and contributor documentation deployed via GitHub Pages.

## [0.1.0] - 2026-12-02

### Added
- Initial public release of `chartplusjs` with 10 core 2D/3D chart kernels, lock-free SPSC telemetry, LTTB/Min-Max decimation, and universal npm/pnpm/Bun/Deno/Vite support.
