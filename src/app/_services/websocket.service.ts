import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { WEBSOCKET_URL } from './hvnhconst';

export interface WebSocketPayload {
    action: string;
    id?: number;
    resType?: number;
    status?: string;
    message?: string;
    lockedBy?: string;
}

@Injectable({
    providedIn: 'root'
})
export class WebSocketService {
    private socket: WebSocket | undefined;
    private messageSubject: Subject<WebSocketPayload> = new Subject<WebSocketPayload>();
    public messages$: Observable<WebSocketPayload> = this.messageSubject.asObservable();

    constructor() { }

    public connect(): void {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            console.log('WebSocket already connected');
            return;
        }

        this.socket = new WebSocket(WEBSOCKET_URL);

        this.socket.onopen = (event) => {
            console.log('WebSocket Connected');
            this.processQueue();
        };

        this.socket.onmessage = (event) => {
            try {
                const payload = JSON.parse(event.data);
                this.messageSubject.next(payload);
            } catch (e) {
                console.error('Error parsing WebSocket message', event.data);
            }
        };

        this.socket.onclose = (event) => {
            console.log('WebSocket Disconnected', event);
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket Error', error);
        };
    }

    private messageQueue: string[] = [];

    public sendMessage(payload: WebSocketPayload): void {
        const msg = JSON.stringify(payload);
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(msg);
        } else {
            console.log('WS not ready, queuing message', payload);
            this.messageQueue.push(msg);
        }
    }

    private processQueue(): void {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            while (this.messageQueue.length > 0) {
                const msg = this.messageQueue.shift();
                if (msg) this.socket.send(msg);
            }
        }
    }

    public disconnect(): void {
        if (this.socket) {
            this.socket.close();
            this.socket = undefined;
        }
    }
}
