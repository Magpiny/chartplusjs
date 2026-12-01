---
layout: home

hero:
  name: "ChartplusJS"
  text: "C++23 WebAssembly 2D & 3D Charting Engine"
  tagline: "Sub-millisecond frame compilation, zero-GC linear-memory command streams, LTTB decimation, and lock-free SPSC telemetry for TypeScript."
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: Explore Architecture
      link: /guide/architecture
    - theme: alt
      text: Chart API Reference
      link: /api/charts

features:
  - title: Nine 2D & Isometric 3D Chart Families
    details: Line/Area, Scatter, Column, Horizontal Bar, Dual-Axis Combo, Financial Candlestick/OHLC, Pie/Doughnut, Matrix Heatmap/3D Prism, and Statistical Histogram.
  - title: Zero-GC Scratch Arena & Binary FrameList
    details: Transient FFI structs are marshaled inside a reusable bump-allocated WASM scratch arena while compiled draw commands stream directly out of HEAPU8 via DataView.
  - title: Lock-Free SPSC Telemetry Ring
    details: Ingest 10 kHz–100 kHz+ sensor or market tick streams via SharedArrayBuffer-backed ring buffers with automatic session Y-envelope tracking.
---
