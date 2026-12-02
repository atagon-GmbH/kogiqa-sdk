declare class ReconnectingWebSocket {
    url: any;
    debug: any;
    reconnectInterval: any;
    maxReconnectInterval: any;
    reconnectDecay: any;
    timeoutInterval: any;
    maxReconnectAttempts: any;
    binaryType: any;
    reconnectAttempts: number;
    readyState: any;
    protocol: any;
    _listeners: {
        open: any[];
        close: any[];
        message: any[];
        error: any[];
    };
    _ws: any;
    _forcedClose: boolean;
    _pingInterval: number;
    _connectTimeout: number;
    _closePromise: any;
    constructor(url: any, options?: {});
    open(reconnectAttempt?: boolean): Promise<void>;
    _startPing(): void;
    _stopPing(): void;
    on(event: any, handler: any): void;
    off(event: any, handler: any): void;
    send(data: any): any;
    close(code: number, reason: any): void;
    refresh(): void;
    _emit(event: any, data: any): void;
    _log(action: any, ...args: any[]): void;
}
export { ReconnectingWebSocket };
