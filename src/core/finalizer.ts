/**
 * @file src/core/finalizer.ts
 * @description Shared `FinalizationRegistry` safety net for native WebAssembly handles.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

interface NativeFinalizerToken {
    readonly disposeFn: () => void;
}

const nativeHandleRegistry: FinalizationRegistry<NativeFinalizerToken> | null =
    typeof FinalizationRegistry === "function"
        ? new FinalizationRegistry<NativeFinalizerToken>((held) => {
              held.disposeFn();
          })
        : null;

/**
 * Registers a native WASM resource wrapper with `FinalizationRegistry` so leaked
 * handles are reclaimed if a caller forgets `.destroy()` or `using`.
 */
export function registerNativeFinalizer(target: object, disposeFn: () => void): void {
    nativeHandleRegistry?.register(target, { disposeFn }, target);
}

/**
 * Unregisters a previously registered wrapper once deterministic `.destroy()` runs.
 */
export function unregisterNativeFinalizer(target: object): void {
    nativeHandleRegistry?.unregister(target);
}
