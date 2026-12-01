import { defineConfig } from "vitepress";

export default defineConfig({
    title: "ChartplusJS",
    description:
        "Zero-GC C++23 WebAssembly 2D & 3D scientific and financial charting engine for TypeScript.",
    cleanUrls: true,
    themeConfig: {
        search: { provider: "local" },
        nav: [
            { text: "Guide", link: "/guide/getting-started" },
            { text: "Architecture", link: "/guide/architecture" },
            { text: "Real-Time Telemetry", link: "/guide/realtime-telemetry" },
            { text: "API Reference", link: "/api/charts" },
        ],
        sidebar: [
            {
                text: "Introduction",
                items: [
                    { text: "Getting Started", link: "/guide/getting-started" },
                    { text: "Zero-GC WASM Architecture", link: "/guide/architecture" },
                    { text: "10 kHz+ Real-Time Telemetry", link: "/guide/realtime-telemetry" },
                ],
            },
            {
                text: "Reference",
                items: [{ text: "Chart Families & Options", link: "/api/charts" }],
            },
        ],
        footer: {
            message: "Released under the Apache-2.0 License.",
            copyright: "Copyright © 2026 Magpiny",
        },
    },
});
