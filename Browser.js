/*
 * Copyright (c) 2025.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */

import {SocketManager} from "./libs/Socket.js";
import Helper from "./Helper.js";
import {TunnelClient} from "./libs/TunnelClient.js";
import {startLiveMode, stopLiveMode} from "./LiveMode.js";

const backendURLs = ["wss://runner1.validator.atagon.com", "wss://runner2.validator.atagon.com", "wss://runner3.validator.atagon.com"]

/**
 * @typedef {(
 *   "topleft" | "top-left" | "top left" | "topcenter" | "top" | "top center" | "topright" |
 *   "top-right" | "top right" | "right-top" | "rightTop" |
 *   "centerleft" | "left" | "center left" | "center" | "centerright" | "center right" | "right" |
 *   "bottomleft" | "bottom-left" | "bottom left" | "bottomcenter" | "bottom center" | "bottom" |
 *   "bottomright" | "bottom-right" | "bottom right" |
 *   "oben links" | "links oben" | "oben mitte" | "oben rechts" | "rechts oben" |
 *   "mitte links" | "mittig links" | "mitte" | "mittig" | "in der mitte" | "mitte rechts" | "mittig rechts" |
 *   "unten links" | "links unten" | "unten mitte" | "unten rechts" | "rechts unten" |
 *   "arriba izquierda" | "arriba centro" | "arriba derecha" |
 *   "centro izquierda" | "centro" | "centro derecha" |
 *   "abajo izquierda" | "abajo centro" | "abajo derecha" |
 *   "haut gauche" | "haut centre" | "haut droite" |
 *   "centre gauche" | "centre" | "centre droite" |
 *   "bas gauche" | "bas centre" | "bas droite"
 * )} Position
 */
class Browser {
    /**
     * @param {any} accessToken
     * @param {string} browserType
     * @param {string} sessionId
     * @param {string} sessionName
     * @param {string} [backendURL]
     */
    constructor(accessToken, browserType = "", sessionId, sessionName, backendURL) {
        this.socket = new SocketManager();
        this.accessToken = accessToken;
        this.tunnelClient = null;
        this.isClosed = false;
        this.exposedPorts = [];

        this.isLocalRunner = browserType.toLowerCase() === "local" || browserType.toLowerCase() === "localhost"
        // Local mode and live mode are the same thing.
        this.browserType = this.isLocalRunner ? "live" : browserType;

        this.localAppProcess = null;
        this.backendURL = backendURL


        this.currentSessionId = sessionId;
        this.sessionName = sessionName;
    }

    /**
     *  Start a new remote browser session in the cloud.
     * @param {any} accessToken - Your api token of your account
     * @param {'chrome'|'edge'|'firefox'|'safari'|'local'} [browserType="chrome"] - The name of the browser to test against
     * @param {string?} [sessionName] - This is the name that appears in the recordings view describing this session.
     * @param {string?} [sessionId]
     * @param {string?} [backendURL]
     * @returns {Promise<Browser>}
     */
    static async start(accessToken, browserType, sessionName = "", sessionId = "", backendURL) {

        if (Helper.isEmpty(sessionId)) {
            sessionId = Helper.newId()
        }

        if (Helper.isEmpty(browserType)) {
            browserType = "chrome"
        }

        if (Helper.isEmpty(sessionName)) {
            sessionName = `New Session ${sessionId.toString().substring(0, 3)}`
        }

        let currentBackendURL = backendURL
        if (Helper.isEmpty(backendURL)) {
            currentBackendURL = Helper.getRandomElement(backendURLs)
        }

        const browser = new Browser(accessToken, browserType, sessionId, sessionName, currentBackendURL);

        if (browser.isLocalRunner) {
            let port = await Helper.getFirstFreePort(3982)
            browser.localAppProcess = await startLiveMode(port)
            browser.backendURL = `ws://localhost:${port}`
        }

        await browser._checkAPIKey(accessToken);
        await browser.socket.connect(`${browser.backendURL}/sessionSocket?authToken=${accessToken}&sessionId=${sessionId}`);


        let result = await browser.socket.request("session.setup", {
            sessionId: sessionId,
            title: sessionName,
            options: {browserName: browserType}
        });

        if (!result.success) {
            throw new Error(result.error);
        }

        return browser

    }

    _stopLocalApp() {
        stopLiveMode(this.localAppProcess);
        this.localAppProcess = null;
    }


    async _checkAPIKey(accessToken) {
        if (!this.isLocalRunner) {
            if (Helper.isEmpty(accessToken)) {
                throw new Error(`Please enter a valid API token. You can create one by going to the Kogi app, selecting 'Settings' and creating a new one.`);
            }

            let response = await Helper.checkAuth(this.backendURL + "/checkAuth", accessToken)
            if (!response.success) {
                throw new Error(response.error ?? "Unexpected error when validating the authorisation token.");
            }
        }

    }

    /**
     * This runs a step that you probably don't need, but you can use it if you know what you're doing.
     * @param step
     * @param {number} [timeout]
     * @returns {Promise<any>}
     */
    async runStep(step = {}, timeout) {
        if (this.isClosed) {
            throw new Error("Browser session closed earlier in this run (via `.close`). Start a new session to continue.");
        }

        let result = await this.socket.request("session.runStep", {
            step: step,
            sessionId: this.currentSessionId
        }, timeout);

        if (result === undefined || result === null) {
            throw new Error("An unexpected error occurred: the runStep() function returned undefined.");
        }

        if (result.hasOwnProperty("error")) {
            throw new Error(result.error);
        }

        return result
    }


    /**
     * Navigate to a URL.
     * @param {string} url
     * @example await navigate("https://www.atagon.com")
     */
    async navigate(url) {
        await this._autoExpose(url)

        return this.runStep({
            type: "navigate",
            url: url
        })
    }

    async _autoExpose(url) {
        if (!this.isLocalRunner) {
            try {
                let urlResult = Helper.parseUrl(url);
                if (urlResult.success) {
                    let urlObject = urlResult.urlObject
                    let hostname = urlObject.hostname;
                    let portToExpose = urlObject?.port ?? "80"

                    const isLocal = hostname === 'localhost' ||
                        hostname === '0.0.0.0' ||
                        hostname.startsWith('127.') ||
                        hostname === '::1' ||
                        hostname === '[::1]' ||
                        hostname.endsWith('.localhost') ||
                        hostname.endsWith('.local') ||
                        hostname.endsWith('.lvh.me') ||
                        hostname === 'dev.erp.com';

                    if ((isLocal) && !this.exposedPorts.includes(portToExpose)) {
                        console.log(`As you are accessing a local web server from the cloud, the port ${portToExpose} is automatically exported via a tunnel. If you need to expose additional ports, use the exposePorts([1000,3000]) function before navigating.`)
                        this.exposedPorts.push(portToExpose)
                        await this.exposePorts(this.exposedPorts)
                    }
                }

            } catch (e) {
                console.log("Failed to automatically expose the local port to the cloud.", e)
            }
        }
    }

    /**
     * Exposes the specified ports form you local device to the cloud test runner
     * @param {(string|number)[]} [ports=[]]
     * @example await exposePorts([3000, 8080, 443]);
     */
    async exposePorts(ports = []) {
        if (!this.isLocalRunner) {
            this.exposedPorts = ports
            this.tunnelClient = await TunnelClient.start(this.accessToken, this.currentSessionId, ports, this.backendURL)
        }
    }

    /**
     * Click on a button or an element.
     * @param {string} label - lable to locate button
     * @param {{x: number, y: number}|Position} [position]
     * @param options
     * @example await click("Save", "left")
     */
    async click(label, position, options = {}) {
        return this.runStep({
            type: "click",
            label: label,
            position: position,
            repeat: options.repeat,
        })
    }

    /**
     * Sleep for X seconds.
     * @param {number} durationInS
     * @example await sleep(10)
     */
    async sleep(durationInS) {
        return this.runStep({
            type: "sleep",
            durationInS: durationInS,
        }, (durationInS * 1000) + 25000)
    }

    /**
     * Type text into the input box.
     * @param {string} label - Input box lable
     * @param {string} text - Text to type
     * @param {{x: number, y: number}|Position} [position]
     * @param options
     * @example await type("Name","Max McMan","topLeft")
     */
    async type(label, text, position, options = {}) {
        return this.runStep({
            type: "type",
            label: label,
            text: text,
            position: position,
            repeat: options.repeat,
        })
    }

    /**
     * Click on a fixed point on the page.
     * @tip Only use this if necessary; click() is preferred as it handles page layout changes more gracefully.
     * @param {{x: number, y: number}} clickPosition
     * @example await clickAtPosition({x:100 ,y:100})
     */
    async clickAtPosition(clickPosition) {
        return this.runStep({
            type: "clickAtPosition",
            clickPosition: clickPosition,
        })
    }

    /**
     * Select an option from a select input.
     * @param {string} label
     * @param {string} option
     * @param {{x: number, y: number}|Position} position
     * @example await select("Gender","female")
     */
    async select(label, option, position) {
        return this.runStep({
            type: "select",
            label: label,
            option: option,
            position: position,
        })
    }

    /**
     * Draws a path on a canvas using the provided array of coordinate points.
     *
     * @param {Array<{x: number, y: number}>} drawPath - An array of points to draw on the canvas. Must contain at least 2 points.
     * @example await drawOnCanvas([{x:100 ,y:100}, {x:200 ,y:200}])
     */
    async drawOnCanvas(drawPath) {
        return this.runStep({
            type: "drawOnCanvas",
            drawPath: drawPath,
        })
    }


    /**
     * This function triggers a shortcut.
     * @param {string} shortcut
     * @param {{repeat: number}} [repeat=1] - repeat multiple times
     * @example await pressKey("alt+space")
     */
    async pressKey(shortcut, repeat) {
        return this.runStep({
            type: "keypress",
            shortcut: shortcut,
            repeat: repeat,
        })
    }

    /**
     * Scrolls the page by the specified number of pixels.
     * @param {number} xAxis
     * @param {number} yAxis
     * @example await scroll(10, 400)
     */
    async scroll(xAxis, yAxis) {
        return this.runStep({
            type: "scroll",
            xAxis: xAxis,
            yAxis: yAxis,
        })
    }

    /**
     * Resize a element to a new position
     * @param {string} label
     * @param {{x: number, y: number}} targetPosition
     * @param {{x: number, y: number}|Position} [position]
     * @example await resize("column",{x:200,y:200})
     */
    async resize(label, targetPosition, position) {
        return this.runStep({
            type: "resize",
            label: label,
            targetPosition: targetPosition,
            position: position,
        })
    }

    /**
     * Trigger a hover at a specific position.
     * @param {{x: number, y: number}} hoverPosition
     * @example await hover({x:120,y:120})
     */
    async hover(hoverPosition) {
        return this.runStep({
            hoverPosition: hoverPosition,
        })
    }

    /**
     * Check whether the page contains the provided text.
     * @param {string} text
     * @param {number} minScore
     * @example await hasText("Max")
     */
    async hasText(text, minScore) {
        return this.runStep({
            type: "hasText",
            text: text,
            minScore: minScore
        })
    }

    /**
     * Check whether the page contains the provided input.
     * @param {string} text
     * @param {number} minScore
     * @param {{x: number, y: number}|Position} [position]
     * @example await hasInput("Username")
     */
    async hasInput(text, minScore, position) {
        return this.runStep({
            type: "hasInput",
            label: text,
            minScore: minScore,
            position: position
        })
    }

    /**
     * Check whether the page contains the provided button.
     * @param {string} label
     * @param {number} minScore
     * @param {{x: number, y: number}|Position} [position]
     * @example await hasButton("Close Page")
     */
    async hasButton(label, minScore, position) {
        return this.runStep({
            type: "hasButton",
            label: label,
            minScore: minScore,
            position: position
        })
    }

    /**
     * This clears the session and any browser data, such as cookies or local storage.
     * @returns {Promise<unknown>}
     * @example await clearSession()
     */
    async clearSession() {
        return this.runStep({
            type: "clearSession",
        })
    }

    /**
     * Returns the URL of the current page.
     * @returns {Promise<string>}
     * @example let currentURL = await url()
     */
    async url() {
        return this.runStep({
            type: "url",
        })
    }

    /**
     * Returns the Title of the current page.
     * @returns {Promise<string>}
     * @example let currentTitle = await getTitle()
     */
    async getTitle() {
        return this.runStep({
            type: "getTitle",
        })
    }

    /**
     * Returns a screenshot of the current page
     * @returns {Promise<{success: boolean, data: string}>}
     * @example let result = await screenshot()
     */
    async screenshot() {
        return this.runStep({
            type: "screenshot",
        })
    }

    /**
     * It automatically fills in and submits a login form.
     * @param {string} username
     * @param {string} password
     * @returns {Promise<unknown>}
     * @example await autoLogin("max@gmail.com","password123")
     *
     */
    async autoLogin(username, password) {
        return this.runStep({
            type: "autoLogin",
            username: username,
            password: password
        })
    }


    /**
     * Fuzz the page with random input for a given period of time
     * @warning Do not use this unless you are working in a non-production environment, as it can generate a lot of unnecessary records in your production database.
     * @param durationInS
     * @returns {Promise<*>}
     */
    async fuzzing(durationInS) {
        return this.runStep({
            type: "fuzzing",
            durationInS: durationInS,
        })
    }

    /**
     * Starts a Chrome performance trace. Use it to diagnose performance problems and first-load issues
     * such as first contentful paint (FCP) and largest contentful paint (LCP). Reload the page while
     * tracing to capture these metrics. Only works in Chrome and locally.
     * @returns {Promise<*>}
     * @example await browser.startTracing()
     */
    async startTracing() {
        return this.runStep({
            type: "startTracing",
        })
    }

    /**
     * Stops the performance trace and returns the trace JSON, ready to load in the Chrome DevTools Performance panel.
     * @returns {Promise<{success: boolean, trace: {traceEvents: Array}}>}
     * @example const {trace} = await browser.stopTracing()
     */
    async stopTracing() {
        return this.runStep({
            type: "stopTracing",
        })
    }


    /**
     * This saves the state of the page and checks whether it has changed.
     * @param {string} id
     * @example await checkStructure("loginPage")
     */
    async checkStructure(id) {
        return this.runStep({
            type: "checkStructure",
            id: id,
        })
    }

    /**
     * Select text in an input field.
     * @param {string} label
     * @param {string} text
     * @param {{x: number, y: number}|Position} [position]
     * @example await selectText("Username","max","topLeft")
     */
    async selectText(label, text, position) {
        return this.runStep({
            type: "selectText",
            label: label,
            text: text,
            position: position,
        })
    }


    /**
     * Upload a file using the file input.
     * @param {string} label
     * @param {string | Array<string>| Array<Buffer>}  files - It can be a URL, a local file path, a buffer or a file encoded in Base64 to upload a multiple file. Put it into an array.
     * @param {{x: number, y: number}|Position} [position]
     * @example uploadFile("Profile picture", "./myImage.jpg")
     * @example uploadFile("Company logos", ["https://example.com/logi.png","data:image/gif;base64,R0lGODlhAQABAAAAACw="])
     * @returns {Promise<unknown>}
     */
    async uploadFile(label, files, position) {
        let filesArray = Array.isArray(files) ? files : [files];
        let fileInput = await Promise.all(filesArray.map(async (item) => {
            return Helper.handelLocalFile(item)
        }))

        return this.runStep({
            type: "uploadFile",
            label: label,
            files: fileInput,
            position: position,
        })
    }


    /**
     * List all the files that have been downloaded during the current session, including their contents.
     * @returns {Promise<*>}
     */
    async listDownloads() {
        return this.runStep({
            type: "listDownloads",
        })
    }


    /**
     * Clear all the files that have been downloaded during this session.
     * @returns {Promise<*>}
     */
    async clearDownloads() {
        return this.runStep({
            type: "clearDownloads",
        })
    }

    /**
     * Start the drag of an element from a draggable element by its lable.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragStart("Task 1")
     */
    async dragStart(label, position) {
        return this.runStep({
            type: "dragstart",
            label: label,
            position: position,
        })
    }

    /**
     * It ends the drag action of an element when it is dropped in a droppable area by its label.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragEnd("State Done")
     */
    async dragEnd(label, position) {
        return this.runStep({
            type: "dragend",
            label: label,
            position: position,
        })
    }


    /**
     * Drag the currently selected element over another element by its label.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragHover("State Done")
     */
    async dragHover(label, position) {
        return this.runStep({
            type: "dragover",
            label: label,
            position: position,
        })
    }


    /**
     * This returns all the text on the current page.
     * @returns {Promise<unknown>}
     */
    async getPageText() {
        return this.runStep({
            type: "getPageText",
        })
    }

    /**
     * Drag an element by its label into an over element with the target's label.
     * @param {string} sourceLabel
     * @param {string} targetLabel
     * @param {any} [options]
     * @example await dragFromTo("Drag Me", "Drop Here")
     */
    async dragFromTo(sourceLabel, targetLabel, options) {
        return this.runStep({
            type: "dragFromTo",
            sourceLabel: sourceLabel,
            targetLabel: targetLabel,
            options: options,
        })
    }

    /**
     * Evaluates a js code in the browser context with the provided arguments.
     *
     * @param {Function} func
     * @param {...*} args
     * @returns {Promise<*>}.
     *
     * @example
     * await evaluate(() => document.title);
     */
    async evaluate(func, ...args) {
        let functionString = Helper.getFunctionAsString(func, ...args);
        return this.runStep({
            type: "evaluate",
            functionString: functionString,
        })
    }

    /**
     * @typedef {Object} EmailAddressResult
     * @property {boolean} success
     * @property {string} emailAddress
     * @property {string} inboxName
     */

    /**
     * It returns a new email address.
     * @param {any} [inboxName] - Specify the email address. If this field is left blank, a random address will be chosen.
     * @example await createEmailAddress("Max.huber")
     * @returns {Promise<EmailAddressResult>}
     */
    async createEmailAddress(inboxName) {
        return this.runStep({
            type: "createEmailAddress",
            inboxName: inboxName,
        })
    }

    /**
     * @typedef {Object} FetchedEmail
     * @property {string} id
     * @property {string} from
     * @property {string} to
     * @property {string} text
     * @property {string[]} verificationCodes
     */

    /**
     * @typedef {Object} FetchEmailsResult
     * @property {boolean} success
     * @property {FetchedEmail[]} emails
     * @property {string} emailAddress
     */

    /**
     * It returns all emails received by the specified inbox.
     * @param {any} inboxName
     * @example await fetchEmails("Max.huber")
     * @returns {Promise<FetchEmailsResult>}
     */
    async fetchEmails(inboxName) {
        return this.runStep({
            type: "fetchEmails",
            inboxName: inboxName,
        })
    }

    /**
     * Wait for a new email to arrive in the specified inbox.
     * @param {string} inboxName
     * @param {number} [timeoutInS]
     */
    async waitForEmail(inboxName, timeoutInS = 240) {
        const result = await Helper.waitFor(async () => {
                let result = await this.fetchEmails(inboxName)
                return (result.emails ?? []).length >= 1
            },
            true,
            null,
            timeoutInS,
            5
        );

        if (result === "error") {
            throw new Error(`Timeout waiting for emails in ${inboxName} (timeoutInS: ${timeoutInS}s)`);
        }


        return this.fetchEmails(inboxName);
    }


    /**
     * @typedef {Object} ClearEmailsResult
     * @property {boolean} success
     * @property {number} removedCount
     */

    /**
     * Deletes all emails in the specified inbox.
     * @param {any} inboxName
     * @example await fetchEmails("Max.huber")
     * @returns {Promise<ClearEmailsResult>}
     */
    async clearEmails(inboxName) {
        return this.runStep({
            type: "clearEmails",
            inboxName: inboxName,
        })
    }

    /**
     * Returns all text on the current page.
     * @example await textContent()
     * @returns {Promise<string>}
     */
    async textContent() {
        return this.runStep({
            type: "textContent",
        })
    }

    /**
     * Check that the current page is accessible.
     * @returns {Promise<*>}
     */
    async checkAccessibility() {
        return this.runStep({
            type: "checkAccessibility",
        })
    }

    /**
     * Displays confetti on the current page, just because we can!
     * @returns {Promise<*>}
     */
    async confetti() {
        return this.runStep({
            type: "confetti",
        })
    }

    /**
     * It returns a list of all input elements on the page, including a selector for each one.
     * @returns {Promise<*>}
     */
    async listPageInputs() {
        return this.runStep({
            type: "listPageInputs",
        })
    }

    /**
     * It returns a list of all clickable elements on the page, including a selector for each one.
     * @returns {Promise<*>}
     */
    async listClickable() {
        return this.runStep({
            type: "listClickable",
        })
    }


    /**
     * It returns current typed in value of a given input
     * @returns {Promise<*>}
     */
    async getInputValue(label, position) {
        return this.runStep({
            type: "getInputValue",
            label: label,
            position: position,
        })
    }

    /**
     * This clears the current input value of a given input.
     * @returns {Promise<*>}
     */
    async clearInputValue(label, position) {
        return this.runStep({
            type: "clearInputValue",
            label: label,
            position: position,
        })
    }

    /**
     * It gives back the last console logs of the current browser session.
     * @returns {Promise<*>}
     */
    async getConsoleLog() {
        return this.runStep({
            type: "getConsoleLog",
        })
    }


    /**
     * It shows the last network requests made by the browser during the current session.
     * @returns {Promise<*>}
     */
    async getNetworkHistory() {
        return this.runStep({
            type: "getNetworkHistory",
        })
    }

    /**
     * Open a PDF file in the current page.
     * @returns {Promise<*>}
     */
    async openPDF(fileKey) {
        let fileData = await Helper.handelLocalFile(fileKey)

        return this.runStep({
            type: "openPDF",
            fileKey: fileData
        })
    }

    /**
     * Overwrite the default remote session timeout with a custom value.
     * @returns {Promise<any>}
     * @param newTimeout {number} - in seconds
     */
    async setTimeout(newTimeout = 120) {
        let result = await this.socket.request("session.setTimeout", {
            newTimeout: newTimeout,
            sessionId: this.currentSessionId
        });

        if (result === undefined || result === null) {
            throw new Error("An unexpected error occurred: the setTimeout() function returned undefined.");
        }

        if (result.hasOwnProperty("error")) {
            throw new Error(result.error);
        }

        return result
    }


    /**
     * Close the browser session.
     * @returns {Promise<unknown>}
     */
    async close() {
        if (!Helper.isEmpty(this.currentSessionId)) {
            let result = await this.socket.request("session.close", {sessionId: this.currentSessionId});
            this.isClosed = true
            await this.socket.close()
            if (this.tunnelClient !== null) {
                await this.tunnelClient.close()
            }
            this._stopLocalApp()
            return result
        }

    }
}


export {Browser};
