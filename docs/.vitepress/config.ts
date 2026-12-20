/**
 * @file docs/.vitepress/config.ts
 * @description VitePress site configuration for ChartplusJS v2.0.0 — unified User Docs
 *              (all 33 charts + SVG/PNG/PDF export), Contributor Guide, and TypeDoc Technical API.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const ROOT_DIST_ENTRY = fileURLToPath(new URL("../../dist/index.js", import.meta.url));

export default defineConfig({
    title: "ChartplusJS",
    description:
        "33 fast, smooth 2D/3D WebAssembly charts + SVG, PNG, and PDF export for React, Vite, Web Workers, Node.js, Bun, and Deno.",
    base: "/chartplusjs/",
    cleanUrls: true,
    lastUpdated: true,
    appearance: true,
    ignoreDeadLinks: [/\/typedoc\//],
    vite: {
        resolve: {
            alias: [
                { find: /^chartplusjs$/, replacement: ROOT_DIST_ENTRY },
            ],
        },
        optimizeDeps: {
            exclude: ["chartplusjs"],
        },
    },
    head: [
        ["link", { rel: "icon", type: "image/png", href: "/chartplusjs/logo.png" }],
        ["link", { rel: "shortcut icon", type: "image/png", href: "/chartplusjs/logo.png" }],
        ["link", { rel: "apple-touch-icon", href: "/chartplusjs/logo.png" }],
        ["meta", { name: "theme-color", content: "#0b1d3a" }],
        ["meta", { name: "viewport", content: "width=device-width, initial-scale=1.0" }],
    ],
    themeConfig: {
        logo: "/logo.png",
        siteTitle: "ChartplusJS",
        search: { provider: "local" },
        nav: [
            { text: "Playground", link: "/playground" },
            { text: "Guide", link: "/guide/getting-started", activeMatch: "/guide/" },
            { text: "Charts (33)", link: "/charts/line-and-area", activeMatch: "/charts/" },
            { text: "Export", link: "/guide/exporting-svg-png-pdf" },
            {
                text: "Technical API (TypeDoc)",
                link: "/typedoc/index.html",
                target: "_self",
            },
            {
                text: "Contributors",
                link: "/contributing/architecture",
                activeMatch: "/contributing/",
            },
            {
                text: "v2.0.0",
                items: [
                    {
                        text: "Technical API (TypeDoc)",
                        link: "/typedoc/index.html",
                        target: "_self",
                    },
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
                        { text: "Exporting SVG, PNG, PDF & Clipboard", link: "/guide/exporting-svg-png-pdf" },
                        { text: "Bundlers, Workers & Runtimes", link: "/guide/bundlers-and-runtimes" },
                        { text: "Configuration, Themes & 3D", link: "/guide/configuration-and-themes" },
                        { text: "Canvas Host & Interactivity", link: "/guide/interactivity-and-canvas" },
                        { text: "10 kHz+ Real-Time Telemetry", link: "/guide/realtime-telemetry" },
                    ],
                },
                {
                    text: "Core 10 Charts",
                    collapsed: false,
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
                    text: "Extended 23 Charts (v2.0.0)",
                    collapsed: false,
                    items: [
                        { text: "11–14. Financial Extended", link: "/charts/financial-extended" },
                        { text: "15–20. Statistical & Scientific", link: "/charts/statistical-and-scientific" },
                        { text: "21–31. Specialized & Engineering", link: "/charts/specialized-and-engineering" },
                        { text: "32–33. Composite Overlays", link: "/charts/composite-overlays" },
                    ],
                },
            ],
            "/charts/": [
                {
                    text: "Core 10 Charts",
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
                    text: "Extended 23 Charts (v2.0.0)",
                    items: [
                        { text: "11–14. Heikin-Ashi, Renko, Kagi & Volume Profile", link: "/charts/financial-extended" },
                        { text: "15–20. Box, Violin, Bubble, Contour, Error Bar & Horizon", link: "/charts/statistical-and-scientific" },
                        { text: "21–31. Radar, Gantt, Waterfall, Polar, Smith, Funnel, Wind Rose, Sunburst, Sankey, Treemap & Calendar", link: "/charts/specialized-and-engineering" },
                        { text: "32–33. Multi-Layer Composite Overlays", link: "/charts/composite-overlays" },
                    ],
                },
                {
                    text: "Guides & Export",
                    items: [
                        { text: "Getting Started", link: "/guide/getting-started" },
                        { text: "Exporting SVG, PNG, PDF & Clipboard", link: "/guide/exporting-svg-png-pdf" },
                    ],
                },
            ],
            "/api/": [
                {
                    text: "API Reference",
                    items: [
                        { text: "Runtime, FrameList & Host", link: "/api/runtime-and-core" },
                        { text: "Chart Classes & Specs (All 33)", link: "/api/charts" },
                        { text: "Telemetry, Decimation & Stats", link: "/api/telemetry-and-math" },
                        { text: "Enums, Types & Color Helpers", link: "/api/enums-and-types" },
                        { text: "Full Technical API (TypeDoc) ↗", link: "/typedoc/index.html", target: "_self" },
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
                        { text: "Full Technical API (TypeDoc) ↗", link: "/typedoc/index.html", target: "_self" },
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
