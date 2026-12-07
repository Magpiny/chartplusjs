# Changelog

All notable changes to `chartplusjs` are documented in this file.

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
