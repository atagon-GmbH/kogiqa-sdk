#!/usr/bin/env node

/*
 * Copyright (c) 2026.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */

import fs from "fs";
import {spawn} from "child_process";
import {ensureBinary} from "./downloadBinary.js";
import Helper from "./Helper.js";
import {extractedPath} from "./config.js";

const appBinPath = Helper.getAppBinPath(extractedPath);


function printHelp() {
    console.log(`kogiQA desktop client

Usage:
  npx kogi [options]

Downloads the kogiQA desktop client (if needed) and launches it.
Any additional options are passed through to the desktop client.

Options:
  -h, --help     Show this help message.
`);
}


async function launch(args) {
    await ensureBinary();

    if (!fs.existsSync(appBinPath)) {
        throw new Error(`The kogiQA desktop client executable was not found at ${appBinPath}.`);
    }

    console.error("[kogi] Launching the desktop client...");

    await new Promise((resolve, reject) => {
        // Detach so the desktop client keeps running after npx exits.
        const child = spawn(appBinPath, ["--no-auto-update", ...args], {
            detached: true,
            stdio: "ignore",
        });

        child.once("error", (error) => {
            reject(new Error(`Failed to launch the desktop client: ${error.message}`));
        });

        child.once("spawn", () => {
            child.unref();
            resolve(undefined);
        });
    });
}


async function main() {
    const args = process.argv.slice(2);

    if (args.includes("-h") || args.includes("--help")) {
        printHelp();
        return;
    }

    await launch(args);
}


main().catch((error) => {
    console.error(`[kogi] ${error.message ?? error}`);
    process.exitCode = 1;
});
