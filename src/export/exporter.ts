/**
 * @file src/export/exporter.ts
 * @description Native C++23 vector/raster exporters (`SVG`, `PDF`, `PNG`), embedded
 *              TrueType `FontFace` loader, and multi-page `PdfDocument` builder.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import type { FrameList } from "../core/frame-list.js";
import { registerNativeFinalizer, unregisterNativeFinalizer } from "../core/finalizer.js";
import type { ChartplusRuntime } from "../core/runtime.js";
import type { ExportOptions } from "../types/export.js";

const UTF8_DECODER = new TextDecoder("utf-8");

function readAndDestroyExportBuffer(runtime: ChartplusRuntime, bufHandle: number): Uint8Array {
    try {
        const ptr = runtime.exports._CpExportBufferGetData(bufHandle);
        const size = runtime.exports._CpExportBufferGetSize(bufHandle);
        if (ptr === 0 || size === 0) {
            return new Uint8Array(0);
        }
        // Copy out of WASM linear memory so the native buffer can be freed immediately.
        return runtime.exports.HEAPU8.slice(ptr, ptr + size);
    } finally {
        runtime.exports._CpExportBufferDestroy(bufHandle);
    }
}

/**
 * Embedded TrueType font loaded into WebAssembly memory for deterministic SVG/PDF/PNG text export.
 */
export class FontFace implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    private constructor(runtime: ChartplusRuntime, handle: number) {
        this.runtime = runtime;
        this.handle = handle;
        const capturedHandle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpFontFaceDestroy(capturedHandle);
        });
    }

    /**
     * Parses raw `.ttf` / `.otf` bytes into a native `FontFace` handle.
     *
     * @param runtime - Active `ChartplusRuntime`.
     * @param ttfBytes - Raw TrueType font bytes.
     */
    public static fromBytes(runtime: ChartplusRuntime, ttfBytes: Uint8Array): FontFace {
        const handle = runtime.withScratch((arena) => {
            const bytesPtr = arena.alloc(Math.max(ttfBytes.byteLength, 1), 8);
            if (ttfBytes.byteLength > 0) {
                runtime.exports.HEAPU8.set(ttfBytes, bytesPtr);
            }
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpFontFaceCreateFromMemory(
                bytesPtr,
                ttfBytes.byteLength,
                outPtr,
            );
            runtime.checkStatus(status, "CpFontFaceCreateFromMemory");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        return new FontFace(runtime, handle);
    }

    /** Returns the live native WASM handle, throwing if already destroyed. */
    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("FontFace has already been destroyed.");
        }
        return this.handle;
    }

    /** Deterministically frees the native font face. */
    public destroy(): void {
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpFontFaceDestroy(this.handle);
            this.handle = 0;
        }
    }

    /** Alias for `destroy()`. */
    public dispose(): void {
        this.destroy();
    }

    /** Deterministic cleanup hook for TypeScript `using` blocks. */
    public [Symbol.dispose](): void {
        this.destroy();
    }
}

/**
 * Serializes a compiled `FrameList` into crisp, standalone UTF-8 SVG markup.
 *
 * @param frame - Compiled `FrameList` returned by `chart.buildFrame()`.
 * @param options - Optional export settings (precision, text mode, responsive viewBox).
 */
export function exportFrameToSvg(frame: FrameList, options?: ExportOptions): string {
    const rt = frame.runtime;
    const bufHandle = rt.withScratch((arena) => {
        const optPtr = options ? rt.writeExportOptions(arena, options) : 0;
        const outPtr = arena.alloc(4, 4);
        const status = rt.exports._CpExportFrameToSvg(frame.rawHandle, optPtr, outPtr);
        rt.checkStatus(status, "CpExportFrameToSvg");
        return rt.exports.HEAPU32[outPtr >> 2]!;
    });
    const bytes = readAndDestroyExportBuffer(rt, bufHandle);
    return UTF8_DECODER.decode(bytes);
}

/**
 * Serializes a compiled `FrameList` into a vector PDF 1.4 document (`Uint8Array`).
 *
 * @param frame - Compiled `FrameList` returned by `chart.buildFrame()`.
 * @param options - Optional PDF page size, orientation, margins, and metadata.
 */
export function exportFrameToPdf(frame: FrameList, options?: ExportOptions): Uint8Array {
    const rt = frame.runtime;
    const bufHandle = rt.withScratch((arena) => {
        const optPtr = options ? rt.writeExportOptions(arena, options) : 0;
        const outPtr = arena.alloc(4, 4);
        const status = rt.exports._CpExportFrameToPdf(frame.rawHandle, optPtr, outPtr);
        rt.checkStatus(status, "CpExportFrameToPdf");
        return rt.exports.HEAPU32[outPtr >> 2]!;
    });
    return readAndDestroyExportBuffer(rt, bufHandle);
}

/**
 * Rasterizes a compiled `FrameList` inside WebAssembly into a PNG image (`Uint8Array`).
 *
 * @param frame - Compiled `FrameList` returned by `chart.buildFrame()`.
 * @param options - Optional scale multiplier, transparent background, and compression level.
 */
export function exportFrameToPng(frame: FrameList, options?: ExportOptions): Uint8Array {
    const rt = frame.runtime;
    const bufHandle = rt.withScratch((arena) => {
        const optPtr = options ? rt.writeExportOptions(arena, options) : 0;
        const outPtr = arena.alloc(4, 4);
        const status = rt.exports._CpExportFrameToPng(frame.rawHandle, optPtr, outPtr);
        rt.checkStatus(status, "CpExportFrameToPng");
        return rt.exports.HEAPU32[outPtr >> 2]!;
    });
    return readAndDestroyExportBuffer(rt, bufHandle);
}

/**
 * Multi-page vector PDF report builder that appends multiple compiled `FrameList` pages.
 */
export class PdfDocument implements Disposable {
    public readonly runtime: ChartplusRuntime;
    private handle: number;

    /** Creates a new multi-page PDF document with optional page and metadata settings. */
    public constructor(runtime: ChartplusRuntime, options?: ExportOptions) {
        this.runtime = runtime;
        const handle = runtime.withScratch((arena) => {
            const optPtr = options ? runtime.writeExportOptions(arena, options) : 0;
            const outPtr = arena.alloc(4, 4);
            const status = runtime.exports._CpPdfDocumentCreate(optPtr, outPtr);
            runtime.checkStatus(status, "CpPdfDocumentCreate");
            return runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        this.handle = handle;
        registerNativeFinalizer(this, () => {
            runtime.exports._CpPdfDocumentDestroy(handle);
        });
    }

    /** Returns the live native WASM handle, throwing if already destroyed. */
    public get rawHandle(): number {
        if (this.handle === 0) {
            throw new Error("PdfDocument has already been destroyed.");
        }
        return this.handle;
    }

    /** Appends a compiled `FrameList` as a new page in the PDF document. */
    public addFrame(frame: FrameList): this {
        const status = this.runtime.exports._CpPdfDocumentAddFrame(this.rawHandle, frame.rawHandle);
        this.runtime.checkStatus(status, "CpPdfDocumentAddFrame");
        return this;
    }

    /** Finalizes and returns the complete multi-page PDF bytes. */
    public finalize(): Uint8Array {
        const bufHandle = this.runtime.withScratch((arena) => {
            const outPtr = arena.alloc(4, 4);
            const status = this.runtime.exports._CpPdfDocumentFinalize(this.rawHandle, outPtr);
            this.runtime.checkStatus(status, "CpPdfDocumentFinalize");
            return this.runtime.exports.HEAPU32[outPtr >> 2]!;
        });
        return readAndDestroyExportBuffer(this.runtime, bufHandle);
    }

    /** Deterministically frees the native PDF document builder. */
    public destroy(): void {
        if (this.handle !== 0) {
            unregisterNativeFinalizer(this);
            this.runtime.exports._CpPdfDocumentDestroy(this.handle);
            this.handle = 0;
        }
    }

    /** Alias for `destroy()`. */
    public dispose(): void {
        this.destroy();
    }

    /** Deterministic cleanup hook for TypeScript `using` blocks. */
    public [Symbol.dispose](): void {
        this.destroy();
    }
}
