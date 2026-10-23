declare const Helper: {
    newId: (length?: number) => string;
    now: () => number;
    autoRetry: (callback: any, maxRetries?: number, delay?: number) => Promise<any>;
    isUndefined: (value: any) => boolean;
    isEmpty: (value: any) => boolean;
    waitFor: (checkFunction: () => any, targetState: any, onError: () => void, maxWaitTimeInSeconds?: number, turnTime?: number) => Promise<string>;
    waitForPort: (port: number, retries?: number, intervalInMs?: number) => Promise<void>;
    sleep: (ms: number) => Promise<any>;
    handelLocalFile: (item: any) => Promise<string>;
    timeout: <P, R>(promise: Promise<P>, timeoutDuration: number, fallback: R, callback?: (() => R | Promise<R>) | undefined) => Promise<P | R>;
    getFunctionAsString: (fn: any, ...args: any[]) => any;
    getRandomElement: (array: any) => any;
    openLiveWindow: (port?: number) => Promise<void>;
    getFirstFreePort: (port: any) => Promise<any>;
    getDownloadUrl: (url: any, version: any) => string;
    getAppBinPath: (extractedPath: any) => string;
    extractZip: (zipPath: any, extractedPath: any) => void;
    restoreOwnership: (targetPath: any) => void;
    checkAuth: (url?: string, accessToken?: string) => Promise<any>;
    parseUrl: (url: any) => {
        success: boolean;
        urlObject: URL;
        error?: undefined;
    } | {
        urlObject?: undefined;
        success: boolean;
        error: any;
    };
};
export default Helper;
