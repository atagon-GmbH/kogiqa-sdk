import { ReconnectingWebSocket } from "./ReconnectingWebSocket.js";
declare class TunnelClient {
    accessToken: any;
    serverUrl: any;
    localPorts: any[];
    sessionId: any;
    ws: ReconnectingWebSocket;
    connected: boolean;
    constructor(accessToken: any, sessionId: any, localPorts: any[], serverUrl: any);
    static start(accessToken: any, sessionId: any, localPorts: any, serverUrl: any): Promise<TunnelClient>;
    connect(): Promise<any>;
    sendMessage(message: any): void;
    handleHttpRequest(request: any): void;
    close(): void;
}
export { TunnelClient };
