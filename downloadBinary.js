#!/usr/bin/env node

/*
 * Copyright (c) 2026.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 */

import fs from "fs";
import path from "path";
import {Readable} from "stream";
import {pipeline} from "stream/promises";
import Helper from "./Helper.js";
import {appVersion, baseDirname, baseURL, extractedPath, installedVersionFile} from "./config.js";

const installStamp = `${appVersion}-zip`;
const archivePath = path.join(baseDirname, "kogiqa.zip");
const tmpExtractPath = `${extractedPath}.tmp`;


function getInstalledVersion() {
    try {
        return fs.readFileSync(installedVersionFile, "utf-8").trim();
    } catch {
        return null;
    }
}


export function isBinaryUpToDate() {
    return fs.existsSync(Helper.getAppBinPath(extractedPath)) && getInstalledVersion() === installStamp;
}


async function downloadBinary() {
    const appDownloadURL = Helper.getDownloadUrl(baseURL, appVersion);

    fs.rmSync(tmpExtractPath, {recursive: true, force: true});

    try {
        console.error(`[kogi] Downloading app from ${appDownloadURL}...`);

        const response = await fetch(appDownloadURL);
        if (!response.ok || !response.body) {
            throw new Error(`Failed to download ${appDownloadURL} (HTTP ${response.status}).`);
        }

        const total = Number.parseFloat(response.headers.get("content-length") ?? "");
        let downloaded = 0;

        // @ts-ignore - the DOM and Node stream typings use slightly different ReadableStream generics
        const body = Readable.fromWeb(response.body);
        body.on("data", (chunk) => {
            downloaded += chunk.length;
            const progress = total ? `${((downloaded / total) * 100).toFixed(1)}%` : `${(downloaded / 1e6).toFixed(2)} MB`;
            process.stderr.write(`\r[kogi] Downloading... ${progress}`);
        });

        await pipeline(body, fs.createWriteStream(archivePath));
        console.error('\n[kogi] Download complete.');

        // Extract to a temporary directory and swap it into place only once a
        // valid binary is confirmed, so a failed download can never destroy an
        // existing working installation.
        Helper.extractZip(archivePath, tmpExtractPath);

        const tmpBinPath = Helper.getAppBinPath(tmpExtractPath);
        if (!fs.existsSync(tmpBinPath)) {
            throw new Error(
                `Expected binary not found at ${tmpBinPath}. Check the archive's internal folder structure.`
            );
        }

        if (process.platform !== "win32") {
            fs.chmodSync(tmpBinPath, 0o755);
        }

        fs.rmSync(extractedPath, {recursive: true, force: true});
        fs.renameSync(tmpExtractPath, extractedPath);
        fs.writeFileSync(installedVersionFile, installStamp);

        Helper.restoreOwnership(baseDirname);

        console.error("[kogi] Download and installation complete.");
    } catch (error) {
        fs.rmSync(tmpExtractPath, {recursive: true, force: true});
        throw error;
    } finally {
        fs.rmSync(archivePath, {force: true});
    }
}


export async function ensureBinary() {
    if (isBinaryUpToDate()) {
        return;
    }

    const installedVersion = getInstalledVersion();
    if (installedVersion && installedVersion !== installStamp) {
        console.log(`[kogi] App version changed (${installedVersion} -> ${installStamp}). Reinstalling...`);
    }

    await downloadBinary();
}

export default downloadBinary;
