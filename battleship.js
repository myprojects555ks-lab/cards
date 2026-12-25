const GRID_SIZE = 10;
const FLEET_TEMPLATE = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];

function emptyBoard() {
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

function canPlaceShip(board, r, c, len, horizontal) {
    for (let i = 0; i < len; i++) {
        const nr = horizontal ? r : r + i;
        const nc = horizontal ? c + i : c;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return false;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const ar = nr + dr;
                const ac = nc + dc;
                if (ar >= 0 && ar < GRID_SIZE && ac >= 0 && ac < GRID_SIZE && board[ar][ac] === 1) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placeShipOnBoard(board, r, c, len, horizontal) {
    const cells = [];
    for (let i = 0; i < len; i++) {
        const nr = horizontal ? r : r + i;
        const nc = horizontal ? c + i : c;
        board[nr][nc] = 1;
        cells.push({ r: nr, c: nc });
    }
    return cells;
}

function generateRandomFleet() {
    const board = emptyBoard();
    const ships = [];
    for (const len of FLEET_TEMPLATE) {
        let placed = false;
        while (!placed) {
            const horizontal = Math.random() < 0.5;
            const r = Math.floor(Math.random() * GRID_SIZE);
            const c = Math.floor(Math.random() * GRID_SIZE);
            if (canPlaceShip(board, r, c, len, horizontal)) {
                ships.push({ cells: placeShipOnBoard(board, r, c, len, horizontal), sunk: false });
                placed = true;
            }
        }
    }
    return { board, ships };
}

function tr(key, fallback) {
    return typeof t === "function" ? t(key) : fallback;
}

const params = new URLSearchParams(window.location.search);
const isPlayer = params.get("role") === "player";
let roomId = params.get("room");

// ==========================================
// РЕЖИМ 1: ПК (ХОСТ)
// ==========================================
if (!isPlayer) {
    document.getElementById("host-view").classList.remove("hidden");
    if (!roomId) {
        roomId = generateRoomCode();
        window.history.replaceState({}, "", `${window.location.pathname}?room=${roomId}`);
    }
    document.getElementById("room-id-label").textContent = roomId;
    const baseUrl = window.location.href.split("?")[0];
    const joinUrl = `${baseUrl}?room=${roomId}&role=player`;
    new QRCode(document.getElementById("qrcode"), { text: joinUrl, width: 115, height: 115 });

    const peer = new Peer(`battleship-room-${roomId}`);
    const players = []; // { id, name, conn, ready, board, ships, shots }
    let phase = "lobby"; // lobby | battle | finished
    let turnIdx = 0;

    function countAliveShips(p) {
        return p.ships.filter((s) => !s.sunk).length;
    }

    function updateHostUI() {
        const statusEl = document.getElementById("host-status");
        if (phase === "lobby") {
            const readyCount = players.filter((p) => p.ready).length;
            if (players.length < 2) {
                statusEl.textContent = `${tr("bsWaitPlayers", "Очікування гравців")}: ${players.length}/2`;
            } else {
                statusEl.textContent = `${tr("bsWaitReady", "Розстановка кораблів")}: ${readyCount}/2`;
            }
        } else if (phase === "battle") {
            statusEl.textContent = `${tr("bsTurn", "Хід")}: ${players[turnIdx].name}`;
        }

        const panel = document.getElementById("host-players-panel");
        panel.innerHTML = "";
        players.forEach((p, idx) => {
            const card = document.createElement("div");
            card.className = "host-card" + (phase === "battle" && idx === turnIdx ? " is-turn" : "");
            const statusText = phase === "lobby"
                ? (p.ready ? `✅ ${tr("bsReady", "Готово")}` : `⏳ ${tr("bsPlacing", "Розставляє кораблі...")}`)
                : `🚢 ${countAliveShips(p)} / 10`;
            card.innerHTML = `<h2>${p.name}</h2><p>${statusText}</p>`;
            panel.appendChild(card);
        });
    }

    function broadcastBattleState(message = "") {
        players.forEach((p, idx) => {
            if (!p.conn || !p.conn.open) return;
            const opp = players[1 - idx];
            p.conn.send({
                type: "battle_state",
                phase,
                myTurn: phase === "battle" && idx === turnIdx,
                myBoard: p.board,
                myShotsReceived: opp.shots, // 0 none, 1 miss, 2 hit, 3 sunk
                enemyShots: p.shots,
                myShipsLeft: countAliveShips(p),
                enemyShipsLeft: countAliveShips(opp),
                enemyName: opp.name,
                winner: phase === "finished" ? players[turnIdx].name : null,
                youWon: phase === "finished" && idx === turnIdx,
                message
            });
        });
        updateHostUI();
    }

    peer.on("connection", (conn) => {
        conn.on("data", (data) => {
            if (data.type === "join") {
                if (players.length >= 2) {
                    conn.send({ type: "error", message: tr("bsRoomFull", "Кімната заповнена (2/2)!") });
                    setTimeout(() => conn.close(), 300);
                    return;
                }
                players.push({
                    id: conn.peer,
                    name: (data.name || "Player").slice(0, 16),
                    conn,
                    ready: false,
                    board: emptyBoard(),
                    ships: [],
                    shots: emptyBoard()
                });
                conn.send({ type: "joined" });
                updateHostUI();
            }

            if (data.type === "ready" && phase === "lobby") {
                const p = players.find((pl) => pl.id === conn.peer);
                if (!p) return;
                p.board = data.board;
                p.ships = data.ships;
                p.ready = true;
                updateHostUI();

                if (players.length === 2 && players.every((pl) => pl.ready)) {
                    phase = "battle";
                    turnIdx = Math.random() < 0.5 ? 0 : 1;
                    broadcastBattleState();
                }
            }

            if (data.type === "shoot" && phase === "battle") {
                const pIdx = players.findIndex((pl) => pl.id === conn.peer);
                if (pIdx !== turnIdx) return;

                const attacker = players[pIdx];
                const defender = players[1 - pIdx];
                const { r, c } = data;
                if (attacker.shots[r][c] !== 0) return;

                if (defender.board[r][c] === 1) {
                    attacker.shots[r][c] = 2;
                    // Перевірка, чи корабель повністю знищено
                    const hitShip = defender.ships.find((s) => s.cells.some((cell) => cell.r === r && cell.c === c));
                    let sunkNow = false;
                    if (hitShip && hitShip.cells.every((cell) => attacker.shots[cell.r][cell.c] >= 2)) {
                        hitShip.sunk = true;
                        sunkNow = true;
                        hitShip.cells.forEach((cell) => {
                            attacker.shots[cell.r][cell.c] = 3;
                            for (let dr = -1; dr <= 1; dr++) {
                                for (let dc = -1; dc <= 1; dc++) {
                                    const nr = cell.r + dr;
                                    const nc = cell.c + dc;
                                    if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && attacker.shots[nr][nc] === 0) {
                                        attacker.shots[nr][nc] = 1;
                                    }
                                }
                            }
                        });
                    }

                    if (countAliveShips(defender) === 0) {
                        phase = "finished";
                        document.getElementById("host-status").textContent = `🎉 ${tr("bsWinner", "Переможець")}: ${attacker.name}!`;
                        broadcastBattleState();
                    } else {
                        broadcastBattleState(sunkNow ? "sunk" : "hit");
                    }
                } else {
                    attacker.shots[r][c] = 1;
                    turnIdx = 1 - turnIdx;
                    broadcastBattleState("miss");
                }
            }
        });
    });

    document.getElementById("host-reset-btn").addEventListener("click", () => {
        const newRoom = generateRoomCode();
        window.location.href = `${window.location.pathname}?room=${newRoom}`;
    });

    updateHostUI();
}

// ==========================================
// РЕЖИМ 2: ТЕЛЕФОН (ГРАВЕЦЬ)
// ==========================================
if (isPlayer) {
    document.getElementById("player-view").classList.remove("hidden");
    document.getElementById("player-room-label").textContent = roomId || "—";

    let activeConn = null;
    let setupBoard = emptyBoard();
    let setupShips = [];
    let shipIdx = 0;
    let isHorizontal = true;

    const joinBtn = document.getElementById("join-btn");
    const statusEl = document.getElementById("join-status");
    const rotateBtn = document.getElementById("rotate-btn");
    const readyBtn = document.getElementById("ready-btn");

    function renderSetup() {
        const remaining = FLEET_TEMPLATE.length - shipIdx;
        document.getElementById("setup-ship-label").textContent = remaining > 0
            ? `${FLEET_TEMPLATE[shipIdx]}×1`
            : "✅ 10/10";
        readyBtn.disabled = remaining > 0;
        rotateBtn.textContent = isHorizontal
            ? `↻ ${tr("bsRotateH", "Горизонтально")}`
            : `↻ ${tr("bsRotateV", "Вертикально")}`;

        const gridEl = document.getElementById("setup-grid");
        gridEl.innerHTML = "";
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const cell = document.createElement("div");
                cell.className = "bs-cell" + (setupBoard[r][c] === 1 ? " ship" : "");
                cell.addEventListener("click", () => {
                    if (shipIdx >= FLEET_TEMPLATE.length) return;
                    const len = FLEET_TEMPLATE[shipIdx];
                    if (canPlaceShip(setupBoard, r, c, len, isHorizontal)) {
                        setupShips.push({ cells: placeShipOnBoard(setupBoard, r, c, len, isHorizontal), sunk: false });
                        shipIdx++;
                        renderSetup();
                    }
                });
                gridEl.appendChild(cell);
            }
        }
    }

    function renderBattleGrid(elId, boardData, shotsData, isEnemy, canShoot) {
        const gridEl = document.getElementById(elId);
        gridEl.innerHTML = "";
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const cell = document.createElement("div");
                const shot = shotsData[r][c];
                cell.className = "bs-cell";
                if (!isEnemy && boardData[r][c] === 1 && shot === 0) cell.classList.add("ship");
                if (shot === 1) { cell.classList.add("miss"); cell.textContent = "•"; }
                if (shot === 2) { cell.classList.add("hit"); cell.textContent = "✕"; }
                if (shot === 3) { cell.classList.add("sunk"); cell.textContent = "☠"; }

                if (isEnemy && canShoot && shot === 0) {
                    cell.addEventListener("click", () => {
                        if (activeConn) activeConn.send({ type: "shoot", r, c });
                    });
                }
                gridEl.appendChild(cell);
            }
        }
    }

    rotateBtn.addEventListener("click", () => { isHorizontal = !isHorizontal; renderSetup(); });
    document.getElementById("random-btn").addEventListener("click", () => {
        const res = generateRandomFleet();
        setupBoard = res.board;
        setupShips = res.ships;
        shipIdx = FLEET_TEMPLATE.length;
        renderSetup();
    });
    document.getElementById("clear-btn").addEventListener("click", () => {
        setupBoard = emptyBoard();
        setupShips = [];
        shipIdx = 0;
        renderSetup();
    });
    readyBtn.addEventListener("click", () => {
        if (!activeConn) return;
        activeConn.send({ type: "ready", board: setupBoard, ships: setupShips });
        readyBtn.disabled = true;
        document.getElementById("setup-hint").textContent = tr("bsWaitOpponent", "Очікуємо готовність суперника...");
    });

    joinBtn.addEventListener("click", () => {
        const name = document.getElementById("name-input").value.trim() || "Player";
        statusEl.textContent = "...";
        joinBtn.disabled = true;

        const peer = new Peer();
        peer.on("open", () => {
            const conn = peer.connect(`battleship-room-${roomId}`);
            activeConn = conn;
            conn.on("open", () => conn.send({ type: "join", name }));

            conn.on("data", (data) => {
                if (data.type === "joined") {
                    document.getElementById("join-screen").classList.add("hidden");
                    document.getElementById("setup-screen").classList.remove("hidden");
                    document.getElementById("setup-player-name").textContent = name;
                    document.getElementById("battle-player-name").textContent = name;
                    renderSetup();
                }

                if (data.type === "error") {
                    statusEl.textContent = data.message;
                    joinBtn.disabled = false;
                }

                if (data.type === "battle_state") {
                    document.getElementById("setup-screen").classList.add("hidden");
                    document.getElementById("battle-screen").classList.remove("hidden");

                    const turnBadge = document.getElementById("turn-badge");
                    const banner = document.getElementById("battle-banner");

                    if (data.phase === "finished") {
                        turnBadge.textContent = data.youWon ? "🏆" : "💥";
                        banner.className = "battle-banner" + (data.youWon ? "" : " lose");
                        banner.textContent = data.youWon
                            ? tr("bsWinMsg", "🎉 Перемога! Усі кораблі суперника потоплено!")
                            : tr("bsLoseMsg", "💥 Поразка! Увесь флот потоплено.");
                    } else {
                        turnBadge.textContent = data.myTurn
                            ? tr("bsYourTurn", "Твій хід")
                            : tr("bsEnemyTurn", "Хід суперника");
                        banner.className = "battle-banner hidden";
                    }

                    document.getElementById("enemy-grid-title").textContent = `${data.enemyName}: ${data.enemyShipsLeft}/10`;
                    document.getElementById("my-grid-title").textContent = `${tr("bsMyField", "Моє поле")}: ${data.myShipsLeft}/10`;

                    renderBattleGrid("enemy-grid", emptyBoard(), data.enemyShots, true, data.myTurn && data.phase === "battle");
                    renderBattleGrid("my-grid", data.myBoard, data.myShotsReceived, false, false);
                }
            });
        });
    });
}
