/**
 * @file scripts/sync-wasm.mjs
 * @description Syncs compiled chartplus_wasm.wasm and chartplus_wasm.js from a local
 *              chartplus build or GitHub Release bundle with SHA-256 integrity checks.
 * @author Magpiny <magpinytech@gmail.com>
 * @license Apache-2.0
 */
// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = resolve(fileURLToPath(new URL("..", import.meta.url)));
const WASM_DIST_DIR = join(ROOT_DIR, "wasm-dist");
const CORE_REPO = process.env.CHARTPLUS_CORE_REPO ?? "Magpiny/chartplus";
const ALLOWED_ARTIFACT_FILES = new Set(["chartplus_wasm.wasm", "chartplus_wasm.js"]);

function sha256(buffer) {
    return createHash("sha256").update(buffer).digest("hex");
}

function parseArgs(argv) {
    const localIdx = argv.indexOf("--local");
    const tagIdx = argv.indexOf("--tag");
    const localArg = localIdx !== -1 ? argv[localIdx + 1] : undefined;
    const tagArg = tagIdx !== -1 ? argv[tagIdx + 1] : undefined;

    if (localIdx !== -1 && (!localArg || localArg.startsWith("--"))) {
        throw new Error("Missing directory path after --local.");
    }
    if (tagIdx !== -1 && (!tagArg || tagArg.startsWith("--"))) {
        throw new Error("Missing release tag after --tag.");
    }
    if (tagArg && !/^[A-Za-z0-9._-]+$/.test(tagArg)) {
        throw new Error(`Invalid release tag: ${tagArg}`);
    }

    return {
        localDir: localArg ? resolve(localArg) : null,
        tag: tagArg ?? "wasm-latest",
    };
}

async function syncFromLocal(localDir) {
    await mkdir(WASM_DIST_DIR, { recursive: true });
    for (const file of ALLOWED_ARTIFACT_FILES) {
        await cp(join(localDir, file), join(WASM_DIST_DIR, file));
    }
    const wasmBytes = await readFile(join(WASM_DIST_DIR, "chartplus_wasm.wasm"));
    const jsBytes = await readFile(join(WASM_DIST_DIR, "chartplus_wasm.js"));
    const manifest = {
        sourceRepo: "local",
        coreCommit: "local-dev",
        releaseTag: "v0.1.8",
        builtAt: new Date().toISOString(),
        sha256: {
            "chartplus_wasm.wasm": sha256(wasmBytes),
            "chartplus_wasm.js": sha256(jsBytes),
        },
    };
    await writeFile(
        join(WASM_DIST_DIR, "abi-manifest.json"),
        `${JSON.stringify(manifest, null, 2)}\n`,
    );
    console.log(`Synced local Wasm artifacts from ${localDir}`);
}

async function syncFromRelease(tag) {
    const url = `https://github.com/${CORE_REPO}/releases/download/${encodeURIComponent(tag)}/chartplus-wasm-bundle.tar.gz`;
    const headers = process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {};

    const res = await fetch(url, { headers });
    if (!res.ok) {
        throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
    }

    const tempDir = await mkdtemp(join(tmpdir(), "chartplus-wasm-"));
    try {
        const archivePath = join(tempDir, "bundle.tar.gz");
        await writeFile(archivePath, Buffer.from(await res.arrayBuffer()));
        execFileSync("tar", ["-xzf", archivePath, "-C", tempDir]);

        const manifestRaw = await readFile(join(tempDir, "abi-manifest.json"), "utf8");
        const manifest = JSON.parse(manifestRaw);

        if (!manifest || typeof manifest.sha256 !== "object" || manifest.sha256 === null) {
            throw new Error("Invalid abi-manifest.json: missing sha256 map.");
        }

        for (const file of ALLOWED_ARTIFACT_FILES) {
            const expectedHash = manifest.sha256[file];
            if (typeof expectedHash !== "string" || !/^[0-9a-f]{64}$/i.test(expectedHash)) {
                throw new Error(`Missing or malformed SHA-256 digest for ${file}.`);
            }
            const actualHash = sha256(await readFile(join(tempDir, file)));
            if (actualHash !== expectedHash) {
                throw new Error(
                    `SHA-256 mismatch for ${file}: expected ${expectedHash}, got ${actualHash}`,
                );
            }
        }

        await mkdir(WASM_DIST_DIR, { recursive: true });
        for (const file of [...ALLOWED_ARTIFACT_FILES, "abi-manifest.json"]) {
            await cp(join(tempDir, file), join(WASM_DIST_DIR, file));
        }
        const commitLabel =
            typeof manifest.coreCommit === "string" ? manifest.coreCommit.slice(0, 8) : "unknown";
        console.log(`Synced ${CORE_REPO}@${commitLabel} (${tag})`);
    } finally {
        await rm(tempDir, { recursive: true, force: true });
    }
}

const { localDir, tag } = parseArgs(process.argv.slice(2));
if (localDir) {
    await syncFromLocal(localDir);
} else {
    await syncFromRelease(tag);
}
