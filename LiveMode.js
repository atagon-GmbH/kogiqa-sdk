/*
 * Copyright (c) 2026.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */

import {spawn} from "child_process";
import {ensureBinary} from "./downloadBinary.js";
import Helper from "./Helper.js";
import {extractedPath} from "./config.js";

const appBinPath = Helper.getAppBinPath(extractedPath);
const liveProcesses = new Set();
let processHandlersRegistered = false;


function killLiveProcesses() {
    for (const child of liveProcesses) {
        if (child.exitCode === null) {
            child.kill();
        }
    }
    liveProcesses.clear();
}


function registerProcessHandlers() {
    if (processHandlersRegistered) {
        return;
    }
    processHandlersRegistered = true;

    process.once("exit", killLiveProcesses);
    process.once("SIGINT", () => {
        killLiveProcesses();
        process.exit(130);
    });
    process.once("SIGTERM", () => {
        killLiveProcesses();
        process.exit(143);
    });
}


function stopLiveMode(child) {
    if (!child) {
        return;
    }

    liveProcesses.delete(child);
    if (child.exitCode === null) {
        child.kill();
    }
}



export async function startLiveMode(port) {
    await ensureBinary();

    registerProcessHandlers();

    console.log(`[kogi] Starting app in live mode on port ${port}...`);

    const child = spawn(appBinPath, ["--", "--live", "--no-auto-update", `--livePort=${port}`], {
        stdio: ["ignore", "ignore", "inherit"],
    });

    liveProcesses.add(child);
    child.once("exit", () => liveProcesses.delete(child));
    child.on("error", (err) => {
        console.error("[kogi] Failed to start the app:", err);
    });

    try {
        await Helper.waitForPort(port);
    } catch (error) {
        stopLiveMode(child);
        throw error;
    }

    return child;
}


export {stopLiveMode};
export default startLiveMode;
