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

function getMissingDisplayError() {
    if (process.platform !== "linux") {
        return null;
    }

    if (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) {
        return null;
    }

    return new Error(
        "The local kogiQA app cannot start because no graphical display was found " +
        "(DISPLAY and WAYLAND_DISPLAY are both unset). This is a headless Linux environment. " +
        "Run the test under a virtual display (e.g. `xvfb-run -a node yourTest.js`) " +
        "or use a cloud browser type such as \"chrome\" instead of \"local\"."
    );
}


export async function startLiveMode(port) {
    const displayError = getMissingDisplayError();
    if (displayError) {
        throw displayError;
    }

    await ensureBinary();

    registerProcessHandlers();

    console.log(`[kogi] Starting app in live mode on port ${port}...`);

    const child = spawn(appBinPath, ["--", "--live", "--no-auto-update", `--livePort=${port}`], {
        stdio: ["ignore", "ignore", "pipe"],
    });

    liveProcesses.add(child);
    child.once("exit", () => liveProcesses.delete(child));

    let stderr = "";
    child.stderr?.on("data", (chunk) => {
        stderr = (stderr + chunk.toString()).slice(-4000);
    });

    let settled = false;
    const earlyExit = new Promise((_, reject) => {
        child.once("error", (err) => {
            if (settled) return;
            reject(new Error(`Failed to launch the kogiQA app: ${err.message}`));
        });
        child.once("exit", (code, signal) => {
            if (settled) return;
            const reason = signal ? `signal ${signal}` : `exit code ${code}`;
            reject(new Error(`The kogiQA app exited before it was ready (${reason}).`));
        });
    });
    // The process may exit later (e.g. after a successful start); keep that
    // rejection from surfacing as an unhandled promise rejection.
    earlyExit.catch(() => {
    });

    try {
        await Promise.race([Helper.waitForPort(port), earlyExit]);
    } catch (error) {
        stopLiveMode(child);
        if (stderr.trim()) {
            error.message += `\n--- kogiQA app output ---\n${stderr.trim()}`;
        }
        throw error;
    } finally {
        settled = true;
    }

    return child;
}


export {stopLiveMode};
export default startLiveMode;
