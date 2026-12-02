import { SocketManager } from "./libs/Socket.js";
import { TunnelClient } from "./libs/TunnelClient.js";
export type EmailAddressResult = {
    success: boolean;
    emailAddress: string;
    inboxName: string;
};
export type FetchedEmail = {
    id: string;
    from: string;
    to: string;
    text: string;
    verificationCodes: string[];
};
export type FetchEmailsResult = {
    success: boolean;
    emails: FetchedEmail[];
    emailAddress: string;
};
export type ClearEmailsResult = {
    success: boolean;
    removedCount: number;
};
export type Position = (*   "topleft" | "top-left" | "top left" | "topcenter" | "top" | "top center" | "topright" | *   "top-right" | "top right" | "right-top" | "rightTop" | *   "centerleft" | "left" | "center left" | "center" | "centerright" | "center right" | "right" | *   "bottomleft" | "bottom-left" | "bottom left" | "bottomcenter" | "bottom center" | "bottom" | *   "bottomright" | "bottom-right" | "bottom right" | *   "oben links" | "links oben" | "oben mitte" | "oben rechts" | "rechts oben" | *   "mitte links" | "mittig links" | "mitte" | "mittig" | "in der mitte" | "mitte rechts" | "mittig rechts" | *   "unten links" | "links unten" | "unten mitte" | "unten rechts" | "rechts unten" | *   "arriba izquierda" | "arriba centro" | "arriba derecha" | *   "centro izquierda" | "centro" | "centro derecha" | *   "abajo izquierda" | "abajo centro" | "abajo derecha" | *   "haut gauche" | "haut centre" | "haut droite" | *   "centre gauche" | "centre" | "centre droite" | *   "bas gauche" | "bas centre" | "bas droite");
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
declare class Browser {
    socket: SocketManager;
    accessToken: any;
    tunnelClient: TunnelClient;
    isClosed: boolean;
    exposedPorts: any[];
    isLocalRunner: boolean;
    browserType: string;
    localAppProcess: any;
    backendURL: string;
    currentSessionId: string;
    sessionName: string;
    /**
     * @param {any} accessToken
     * @param {string} browserType
     * @param {string} sessionId
     * @param {string} sessionName
     * @param {string} [backendURL]
     */
    constructor(accessToken: any, browserType: string, sessionId: string, sessionName: string, backendURL?: string);
    /**
     *  Start a new remote browser session in the cloud.
     * @param {any} accessToken - Your api token of your account
     * @param {'chrome'|'edge'|'firefox'|'safari'|'local'} [browserType="chrome"] - The name of the browser to test against
     * @param {string?} [sessionName] - This is the name that appears in the recordings view describing this session.
     * @param {string?} [sessionId]
     * @param {string?} [backendURL]
     * @returns {Promise<Browser>}
     */
    static start(accessToken: any, browserType?: 'chrome' | 'edge' | 'firefox' | 'safari' | 'local', sessionName?: string | null, sessionId?: string | null, backendURL?: string | null): Promise<Browser>;
    _stopLocalApp(): void;
    _checkAPIKey(accessToken: any): Promise<void>;
    /**
     * This runs a step that you probably don't need, but you can use it if you know what you're doing.
     * @param step
     * @param {number} [timeout]
     * @returns {Promise<any>}
     */
    runStep(step?: {}, timeout?: number): Promise<any>;
    /**
     * Navigate to a URL.
     * @param {string} url
     * @example await navigate("https://www.atagon.com")
     */
    navigate(url: string): Promise<any>;
    _autoExpose(url: any): Promise<void>;
    /**
     * Exposes the specified ports form you local device to the cloud test runner
     * @param {(string|number)[]} [ports=[]]
     * @example await exposePorts([3000, 8080, 443]);
     */
    exposePorts(ports?: (string | number)[]): Promise<void>;
    /**
     * Click on a button or an element.
     * @param {string} label - lable to locate button
     * @param {{x: number, y: number}|Position} [position]
     * @param options
     * @example await click("Save", "left")
     */
    click(label: string, position?: {
        x: number;
        y: number;
    } | Position, options?: {}): Promise<any>;
    /**
     * Sleep for X seconds.
     * @param {number} durationInS
     * @example await sleep(10)
     */
    sleep(durationInS: number): Promise<any>;
    /**
     * Type text into the input box.
     * @param {string} label - Input box lable
     * @param {string} text - Text to type
     * @param {{x: number, y: number}|Position} [position]
     * @param options
     * @example await type("Name","Max McMan","topLeft")
     */
    type(label: string, text: string, position?: {
        x: number;
        y: number;
    } | Position, options?: {}): Promise<any>;
    /**
     * Click on a fixed point on the page.
     * @tip Only use this if necessary; click() is preferred as it handles page layout changes more gracefully.
     * @param {{x: number, y: number}} clickPosition
     * @example await clickAtPosition({x:100 ,y:100})
     */
    clickAtPosition(clickPosition: {
        x: number;
        y: number;
    }): Promise<any>;
    /**
     * Select an option from a select input.
     * @param {string} label
     * @param {string} option
     * @param {{x: number, y: number}|Position} position
     * @example await select("Gender","female")
     */
    select(label: string, option: string, position: {
        x: number;
        y: number;
    } | Position): Promise<any>;
    /**
     * Draws a path on a canvas using the provided array of coordinate points.
     *
     * @param {Array<{x: number, y: number}>} drawPath - An array of points to draw on the canvas. Must contain at least 2 points.
     * @example await drawOnCanvas([{x:100 ,y:100}, {x:200 ,y:200}])
     */
    drawOnCanvas(drawPath: Array<{
        x: number;
        y: number;
    }>): Promise<any>;
    /**
     * This function triggers a shortcut.
     * @param {string} shortcut
     * @param {{repeat: number}} [repeat=1] - repeat multiple times
     * @example await pressKey("alt+space")
     */
    pressKey(shortcut: string, repeat?: {
        repeat: number;
    }): Promise<any>;
    /**
     * Scrolls the page by the specified number of pixels.
     * @param {number} xAxis
     * @param {number} yAxis
     * @example await scroll(10, 400)
     */
    scroll(xAxis: number, yAxis: number): Promise<any>;
    /**
     * Resize a element to a new position
     * @param {string} label
     * @param {{x: number, y: number}} targetPosition
     * @param {{x: number, y: number}|Position} [position]
     * @example await resize("column",{x:200,y:200})
     */
    resize(label: string, targetPosition: {
        x: number;
        y: number;
    }, position?: {
        x: number;
        y: number;
    } | Position): Promise<any>;
    /**
     * Trigger a hover at a specific position.
     * @param {{x: number, y: number}} hoverPosition
     * @example await hover({x:120,y:120})
     */
    hover(hoverPosition: {
        x: number;
        y: number;
    }): Promise<any>;
    /**
     * Check whether the page contains the provided text.
     * @param {string} text
     * @param {number} minScore
     * @example await hasText("Max")
     */
    hasText(text: string, minScore: number): Promise<any>;
    /**
     * Check whether the page contains the provided input.
     * @param {string} text
     * @param {number} minScore
     * @param {{x: number, y: number}|Position} [position]
     * @example await hasInput("Username")
     */
    hasInput(text: string, minScore: number, position?: {
        x: number;
        y: number;
    } | Position): Promise<any>;
    /**
     * Check whether the page contains the provided button.
     * @param {string} label
     * @param {number} minScore
     * @param {{x: number, y: number}|Position} [position]
     * @example await hasButton("Close Page")
     */
    hasButton(label: string, minScore: number, position?: {
        x: number;
        y: number;
    } | Position): Promise<any>;
    /**
     * This clears the session and any browser data, such as cookies or local storage.
     * @returns {Promise<unknown>}
     * @example await clearSession()
     */
    clearSession(): Promise<unknown>;
    /**
     * Returns the URL of the current page.
     * @returns {Promise<string>}
     * @example let currentURL = await url()
     */
    url(): Promise<string>;
    /**
     * Returns the Title of the current page.
     * @returns {Promise<string>}
     * @example let currentTitle = await getTitle()
     */
    getTitle(): Promise<string>;
    /**
     * Returns a screenshot of the current page
     * @returns {Promise<{success: boolean, data: string}>}
     * @example let result = await screenshot()
     */
    screenshot(): Promise<{
        success: boolean;
        data: string;
    }>;
    /**
     * It automatically fills in and submits a login form.
     * @param {string} username
     * @param {string} password
     * @returns {Promise<unknown>}
     * @example await autoLogin("max@gmail.com","password123")
     *
     */
    autoLogin(username: string, password: string): Promise<unknown>;
    /**
     * Fuzz the page with random input for a given period of time
     * @warning Do not use this unless you are working in a non-production environment, as it can generate a lot of unnecessary records in your production database.
     * @param durationInS
     * @returns {Promise<*>}
     */
    fuzzing(durationInS: any): Promise<any>;
    /**
     * Starts a Chrome performance trace. Use it to diagnose performance problems and first-load issues
     * such as first contentful paint (FCP) and largest contentful paint (LCP). Reload the page while
     * tracing to capture these metrics. Only works in Chrome and locally.
     * @returns {Promise<*>}
     * @example await browser.startTracing()
     */
    startTracing(): Promise<any>;
    /**
     * Stops the performance trace and returns the trace JSON, ready to load in the Chrome DevTools Performance panel.
     * @returns {Promise<{success: boolean, trace: {traceEvents: Array}}>}
     * @example const {trace} = await browser.stopTracing()
     */
    stopTracing(): Promise<{
        success: boolean;
        trace: {
            traceEvents: any[];
        };
    }>;
    /**
     * This saves the state of the page and checks whether it has changed.
     * @param {string} id
     * @example await checkStructure("loginPage")
     */
    checkStructure(id: string): Promise<any>;
    /**
     * Select text in an input field.
     * @param {string} label
     * @param {string} text
     * @param {{x: number, y: number}|Position} [position]
     * @example await selectText("Username","max","topLeft")
     */
    selectText(label: string, text: string, position?: {
        x: number;
        y: number;
    } | Position): Promise<any>;
    /**
     * Upload a file using the file input.
     * @param {string} label
     * @param {string | Array<string>| Array<Buffer>}  files - It can be a URL, a local file path, a buffer or a file encoded in Base64 to upload a multiple file. Put it into an array.
     * @param {{x: number, y: number}|Position} [position]
     * @example uploadFile("Profile picture", "./myImage.jpg")
     * @example uploadFile("Company logos", ["https://example.com/logi.png","data:image/gif;base64,R0lGODlhAQABAAAAACw="])
     * @returns {Promise<unknown>}
     */
    uploadFile(label: string, files: string | Array<string> | Array<Buffer>, position?: {
        x: number;
        y: number;
    } | Position): Promise<unknown>;
    /**
     * List all the files that have been downloaded during the current session, including their contents.
     * @returns {Promise<*>}
     */
    listDownloads(): Promise<any>;
    /**
     * Clear all the files that have been downloaded during this session.
     * @returns {Promise<*>}
     */
    clearDownloads(): Promise<any>;
    /**
     * Start the drag of an element from a draggable element by its lable.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragStart("Task 1")
     */
    dragStart(label: any, position?: {
        x: number;
        y: number;
    } | Position): Promise<unknown>;
    /**
     * It ends the drag action of an element when it is dropped in a droppable area by its label.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragEnd("State Done")
     */
    dragEnd(label: any, position?: {
        x: number;
        y: number;
    } | Position): Promise<unknown>;
    /**
     * Drag the currently selected element over another element by its label.
     * @param label
     * @param {{x: number, y: number}|Position} [position]
     * @returns {Promise<unknown>}
     * @example await dragHover("State Done")
     */
    dragHover(label: any, position?: {
        x: number;
        y: number;
    } | Position): Promise<unknown>;
    /**
     * This returns all the text on the current page.
     * @returns {Promise<unknown>}
     */
    getPageText(): Promise<unknown>;
    /**
     * Drag an element by its label into an over element with the target's label.
     * @param {string} sourceLabel
     * @param {string} targetLabel
     * @param {any} [options]
     * @example await dragFromTo("Drag Me", "Drop Here")
     */
    dragFromTo(sourceLabel: string, targetLabel: string, options?: any): Promise<any>;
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
    evaluate(func: Function, ...args: any[]): Promise<any>;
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
    createEmailAddress(inboxName?: any): Promise<EmailAddressResult>;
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
    fetchEmails(inboxName: any): Promise<FetchEmailsResult>;
    /**
     * Wait for a new email to arrive in the specified inbox.
     * @param {string} inboxName
     * @param {number} [timeoutInS]
     */
    waitForEmail(inboxName: string, timeoutInS?: number): Promise<FetchEmailsResult>;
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
    clearEmails(inboxName: any): Promise<ClearEmailsResult>;
    /**
     * Returns all text on the current page.
     * @example await textContent()
     * @returns {Promise<string>}
     */
    textContent(): Promise<string>;
    /**
     * Check that the current page is accessible.
     * @returns {Promise<*>}
     */
    checkAccessibility(): Promise<any>;
    /**
     * Displays confetti on the current page, just because we can!
     * @returns {Promise<*>}
     */
    confetti(): Promise<any>;
    /**
     * It returns a list of all input elements on the page, including a selector for each one.
     * @returns {Promise<*>}
     */
    listPageInputs(): Promise<any>;
    /**
     * It returns a list of all clickable elements on the page, including a selector for each one.
     * @returns {Promise<*>}
     */
    listClickable(): Promise<any>;
    /**
     * It returns current typed in value of a given input
     * @returns {Promise<*>}
     */
    getInputValue(label: any, position: any): Promise<any>;
    /**
     * This clears the current input value of a given input.
     * @returns {Promise<*>}
     */
    clearInputValue(label: any, position: any): Promise<any>;
    /**
     * It gives back the last console logs of the current browser session.
     * @returns {Promise<*>}
     */
    getConsoleLog(): Promise<any>;
    /**
     * It shows the last network requests made by the browser during the current session.
     * @returns {Promise<*>}
     */
    getNetworkHistory(): Promise<any>;
    /**
     * Open a PDF file in the current page.
     * @returns {Promise<*>}
     */
    openPDF(fileKey: any): Promise<any>;
    /**
     * Overwrite the default remote session timeout with a custom value.
     * @returns {Promise<any>}
     * @param newTimeout {number} - in seconds
     */
    setTimeout(newTimeout?: number): Promise<any>;
    /**
     * Close the browser session.
     * @returns {Promise<unknown>}
     */
    close(): Promise<unknown>;
}
export { Browser };
