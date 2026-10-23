import { ReconnectingWebSocket } from "./ReconnectingWebSocket.js";
declare class SocketManager {
    connection: any;
    socket: ReconnectingWebSocket;
    isConnected: boolean;
    currentSubscription: any[];
    currentCallbacks: {};
    constructor();
    connect(url: any): Promise<any>;
    emit(eventName: any, value: any): void;
    userBus(value: any, isReconnect?: boolean): Promise<void>;
    subscribeToUserBus(callback: any): Promise<any>;
    subscribe(eventName: any, callback: any): any;
    subscribeOnce(eventName: any, callback: any): void;
    request(type: any, parameter: any, timeout?: number): Promise<any>;
    close(): Promise<void>;
    refresh(): Promise<void>;
}
export { SocketManager };
