import { Client } from "@heroiclabs/nakama-js";
import WebSocket from 'ws';

// Polyfill WebSocket for Node.js environment
Object.assign(global, { WebSocket });

async function main() {
    const client = new Client("defaultkey", "localhost", "7350", false);
    const session = await client.authenticateDevice("bot-player");
    const socket = client.createSocket(false, false);
    await socket.connect(session, true);
    console.log("Bot connected");

    socket.onmatchdata = (matchState) => {
        const data = JSON.parse(new TextDecoder().decode(matchState.data));
        console.log("Bot received match data:", data);

        if (data.turn === session.user_id && !data.winner && !data.draw) {
            // Bot's turn
            // Find empty cell
            const board = data.board;
            const emptyIndices = board.map((v: number, i: number) => v === 0 ? i : -1).filter((i: number) => i !== -1);

            if (emptyIndices.length > 0) {
                const move = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
                console.log(`Bot moving to ${move}`);
                socket.sendMatchState(matchState.match_id, 2, JSON.stringify({ index: move }));
            }
        }
    };

    console.log("Bot joining matchmaker...");
    const matchmakerTicket = await socket.addMatchmaker("*", 2, 2);
    console.log("Bot waiting for match...");

    socket.onmatchmakermatched = async (matched) => {
        console.log("Bot matched!", matched);
        const match = await socket.joinMatch(matched.match_id || matched.token);
        console.log("Bot joined match:", match.match_id);
    };
}

main().catch(console.error);
