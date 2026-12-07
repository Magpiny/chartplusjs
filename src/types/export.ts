/**
 * @file src/types/export.ts
 * @description Options interface for native C++23 SVG, PDF, and PNG chart export.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type {
    CpDeflateLevel,
    CpPdfOrientation,
    CpPdfPageSize,
    CpSvgTextMode,
} from "./enums.js";

/**
 * Configuration for `exportFrameToSvg`, `exportFrameToPdf`, `exportFrameToPng`,
 * `PdfDocument`, and `ChartBase.export*` helpers (mirrors C ABI `CpExportOptions`).
 */
export interface ExportOptions {
    /** Raster scale multiplier for PNG exports (e.g., `2` for Retina / HiDPI). */
    readonly scale?: number;
    /** Target print DPI metadata for PDF/PNG exports (default: `96` or `300`). */
    readonly dpi?: number;
    /** Omits the background fill rectangle when `true`. */
    readonly transparentBackground?: boolean;
    /** Produces byte-for-byte deterministic output (omits timestamps/random IDs). */
    readonly deterministic?: boolean;
    /** Enables Deflate stream compression inside PDF content streams. */
    readonly compressPdf?: boolean;
    /** Emits responsive `viewBox` without fixed pixel `width`/`height` on `<svg>`. */
    readonly svgResponsive?: boolean;
    /** Uses linear-light alpha compositing in the software PNG rasterizer. */
    readonly linearAlphaBlend?: boolean;
    /** Number of decimal digits for SVG/PDF coordinates. */
    readonly floatPrecision?: number;
    /** Deflate compression effort for PNG/PDF streams. */
    readonly compression?: CpDeflateLevel;
    /** Controls whether SVG text is emitted natively, with embedded font, or as paths. */
    readonly svgTextMode?: CpSvgTextMode;
    /** Physical page preset for PDF exports (`VIEWPORT`, `A4`, `LETTER`, `CUSTOM_MM`). */
    readonly pdfPageSize?: CpPdfPageSize;
    /** PDF page orientation (`AUTO`, `PORTRAIT`, `LANDSCAPE`). */
    readonly pdfOrientation?: CpPdfOrientation;
    /** PDF page margin in millimeters. */
    readonly pdfMarginMm?: number;
    /** Custom PDF page width in millimeters when `pdfPageSize` is `CUSTOM_MM`. */
    readonly pdfCustomWidthMm?: number;
    /** Custom PDF page height in millimeters when `pdfPageSize` is `CUSTOM_MM`. */
    readonly pdfCustomHeightMm?: number;
    /** Safety cap on maximum PNG raster width or height in pixels. */
    readonly maxPixelDim?: number;
    /** Safety cap on maximum exported buffer size in bytes. */
    readonly maxOutputBytes?: number;
    /** Optional raw handle from `FontFace.rawHandle` for embedded TTF rendering. */
    readonly fontHandle?: number;
    /** Preferred CSS/PDF font family name. */
    readonly fontFamily?: string;
    /** Document metadata title embedded in SVG/PDF output. */
    readonly title?: string;
    /** Document metadata description embedded in SVG/PDF output. */
    readonly description?: string;
    /** Document metadata author embedded in PDF output. */
    readonly author?: string;
}
