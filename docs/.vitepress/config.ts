// docs/.vitepress/config.ts
// SPDX-License-Identifier: Apache-2.0

import { defineConfig } from "vitepress";

export default defineConfig({
    title: "ChartplusJS",
    description:
        "High-performance C++23 & WebAssembly 2D/3D charting engine for HTML5 Canvas, OffscreenCanvas, Vite, Node.js, Bun, and Deno.",
    base: "/chartplusjs/",
    cleanUrls: true,
    lastUpdated: true,
    head: [
        ["link", { rel: "icon", type: "image/png", href: "/chartplusjs/logo.png" }],
        ["meta", { name: "theme-color", content: "#0b1d3a" }],
    ],
    themeConfig: {
        logo: "/logo.png",
        siteTitle: "ChartplusJS",
        search: { provider: "local" },
        nav: [
            { text: "Guide", link: "/guide/getting-started", activeMatch: "/guide/" },
            { text: "Charts (10)", link: "/charts/line-and-area", activeMatch: "/charts/" },
            { text: "API Reference", link: "/api/runtime-and-core", activeMatch: "/api/" },
            {
                text: "Contributors",
                link: "/contributing/architecture",
                activeMatch: "/contributing/",
            },
            {
                text: "v0.1.0",
                items: [
                    {
                        text: "npm Registry",
                        link: "https://www.npmjs.com/package/chartplusjs",
                    },
                    {
                        text: "C++23 Core (chartplus)",
                        link: "https://github.com/Magpiny/chartplus",
                    },
                ],
            },
        ],
        sidebar: {
            "/guide/": [
                {
                    text: "Web Developer Guide",
                    items: [
                        { text: "Getting Started", link: "/guide/getting-started" },
                        { text: "Bundlers, Workers & Runtimes", link: "/guide/bundlers-and-runtimes" },
                        { text: "Configuration, Themes & 3D", link: "/guide/configuration-and-themes" },
                        { text: "Canvas Host & Interactivity", link: "/guide/interactivity-and-canvas" },
                        { text: "10 kHz+ Real-Time Telemetry", link: "/guide/realtime-telemetry" },
                    ],
                },
                {
                    text: "Chart Catalog (All 10)",
                    items: [
                        { text: "1. Line & Area Chart", link: "/charts/line-and-area" },
                        { text: "2. Scatter Cluster Plot", link: "/charts/scatter-cluster" },
                        { text: "3. Vertical Column Chart", link: "/charts/column" },
                        { text: "4. Horizontal Bar Chart", link: "/charts/bar" },
                        { text: "5. Dual-Axis Combo Chart", link: "/charts/combo" },
                        { text: "6. Candlestick & OHLC", link: "/charts/candlestick" },
                        { text: "7. Pie & Doughnut Chart", link: "/charts/pie-and-doughnut" },
                        { text: "8. Matrix Heatmap", link: "/charts/heatmap" },
                        { text: "9. Statistical Histogram", link: "/charts/histogram" },
                        { text: "10. Live Telemetry Stream", link: "/charts/live-telemetry" },
                    ],
                },
            ],
            "/charts/": [
                {
                    text: "All 10 Chart Families",
                    items: [
                        { text: "1. Line & Area Chart", link: "/charts/line-and-area" },
                        { text: "2. Scatter Cluster Plot", link: "/charts/scatter-cluster" },
                        { text: "3. Vertical Column Chart", link: "/charts/column" },
                        { text: "4. Horizontal Bar Chart", link: "/charts/bar" },
                        { text: "5. Dual-Axis Combo Chart", link: "/charts/combo" },
                        { text: "6. Candlestick & OHLC", link: "/charts/candlestick" },
                        { text: "7. Pie & Doughnut Chart", link: "/charts/pie-and-doughnut" },
                        { text: "8. Matrix Heatmap", link: "/charts/heatmap" },
                        { text: "9. Statistical Histogram", link: "/charts/histogram" },
                        { text: "10. Live Telemetry Stream", link: "/charts/live-telemetry" },
                    ],
                },
                {
                    text: "Web Developer Guide",
                    items: [
                        { text: "Getting Started", link: "/guide/getting-started" },
                        { text: "Configuration, Themes & 3D", link: "/guide/configuration-and-themes" },
                    ],
                },
            ],
            "/api/": [
                {
                    text: "API Reference",
                    items: [
                        { text: "Runtime, FrameList & Host", link: "/api/runtime-and-core" },
                        { text: "Chart Classes & Specs", link: "/api/charts" },
                        { text: "Telemetry, Decimation & Stats", link: "/api/telemetry-and-math" },
                        { text: "Enums, Types & Color Helpers", link: "/api/enums-and-types" },
                    ],
                },
            ],
            "/contributing/": [
                {
                    text: "Contributor & Maintainer Docs",
                    items: [
                        { text: "Zero-GC WASM Architecture", link: "/contributing/architecture" },
                        { text: "Building & Syncing C++ WASM", link: "/contributing/building-and-syncing-wasm" },
                        { text: "Adding a New Chart or API", link: "/contributing/adding-a-chart-or-api" },
                        { text: "Testing, CI/CD & Releasing", link: "/contributing/testing-and-releasing" },
                    ],
                },
            ],
        },
        socialLinks: [
            { icon: "github", link: "https://github.com/Magpiny/chartplusjs" },
        ],
        editLink: {
            pattern: "https://github.com/Magpiny/chartplusjs/edit/main/docs/:path",
            text: "Edit this page on GitHub",
        },
        footer: {
            message: "Released under the Apache-2.0 License.",
            copyright: "Copyright © 2026 Magpiny",
        },
    },
});
