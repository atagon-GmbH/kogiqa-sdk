/*
 * Copyright (c) 2025.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */


import fs, {promises as fs2} from "fs";
import net from "net";
import path from "path";
import {execFile, execSync} from "child_process";
import {promisify} from "util";

const execFileAsync = promisify(execFile);

const Helper = function () {
    function newId(length = 12) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    function now() {
        return Date.now() / 1000
    }

    function isUndefined(value) {
        return value === undefined || value === null || value.toString() === "undefined" || value.toString() === "null"
    }

    function isEmpty(value) {
        return isUndefined(value) || value === ""
    }

    /**
     * @param {number} ms
     */
    function sleep(ms) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }

    /**
     * Simple timeout function
     *
     * @template P Return type of the main promise
     * @template R Return type of the timeout branch (callback or fallback)
     * @param {Promise<P>} promise The main promise to race
     * @param {number} timeoutDuration Timeout in milliseconds
     * @param {R} fallback Value to use on timeout if no callback is provided
     * @param {(() => R | Promise<R>)=} callback Optional function invoked on timeout; its return type becomes the function's return type for the timeout branch
     * @returns {Promise<P | R>}
     */
    async function timeout(promise, timeoutDuration, fallback, callback) {
        //return pTimeout(promise, {milliseconds: timeoutDuration, fallback: fallback})
        let timer;
        return Promise.race([
            promise,
            new Promise((resolve) => timer = setTimeout(() => {
                resolve(fallback);
                if (callback) {
                    callback();
                }
            }, timeoutDuration))
        ]).finally(() => {
            clearTimeout(timer)
            timer = null
        });
    }

    /**
     * @param {() => any} checkFunction
     * @param {any} targetState
     * @param {() => void} onError
     * @param {number} maxWaitTimeInSeconds
     * @param {number} turnTime - in s
     */
    async function waitFor(checkFunction, targetState, onError, maxWaitTimeInSeconds = 50, turnTime = 1) {
        let currentState = ""
        let waitCount = 0
        const maxIterations = maxWaitTimeInSeconds / turnTime

        const normalizedTarget = (targetState ?? "").toString().trim().toLowerCase().replace(/\n/g, '')

        while (currentState !== normalizedTarget) {
            if (waitCount > maxIterations) {
                onError?.()
                return "error"
            }

            currentState = await timeout(checkFunction(), 2500, "timeout")
            currentState = (currentState ?? "").toString().trim().toLowerCase().replace(/\n/g, '')

            if (currentState === normalizedTarget) {
                return currentState
            }

            await sleep(turnTime * 1000)
            waitCount++
        }

        return currentState
    }

    function getFunctionAsString(fn, ...args) {
        let functionString;
        if (typeof fn === 'function') {
            functionString = fn.toString();
        } else {
            functionString = fn;
        }

        functionString = functionString.replace(/`/g, '\\`').replace(/'/g, "\\'");

        if (typeof fn === 'function') {
            return `((${functionString})(...${JSON.stringify(args)}))`;
        } else {
            return functionString;
        }
    }

    function random(rangeStart = 0, rangeEnd = 1000) {
        if (!Number.isInteger(rangeStart) || !Number.isInteger(rangeEnd) || rangeEnd < rangeStart) {
            throw new TypeError('min and max must be integers, and max ≥ min');
        }

        return rangeStart + Math.floor(Math.random() * (rangeEnd - rangeStart + 1));
    }

    function getRandomElement(array) {
        return array[random(0, array.length - 1)]
    }

    async function checkAuth(url = "", accessToken = "") {
        try {
            url = url.replace("ws://", "http://")
            url = url.replace("wss://", "https://")

            let headers = new Headers();
            headers.append("Content-Type", "application/json");
            headers.append("accept-encoding", "gzip, deflate, br");

            headers.append("Authorization", `Bearer ${accessToken.replace("Bearer ", "").trim()}`);

            const response = await fetch(url, {
                method: 'GET',
                headers: headers

            });

            const data = await response.json();
            return data

        } catch (error) {
            throw new Error(`An unexpected error occurred when validating the access token.  (url: "${url}", accessToken: "${accessToken.substring(0, 5)}...", message: ${error.message}, message: ${error.cause})`)
        }

    }

    function normalizeUrl(url = "") {
        url = url.trim();

        // Add https:// if missing
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'http://' + url;
        }

        return url;
    }

    function parseUrl(url) {
        try {
            url = normalizeUrl(url)
            let urlObject = new URL(url);
            return {success: true, urlObject: urlObject};
        } catch (error) {
            return {success: false, error: error};
        }
    }

    async function autoRetry(callback, maxRetries = 3, delay = 1000) {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const result = await callback(attempt);

                if (result.hasOwnProperty("success")) {
                    if (attempt < maxRetries && !result.success) {
                        await sleep(delay)
                        continue;
                    }
                }

                return result;
            } catch (error) {
                if (attempt >= maxRetries) {
                    throw error;
                }

                await sleep(delay)

            }
        }
    }

    async function handelLocalFile(item) {
        if (Buffer.isBuffer(item)) {
            return `data:application/octet-stream;base64,${item.toString("base64")}`;
        } else if (typeof item === 'string') {
            if (fs.existsSync(item)) {
                let readFile = await fs2.readFile(item);
                return `data:application/octet-stream;base64,${readFile.toString("base64")}`;
            } else if (item.startsWith('data:')) {
                return item
            } else if (item.startsWith('http://') || item.startsWith('https://')) {
                return item
            } else {
                return item
            }
        } else {
            throw new Error('Unsupported input type');
        }

    }

    function getFirstFreePort(port) {
        return new Promise((resolve) => {
            const server = net.createServer();

            server.once('error', (err) => {
                if (err["code"] === 'EADDRINUSE') {
                    // Port is taken, try the next one
                    resolve(getFirstFreePort(port + 1));
                } else {
                    // For other errors, let's just use port 0 to get a random one
                    resolve(getRandomFreePort());
                }
            });

            server.once('listening', () => {
                server.close(() => resolve(port));
            });

            server.listen(port);
        });
    }

    function getRandomFreePort() {
        return new Promise((resolve) => {
            const server = net.createServer();
            server.listen(0, () => {
                const res = server.address();
                server.close(() => resolve(res["port"]));
            });
        });
    }

    /**
     * Waits until something is accepting connections on the given port.
     * @param {number} port
     * @param {number} [retries]
     * @param {number} [intervalInMs]
     */
    async function waitForPort(port, retries = 100, intervalInMs = 300) {
        for (let i = 0; i < retries; i++) {
            const isOpen = await new Promise((resolve) => {
                const socket = net.createConnection({port: port, host: "127.0.0.1"});
                socket.once("connect", () => {
                    socket.destroy();
                    resolve(true);
                });
                socket.once("error", () => {
                    socket.destroy();
                    resolve(false);
                });
            });

            if (isOpen) {
                return;
            }

            await sleep(intervalInMs);
        }

        throw new Error(`The kogiQA app did not start in time (port: ${port}).`);
    }

    function getDownloadUrl(url, version) {
        const platform = process.platform;
        const arch = process.arch;
        let osPart, archPart;

        if (platform === "darwin") {
            osPart = "mac";
            archPart = arch === "arm64" ? "arm64" : "x64";
        } else if (platform === "win32") {
            osPart = "win";
            archPart = "x64";
        } else if (platform === "linux") {
            osPart = "linux";
            archPart = arch === "arm64" ? "arm64" : "x64";
        } else {
            throw new Error(`Unsupported platform: ${platform}`);
        }

        // Dedicated portable ZIP created by desktop-client/deploy.js. This is a
        // production build, independent of electron-builder's updater ZIPs.
        return `${url}/kogiqa-${archPart}-${osPart}-portable.zip`;
    }

    function getAppBinPath(extractedPath) {
        if (process.platform === "darwin") {
            return path.join(extractedPath, "kogiQA.app", "Contents", "MacOS", "kogiQA");
        }

        const candidates = process.platform === "win32"
            ? ["kogiQA.exe", "kogi-qa.exe"]
            : ["kogiQA", "kogi-qa"];

        for (const name of candidates) {
            const candidatePath = path.join(extractedPath, name);
            if (fs.existsSync(candidatePath)) {
                return candidatePath;
            }
        }

        return path.join(extractedPath, candidates[0]);
    }

    function extractZip(zipPath, extractedPath) {
        console.error(`[kogi] Extracting ZIP ${zipPath} to ${extractedPath}...`);
        if (process.platform === "win32") {
            execSync(`powershell -command "Expand-Archive -Force -Path '${zipPath}' -DestinationPath '${extractedPath}'"`, {stdio: ['ignore', 'ignore', 'inherit']});
        } else {
            execSync(`unzip -o "${zipPath}" -d "${extractedPath}"`, {stdio: 'ignore'});
        }
    }

    // When launched with `sudo`, SUDO_UID/SUDO_GID identify the invoking user.
    // Chown what we create to them so a later non-root run can remove and replace it.
    function restoreOwnership(targetPath) {
        if (typeof process.getuid !== "function" || process.getuid() !== 0) {
            return;
        }

        const uid = Number.parseInt(process.env.SUDO_UID ?? "", 10);
        const gid = Number.parseInt(process.env.SUDO_GID ?? "", 10);
        if (!Number.isInteger(uid) || !Number.isInteger(gid) || !fs.existsSync(targetPath)) {
            return;
        }

        fs.chownSync(targetPath, uid, gid);
        for (const entry of fs.readdirSync(targetPath, {withFileTypes: true})) {
            const entryPath = path.join(targetPath, entry.name);
            if (entry.isDirectory() && !entry.isSymbolicLink()) {
                restoreOwnership(entryPath);
            } else {
                fs.lchownSync(entryPath, uid, gid);
            }
        }
    }

    async function openLiveWindow(port = 500) {
        const url = `kogi://start-live?port=${port}`;

        switch (process.platform) {
            case "win32":
                await execFileAsync("cmd", ["/c", "start", "", url]);
                break;

            case "darwin":
                await execFileAsync("open", [url]);
                break;

            case "linux":
                await execFileAsync("xdg-open", [url]);
                break;

            default:
                throw new Error(`Unsupported platform: ${process.platform}`);
        }
    }

    return {
        newId,
        now,
        autoRetry,
        isUndefined,
        isEmpty,
        waitFor,
        waitForPort,
        sleep,
        handelLocalFile,
        timeout,
        getFunctionAsString,
        getRandomElement,
        openLiveWindow,
        getFirstFreePort,
        getDownloadUrl,
        getAppBinPath,
        extractZip,
        restoreOwnership,
        checkAuth,
        parseUrl
    }

}()

export default Helper;
