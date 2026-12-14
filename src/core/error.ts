/**
 * @file src/core/error.ts
 * @description `ChartplusError` exception class and `checkCpStatus` native C FFI error decoder.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { CpStatus } from "../types/enums.js";
import type { ChartplusWasmExports } from "../abi/exports.js";

/**
 * Error thrown whenever a Chartplus C ABI / WASM call returns a non-OK
 * `CpStatus` code, enriched with the thread-local diagnostic message from
 * `CpGetLastErrorMessage()`.
 */
export class ChartplusError extends Error {
    public readonly status: CpStatus;
    public readonly statusName: string;
    public readonly context: string;
    public readonly detail: string;

    public constructor(
        status: CpStatus,
        context: string,
        detail = "",
        statusName?: string,
    ) {
        const resolvedName = statusName ?? Object.keys(CpStatus)[status] ?? "CP_STATUS_UNKNOWN";
        const formattedStatus = resolvedName.startsWith("CP_STATUS_")
            ? resolvedName
            : `CP_STATUS_${resolvedName}`;
        const suffix = detail.length > 0 ? ` — ${detail}` : "";
        super(`${context}: ${formattedStatus} (${status})${suffix}`);

        this.name = "ChartplusError";
        this.status = status;
        this.statusName = formattedStatus;
        this.context = context;
        this.detail = detail;
    }
}

/**
 * Validates a `CpStatus` return code from the WASM module and throws a
 * `ChartplusError` populated with `CpStatusToString` and `CpGetLastErrorMessage`.
 */
export function checkCpStatus(
    exports: ChartplusWasmExports,
    status: number,
    context: string,
): void {
    if (status === (CpStatus.OK as number)) {
        return;
    }
    const namePtr = exports._CpStatusToString(status);
    const statusName =
        namePtr !== 0 ? exports.UTF8ToString(namePtr) : undefined;
    const msgPtr = exports._CpGetLastErrorMessage();
    const detail = msgPtr !== 0 ? exports.UTF8ToString(msgPtr) : "";
    exports._CpClearLastError();
    throw new ChartplusError(status as CpStatus, context, detail, statusName);
}
