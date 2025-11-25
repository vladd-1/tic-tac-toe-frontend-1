import { Client, Session, Socket } from '@heroiclabs/nakama-js';

class NakamaService {
    private client: Client;
    private session: Session | null = null;
    private socket: Socket | null = null;

    constructor() {
        const host = import.meta.env.VITE_NAKAMA_HOST || "localhost";
        const port = import.meta.env.VITE_NAKAMA_PORT || "7350";
        const useSSL = import.meta.env.VITE_NAKAMA_USE_SSL === "true";
        const key = import.meta.env.VITE_NAKAMA_KEY || "defaultkey";

        this.client = new Client(key, host, port, useSSL);
    }

    async authenticate(deviceId: string, username?: string): Promise<Session> {
        this.session = await this.client.authenticateDevice(deviceId, true, username);
        return this.session;
    }

    async authenticateEmail(email: string, password: string, username?: string): Promise<Session> {
        this.session = await this.client.authenticateEmail(email, password, true, username);
        return this.session;
    }

    async connectSocket(): Promise<Socket> {
        if (!this.session) {
            throw new Error("Not authenticated");
        }
        const trace = false;
        this.socket = this.client.createSocket(this.client.useSSL, trace);
        await this.socket.connect(this.session, true);
        return this.socket;
    }

    async findMatch(): Promise<string> {
        if (!this.socket) throw new Error("Socket not connected");
        const matchmakerTicket = await this.socket.addMatchmaker("*", 2, 2);
        return matchmakerTicket.ticket;
    }

    async createBotMatch(): Promise<string> {
        if (!this.client || !this.session) throw new Error("Not authenticated");
        const response = await this.client.rpc(this.session, "create_bot_match", {});
        const payload = response.payload;
        if (!payload) throw new Error("No payload returned from RPC");

        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
        return data.match_id;
    }

    async getHistory(): Promise<any[]> {
        if (!this.client || !this.session) return [];
        console.log("Fetching history for user:", this.session.user_id);
        const objects = await this.client.readStorageObjects(this.session, {
            object_ids: [{
                collection: "user_stats",
                key: "history",
                user_id: this.session.user_id
            }]
        });
        console.log("History objects:", objects);
        if (objects.objects.length === 0) return [];
        const value = objects.objects[0].value as any;
        return value.matches || [];
    }

    async leaveMatch(matchId: string): Promise<void> {
        if (!this.client || !this.session || !this.socket) return;
        await this.socket.leaveMatch(matchId);
    }

    getSocket(): Socket | null {
        return this.socket;
    }

    getSession(): Session | null {
        return this.session;
    }
}

export const nakama = new NakamaService();
