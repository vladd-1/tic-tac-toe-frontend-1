
import { Client } from '@heroiclabs/nakama-js';
import WebSocket from 'ws';

Object.assign(global, { WebSocket });

async function main() {
    const client = new Client("defaultkey", "localhost", "7350");
    client.useSSL = false;

    const deviceId = "script-tester-" + Date.now();
    const session = await client.authenticateDevice(deviceId, true, "user-" + Date.now());
    console.log("Authenticated:", session.user_id);

    const socket = client.createSocket(false, false);
    await socket.connect(session, true);
    console.log("Socket connected");

    // Create Bot Match
    const rpcRes = await client.rpc(session, "create_bot_match", {});
    const matchId = rpcRes.payload.match_id;
    console.log("Created match:", matchId);

    // Join Match
    const match = await socket.joinMatch(matchId);
    console.log("Joined match");

    // Listen for match data
    socket.onmatchdata = (matchData) => {
        const data = JSON.parse(new TextDecoder().decode(matchData.data));
        console.log("Received match data. Turn:", data.turn, "Winner:", data.winner);

        if (data.winner || data.draw) {
            console.log("Game ended. Winner:", data.winner, "Draw:", data.draw);
            // Leave match
            socket.leaveMatch(matchId).then(async () => {
                console.log("Left match");
                // Wait for history to save
                await new Promise(r => setTimeout(r, 2000));
                await checkHistory(client, session);
                process.exit(0);
            });
        } else if (data.turn === session.user_id) {
            // My turn, make a move
            const board = data.board;
            const emptyIndices = board.map((c, i) => c === 0 ? i : -1).filter(i => i !== -1);
            if (emptyIndices.length > 0) {
                const moveIndex = emptyIndices[0]; // Pick first empty
                console.log("Making move at", moveIndex);
                socket.sendMatchState(matchId, 2, JSON.stringify({ index: moveIndex }));
            }
        }
    };

    // Make first move if it's my turn
    // We need to wait for initial state or just try sending
    // But better to wait for match join to return state?
    // socket.joinMatch returns the match object, but not the state.
    // However, the server broadcasts state on join.
    // So onmatchdata should trigger.

    // But wait, matchJoin in backend broadcasts state.
    // So we should receive it.


    // Keep alive
    setTimeout(() => {
        console.log("Timeout reached");
        process.exit(1);
    }, 15000);
}

async function checkHistory(client, session) {
    console.log("Checking history for user:", session.user_id);
    try {
        const objects = await client.readStorageObjects(session, {
            object_ids: [{
                collection: "user_stats",
                key: "history",
                user_id: session.user_id
            }]
        });

        console.log("Read objects result:", JSON.stringify(objects, null, 2));

        if (objects.objects.length > 0) {
            console.log("History found:", JSON.stringify(objects.objects[0].value, null, 2));
        } else {
            console.log("No history found.");
        }
    } catch (e) {
        console.error("Error reading history:", e);
    }
}

main().catch(console.error);
