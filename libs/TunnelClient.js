/*
 * Copyright (c) 2025.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */
import http from "http";
import {ReconnectingWebSocket} from "./ReconnectingWebSocket.js";

class TunnelClient {
    constructor(accessToken, sessionId, localPorts = [], serverUrl) {
        this.accessToken = accessToken;
        this.serverUrl = serverUrl;
        this.localPorts = localPorts;
        this.sessionId = sessionId;
        this.ws = null;
        this.connected = false;
    }

    static async start(accessToken, sessionId, localPorts, serverUrl) {
        const client = new TunnelClient(accessToken, sessionId, localPorts, serverUrl);
        await client.connect();
        return client;
    }

    async connect() {
        return new Promise((resolve, reject) => {
            let url = `${this.serverUrl}/tunnel?authToken=${this.accessToken}&sessionId=${this.sessionId}&exposedPorts=${this.localPorts.join(',')}`
            this.ws = new ReconnectingWebSocket(url);

            this.ws.on('open', () => {
                this.connected = true;
                resolve({success: true})
            });

            this.ws.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    switch (message.type) {
                        case 'connected':
                            console.log(`[Client] Connected`);
                            break;
                        case 'http_request':
                            this.handleHttpRequest(message);
                            break;
                    }
                } catch (err) {
                    console.log('[TunnelClient] Error parsing server message:', err.message);
                }
            });

            this.ws.on('close', () => {
                console.log('[TunnelClient] Disconnected from server');
                this.connected = false;
            });

            this.ws.on('error', (err) => {
                console.log(`[TunnelClient] Connection error (url: ${url})`, err);
                this.connected = false;
            });
        })
    }

    sendMessage(message) {
        if (this.connected && this.ws) {
            this.ws.send(JSON.stringify(message));
        }
    }

    handleHttpRequest(request) {
        console.log(`[TunnelClient] Forwarding request to ${request.hostname}:${request.port}${request.url}`);

        const localReq = http.request({
            hostname: request.hostname,
            port: request.port,
            path: request.url,
            method: request.method,
            headers: request.headers
        }, (localRes) => {
            let body = [];

            localRes.on('data', chunk => {
                body.push(chunk);
            });
            localRes.on('end', () => {

                let contentType = localRes.headers?.['content-type'] ?? 'application/octet-stream'
                const bodyBuffer = Buffer.concat(body);
                const base64Body = bodyBuffer.toString('base64');

                this.sendMessage({
                    type: 'http_response',
                    requestId: request.requestId,
                    statusCode: localRes.statusCode,
                    headers: localRes.headers,
                    contentType: contentType,
                    body: base64Body
                });

            });
        });

        localReq.on('error', (err) => {
            console.log(`[Client] Local request error for port ${request.port}:`, err.message);


            this.sendMessage({
                type: 'http_response',
                requestId: request.requestId,
                statusCode: 500,
                body: Buffer.from(`The local tunnel client failed to request the data. ${err.message}`).toString('base64')
            });
        });

        if (request.body) {
            localReq.write(request.body);
        }
        localReq.end();
    }


    close() {
        if (this.ws && this.connected) {
            this.ws.close();
        }
        console.log('[TunnelClient] Tunnel connection closed.');
    }
}

export {TunnelClient};
