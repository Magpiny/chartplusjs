/**
 * @file src/export/browser_io.ts
 * @description One-line browser file download helpers (`SVG`, `PDF`, `PNG`) and
 *              Safari-compliant clipboard image/SVG copy utility.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { ChartBase } from "../core/chart_base.js";
import { Canvas2DRenderer } from "../render/canvas2d_renderer.js";
import type { Viewport } from "../types/common.js";
import type { ExportOptions } from "../types/export.js";

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
}

const MAX_EXPORT_SCALE = 8;
const MAX_CANVAS_EXPORT_DIM = 16384;
const MAX_FILENAME_LENGTH = 200;

function sanitizeFilename(filename: string, fallback: string): string {
    // Strip ASCII control characters, path separators, reserved characters, and leading dots.
    let cleaned = "";
    for (let i = 0; i < filename.length; ++i) {
        const code = filename.charCodeAt(i);
        if (code < 0x20 || code === 0x7f) {
            continue;
        }
        const ch = filename[i]!;
        cleaned +=
            ch === "/" ||
            ch === "\\" ||
            ch === ":" ||
            ch === "*" ||
            ch === "?" ||
            ch === '"' ||
            ch === "<" ||
            ch === ">" ||
            ch === "|"
                ? "_"
                : ch;
    }
    cleaned = cleaned.replace(/^\.+/, "").trim().slice(0, MAX_FILENAME_LENGTH);
    return cleaned.length > 0 ? cleaned : fallback;
}

function triggerBrowserDownload(blob: Blob, filename: string, fallbackName: string): void {
    if (typeof document === "undefined" || typeof URL === "undefined") {
        throw new Error("Browser download helpers require a DOM environment.");
    }
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = sanitizeFilename(filename, fallbackName);
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    try {
        link.click();
    } finally {
        document.body.removeChild(link);
        // Delay revocation slightly for Safari and Firefox download reliability.
        setTimeout(() => {
            URL.revokeObjectURL(objectUrl);
        }, 1000);
    }
}

/**
 * Renders a chart to a crisp HiDPI PNG `Blob` using the browser's Canvas 2D text
 * engine when no explicit WASM `FontFace` handle is provided (avoiding missing-font
 * tofu boxes in sandboxed WebAssembly). Falls back to WASM `exportPng()` when
 * `options.fontHandle` is set or when DOM canvas encoding is unavailable.
 */
async function renderBrowserPngBlob(
    chart: ChartBase,
    viewport: Viewport,
    options?: ExportOptions,
): Promise<Blob> {
    if (options?.fontHandle === undefined && typeof document !== "undefined") {
        const safeVp = chart.runtime.resolveViewport(viewport);
        const scale =
            typeof options?.scale === "number" && Number.isFinite(options.scale) && options.scale > 0
                ? Math.min(options.scale, MAX_EXPORT_SCALE)
                : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(MAX_CANVAS_EXPORT_DIM, Math.max(1, Math.round(safeVp.width * scale)));
        canvas.height = Math.min(
            MAX_CANVAS_EXPORT_DIM,
            Math.max(1, Math.round(safeVp.height * scale)),
        );

        const ctx = canvas.getContext("2d");
        if (ctx) {
            const frame = chart.buildFrame(safeVp);
            const renderer = new Canvas2DRenderer(chart.runtime);
            renderer.renderToContext(ctx, frame, safeVp.width, safeVp.height, scale);

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob((result) => resolve(result), "image/png");
            });
            if (blob) {
                return blob;
            }
        }
    }

    const pngBytes = chart.exportPng(viewport, options);
    return new Blob([toArrayBuffer(pngBytes)], { type: "image/png" });
}

/**
 * Exports a chart as standalone vector SVG and triggers a browser file download.
 */
export function downloadSvg(
    chart: ChartBase,
    viewport: Viewport,
    filename = "chart.svg",
    options?: ExportOptions,
): void {
    const svg = chart.exportSvg(viewport, options);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    triggerBrowserDownload(blob, filename, "chart.svg");
}

/**
 * Exports a chart as a vector PDF document and triggers a browser file download.
 */
export function downloadPdf(
    chart: ChartBase,
    viewport: Viewport,
    filename = "chart.pdf",
    options?: ExportOptions,
): void {
    const pdfBytes = chart.exportPdf(viewport, options);
    const blob = new Blob([toArrayBuffer(pdfBytes)], { type: "application/pdf" });
    triggerBrowserDownload(blob, filename, "chart.pdf");
}

/**
 * Exports a chart as a HiDPI PNG image and triggers a browser file download.
 * Uses the browser's Canvas 2D text renderer for crisp system fonts unless an
 * explicit `options.fontHandle` is supplied.
 */
export function downloadPng(
    chart: ChartBase,
    viewport: Viewport,
    filename = "chart.png",
    options?: ExportOptions,
): void {
    void renderBrowserPngBlob(chart, viewport, options).then((blob) => {
        triggerBrowserDownload(blob, filename, "chart.png");
    });
}

/**
 * Copies a rendered chart PNG to the system clipboard using Safari-safe
 * synchronous `ClipboardItem` construction (passing a `Promise<Blob>` inside
 * the user gesture). Falls back to copying SVG markup as text when image
 * clipboard permissions are unavailable.
 *
 * @returns `"png"` if copied as an image or `"svg"` if copied as SVG text.
 */
export async function copyChartToClipboard(
    chart: ChartBase,
    viewport: Viewport,
    options?: ExportOptions,
): Promise<"png" | "svg"> {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
        throw new Error("Clipboard API is unavailable in this environment.");
    }

    if (
        typeof ClipboardItem !== "undefined" &&
        typeof navigator.clipboard.write === "function"
    ) {
        const pngBlobPromise = renderBrowserPngBlob(chart, viewport, options);
        try {
            const item = new ClipboardItem({ "image/png": pngBlobPromise });
            await navigator.clipboard.write([item]);
            return "png";
        } catch {
            // Fall through to SVG text copy if image/png clipboard permission is unsupported.
        }
    }

    if (typeof navigator.clipboard.writeText === "function") {
        const svg = chart.exportSvg(viewport, options);
        await navigator.clipboard.writeText(svg);
        return "svg";
    }

    throw new Error("Neither ClipboardItem.write nor clipboard.writeText is supported.");
}
