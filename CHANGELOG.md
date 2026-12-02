# Changelog

All notable changes to `chartplusjs` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-02

### Added
- **10 2D & Isometric 3D Chart Families:** `LineChart`, `ScatterChart`, `ColumnChart`, `BarChart`, `ComboChart`, `CandlestickChart`, `PieChart`, `HeatmapChart`, `HistogramChart`, and `LiveTelemetryChart`.
- **Zero-GC WebAssembly Runtime (`ChartplusRuntime`):** 190-slot runtime C++23 struct layout table (`_CpWasmGetLayoutTable`), nested-safe bump-allocated `ScratchArena`, `loadChartplus`, and `initChartplus`.
- **Canvas & Worker Rendering:** `Canvas2DRenderer` (supporting `HTMLCanvasElement`, Web Worker `OffscreenCanvas`, and custom 2D contexts via `renderToContext`) and `ChartCanvasHost` (automatic `ResizeObserver`, HiDPI scaling, nearest-point `hitTest`, C++ hover crosshairs, and legend click toggling).
- **Real-Time Telemetry & Analytics:** Wait-free C++23 `SpscTelemetryQueue`, bounded `RingBuffer`, `decimateLttb`, `decimateMinMax`, and single-pass `computeSeriesStats`.
- **Universal Runtime & Bundler Support:** Dual ESM (`dist/index.js`) and CJS (`dist/index.cjs`) bundles with TypeScript declarations (`dist/index.d.ts` / `.d.cts`), verified across `npm`, `pnpm`, `Bun`, `Deno`, and `Vite`.
- **Interactive Demo & VitePress Documentation:** 10-chart Vite showcase workbench (`demo/`) and comprehensive web-developer + contributor documentation (`docs/`).
