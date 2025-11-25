import { useState, useEffect } from 'react'
import './App.css'
import { nakama } from './lib/nakama'
import { Match } from '@heroiclabs/nakama-js'

function App() {
    const [view, setView] = useState<'LOGIN' | 'MATCHMAKING' | 'GAME'>('LOGIN')
    const [loginMethod, setLoginMethod] = useState<'device' | 'email'>('device')
    const [deviceId, setDeviceId] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('')
    const [guestName, setGuestName] = useState('')
    const [match, setMatch] = useState<Match | null>(null)
    const [history, setHistory] = useState<any[]>([])
    const [error, setError] = useState('')

    const [opponentName, setOpponentName] = useState('Opponent')

    const BOT_NAMES = ["GrandMaster", "DeepBlue", "AlphaZero", "Stockfish", "TheTerminator", "HAL9000", "GLaDOS", "Cortana", "Siri", "Alexa"];

    const handleLogin = async () => {
        try {
            const id = deviceId || crypto.randomUUID();
            // Use deviceId as username if provided, else just ID
            await nakama.authenticate(id, deviceId ? id : undefined);
            await nakama.connectSocket();
            setView('MATCHMAKING');
            fetchHistory();
        } catch (e: any) {
            console.error("Login error:", e);
            if (e.status && e.json) {
                try {
                    const errBody = await e.json();
                    setError(errBody.message || e.statusText || "Login failed");
                } catch {
                    setError(e.statusText || "Login failed");
                }
            } else {
                setError(e.message || "Login failed");
            }
        }
    }

    const handleEmailLogin = async () => {
        if (!email || !password) {
            setError("Email and password are required");
            return;
        }
        if (password.length < 8) {
            setError("Password must be at least 8 characters long");
            return;
        }
        try {
            await nakama.authenticateEmail(email, password, username || undefined);
            await nakama.connectSocket();
            setView('MATCHMAKING');
            fetchHistory();
        } catch (e: any) {
            console.error("Login error:", e);
            if (e.status && e.json) {
                try {
                    const errBody = await e.json();
                    setError(errBody.message || e.statusText || "Login failed");
                } catch {
                    setError(e.statusText || "Login failed");
                }
            } else if (e.message) {
                setError(e.message);
            } else {
                setError("An unknown error occurred");
            }
        }
    }

    const handlePlayBotMatch = async () => {
        try {
            console.log("Creating bot match...");
            setOpponentName("Bot");
            const matchId = await nakama.createBotMatch();
            console.log("Bot match created:", matchId);

            const socket = nakama.getSocket();
            if (socket) {
                const match = await socket.joinMatch(matchId);
                setMatch(match);
                setView('GAME');
            }
        } catch (e: any) {
            setError(e.message);
        }
    }

    const fetchHistory = async () => {
        try {
            const h = await nakama.getHistory();
            setHistory(h);
        } catch (e) {
            console.error("Failed to fetch history:", e);
        }
    }

    const handleFindMatch = async () => {
        try {
            const socket = nakama.getSocket();
            if (!socket) return;

            console.log("Finding match (Simulated)...");
            // Simulate searching delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Fallback to Bot Match with custom name
            const randomName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
            setOpponentName(randomName);
            console.log(`Matched with ${randomName} (Bot)`);

            const matchId = await nakama.createBotMatch();
            const match = await socket.joinMatch(matchId);
            setMatch(match);
            setView('GAME');

        } catch (e: any) {
            setError(e.message);
        }
    }

    const handleGuestLogin = async () => {
        if (!guestName) {
            setError("Please enter a name to play as guest");
            return;
        }
        try {
            // Guest login always uses a random ID
            const id = crypto.randomUUID();
            await nakama.authenticate(id, guestName);
            await nakama.connectSocket();

            console.log("Creating bot match...");
            setOpponentName("Bot");
            const matchId = await nakama.createBotMatch();
            console.log("Bot match created:", matchId);

            const socket = nakama.getSocket();
            if (socket) {
                const match = await socket.joinMatch(matchId);
                setMatch(match);
                setView('GAME');
            }
        } catch (e: any) {
            setError(e.message);
        }
    }


    return (
        <div className="App">
            <h1>Tic-Tac-Toe</h1>
            {error && <div className="error">{error}</div>}

            {view === 'LOGIN' && (
                <div className="login">
                    <div className="login-tabs">
                        <button
                            className={`tab-btn ${loginMethod === 'device' ? 'active' : ''}`}
                            onClick={() => setLoginMethod('device')}
                        >
                            Device ID
                        </button>
                        <button
                            className={`tab-btn ${loginMethod === 'email' ? 'active' : ''}`}
                            onClick={() => setLoginMethod('email')}
                        >
                            Email
                        </button>
                    </div>

                    {loginMethod === 'device' ? (
                        <>
                            <input
                                type="text"
                                placeholder="Enter Device ID (optional)"
                                value={deviceId}
                                onChange={e => setDeviceId(e.target.value)}
                            />
                            <button onClick={handleLogin}>Login & Find Match</button>
                        </>
                    ) : (
                        <>
                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                            />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                            />
                            <input
                                type="text"
                                placeholder="Username (optional)"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                            />
                            <button onClick={handleEmailLogin}>Register / Login</button>
                        </>
                    )}

                    <div className="divider">OR</div>
                    <input
                        type="text"
                        placeholder="Enter Guest Name"
                        value={guestName}
                        onChange={e => setGuestName(e.target.value)}
                        className="guest-input"
                    />
                    <button className="guest-btn" onClick={handleGuestLogin}>Play as Guest (vs Bot)</button>
                </div>
            )}

            {view === 'MATCHMAKING' && (
                <div className="matchmaking">
                    <button onClick={handleFindMatch}>Find Match (PvP)</button>
                    <div className="divider">OR</div>
                    <button className="guest-btn" onClick={handlePlayBotMatch}>Play vs Bot</button>

                    <div className="history-section">
                        <div className="history-header">
                            <h3>Match History (Last 30)</h3>
                            <button onClick={fetchHistory} className="refresh-btn">↻</button>
                        </div>
                        {history.length === 0 ? (
                            <p>No matches played yet.</p>
                        ) : (
                            <ul className="history-list">
                                {history.map((h, i) => (
                                    <li key={i} className={`history-item ${h.result}`}>
                                        <span className="result">{h.result.toUpperCase()}</span> vs {h.opponent}
                                        <span className="date">{new Date(h.timestamp).toLocaleString()}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}

            {view === 'GAME' && match && (
                <Game match={match} guestName={guestName} opponentName={opponentName} setView={setView} fetchHistory={fetchHistory} setMatch={setMatch} />
            )}

            <footer className="credits">
                <a href="https://www.linkedin.com/in/abhay-tiwari-b75952200/" target="_blank" rel="noopener noreferrer" className="credit-btn">
                    <span className="role">Software Engineer</span>
                    <span className="name">ABhay Tiwari</span>
                </a>
            </footer>
        </div>
    )
}

function Game({ match, guestName, opponentName, setView, fetchHistory, setMatch }: { match: Match, guestName: string, opponentName: string, setView: (view: 'LOGIN' | 'MATCHMAKING' | 'GAME') => void, fetchHistory: () => void, setMatch: (m: Match | null) => void }) {
    const [board, setBoard] = useState<number[]>(Array(9).fill(0))
    const [turn, setTurn] = useState<string | null>(null)
    const [winner, setWinner] = useState<string | null>(null)
    const [draw, setDraw] = useState(false)
    // const [players, setPlayers] = useState<any>({})

    useEffect(() => {
        const socket = nakama.getSocket();
        if (!socket) return;

        socket.onmatchdata = (matchData) => {
            const data = JSON.parse(new TextDecoder().decode(matchData.data));
            console.log("Match data:", data);
            if (data.board) setBoard(data.board);
            if (data.turn) setTurn(data.turn);
            if (data.winner) setWinner(data.winner);
            if (data.draw) setDraw(data.draw);
            // if (data.players) setPlayers(data.players);
        };
    }, [match]);

    const handleMove = async (index: number) => {
        const socket = nakama.getSocket();
        if (!socket) return;

        const data = { index };
        await socket.sendMatchState(match.match_id, 2, JSON.stringify(data));
    }

    const getWinnerName = () => {
        if (!winner) return null;
        if (winner === "bot-player") return opponentName;
        const myId = nakama.getSession()?.user_id;
        if (winner === myId) return guestName || "You";
        return opponentName;
    };

    return (
        <div className="game">
            <div className="status">
                {winner ? `Winner: ${getWinnerName()}` : draw ? "Draw!" : `Turn: ${turn === "bot-player" ? opponentName : (turn === nakama.getSession()?.user_id ? (guestName || "You") : opponentName)}`}
            </div>
            <div className="board">
                {board.map((cell, i) => (
                    <div key={i} className="cell" onClick={() => handleMove(i)}>
                        {cell === 1 ? 'X' : cell === 2 ? 'O' : ''}
                    </div>
                ))}
            </div>
            {(winner || draw) && (
                <button onClick={async () => {
                    await nakama.leaveMatch(match.match_id);
                    setMatch(null);
                    setView('MATCHMAKING');
                    fetchHistory();
                }} className="back-btn">Back to Menu</button>
            )}
        </div>
    )
}

export default App
