/*
 * Copyright (c) 2022-2025.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 */
import {ReconnectingWebSocket} from "./ReconnectingWebSocket.js";
import Helper from "../Helper.js";

class SocketManager {
    constructor() {
        this.connection = null;
        this.socket = null;
        this.isConnected = false;
        this.currentSubscription = [];
        this.currentCallbacks = {};


    }

    connect(url) {
        return new Promise((resolve) => {


            // Create a WebSocket connection
            this.socket = new ReconnectingWebSocket(url);

            // On connection opened
            this.socket.on('open', () => {
                resolve({success: true})
                this.isConnected = true;

                this.currentSubscription.forEach(subscription => {
                    this.userBus(subscription, true);
                });

            });

            this.socket.on('error', (err) => {
                console.error(`The socket connection has encountered an error (url: ${url})`, err);
            });

            this.socket.on('message', (message) => {
                const [topic, payload] = JSON.parse(message);
                const dif3 = Helper.now() - (payload?.time ?? 0);
                // console.log(`Socket Delay: ${dif3}ms`);

                Object.values(this.currentCallbacks).forEach(element => {
                    element.callback(topic, payload);
                });
            });
        })
    }

    emit(eventName, value) {
        if (this.socket) {
            this.socket.send(JSON.stringify([eventName, value]));
        } else {
            setTimeout(() => {
                this.emit(eventName, value);
            }, 50);
        }
    }

    async userBus(value, isReconnect = false) {
        if (this.socket !== null) {
            this.emit("user", value);
        } else {
            setTimeout(() => {
                this.userBus(value, isReconnect);
            }, 50);
        }
    }

    async subscribeToUserBus(callback) {
        return this.subscribe("user", callback);
    }

    async subscribe(eventName, callback) {
        if (this.socket !== null) {
            const subId = Helper.newId();
            this.currentCallbacks[subId] = {
                callback: async (topic, message) => {
                    if (eventName === topic) {
                        callback(message);
                    }
                }
            };

            return {
                subId: subId,
                cancel: async () => {
                    delete this.currentCallbacks[subId];
                }
            };
        } else {
            await Helper.sleep(50);
            return this.subscribe(eventName, callback);
        }
    }

    subscribeOnce(eventName, callback) {
        if (this.socket !== null) {
            const subId = Helper.newId();

            this.currentCallbacks[subId] = {
                callback: async (topic, message) => {
                    if (!Object.keys(this.currentCallbacks).includes(subId)) {
                        console.error("The callback does not longer exist but it was fired again");
                        return;
                    }

                    if (eventName === topic) {
                        await callback(message);
                        delete this.currentCallbacks[subId];
                    }
                }
            };
        } else {
            setTimeout(() => {
                this.subscribeOnce(eventName, callback);
            }, 50);
        }
    }

    async request(type, parameter, timeout = 120000) {
        const connectionState = await Helper.waitFor(
            () => this.isConnected ? "connected" : "disconnected",
            "connected",
            null,
            4,
            0.2
        );

        if (connectionState !== "connected") {
            return {
                success: false,
                error: "Could not connect to the socket. Please check that the app is running."
            };
        }

        const requestId = Helper.newId(8);

        this.emit(requestId, {
            requestId: requestId,
            type: type,
            body: parameter
        });

        return new Promise((resolve) => {
            const timeoutRef = setTimeout(() => {
                resolve({
                    success: false,
                    error: `The ${requestId} request did not receive a response in ${timeout}ms.`
                });
            }, timeout);

            this.subscribeOnce(requestId, (data) => {
                if (data.type === type && data.requestId === requestId) {
                    resolve(data.data);
                    clearTimeout(timeoutRef);
                }
            });
        });
    }

    async close() {
        return this.socket.close();
    }

    async refresh() {
        return this.socket.refresh();
    }
}


export {
    SocketManager
};



