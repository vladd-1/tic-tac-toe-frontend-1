import { Client } from '@heroiclabs/nakama-js';
import WebSocket from 'ws';

// Polyfill WebSocket for Node.js environment
global.WebSocket = WebSocket as any;

async function main() {
    const client = new Client("defaultkey", "localhost", "7350", false);

    const email = `test-${Date.now()}@example.com`;
    const password = "password123";
    const username = `user-${Date.now()}`;

    console.log(`Attempting to register with email: ${email}`);

    try {
        const session = await client.authenticateEmail(email, password, true, username);
        console.log("Successfully authenticated!");
        console.log("User ID:", session.user_id);
        console.log("Username:", session.username);
    } catch (error) {
        console.error("Authentication failed:", error);
        process.exit(1);
    }
}

main();
