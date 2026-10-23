import WebSocket from 'ws';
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
    readyState: 0 | 1 | 3;
    protocol: string;
    _listeners: {
        open: any[];
        close: any[];
        message: any[];
        error: any[];
    };
    _ws: WebSocket;
    _forcedClose: boolean;
    _pingInterval: NodeJS.Timeout;
    _connectTimeout: NodeJS.Timeout;
    _closePromise: any;
    constructor(url: any, options?: {});
    open(reconnectAttempt?: boolean): Promise<void>;
    _startPing(): void;
    _stopPing(): void;
    on(event: any, handler: any): void;
    off(event: any, handler: any): void;
    send(data: any): void;
    close(code: number, reason: any): void;
    refresh(): void;
    _emit(event: any, data: any): void;
    _log(action: any, ...args: any[]): void;
}
export { ReconnectingWebSocket };
