const SUITS = ["♠", "♣", "♥", "♦"];
const RANKS = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const RANK_VALUE = { "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, "J": 11, "Q": 12, "K": 13, "A": 14 };
const MAX_PLAYERS = 6;

function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({
                id: `${rank}${suit}`,
                rank,
                suit,
                value: RANK_VALUE[rank],
                color: (suit === "♥" || suit === "♦") ? "red" : "black"
            });
        }
    }
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

function renderCard(card, extraClass = "") {
    const div = document.createElement("div");
    div.className = `card ${card.color} ${extraClass}`.trim();
    div.innerHTML = `
        <div class="corner top-left">
            <span class="rank">${card.rank}</span>
            <span class="suit-small">${card.suit}</span>
        </div>
        <div class="suit-center">${card.suit}</div>
        <div class="corner bottom-right">
            <span class="rank">${card.rank}</span>
            <span class="suit-small">${card.suit}</span>
        </div>
    `;
    return div;
}

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

const params = new URLSearchParams(window.location.search);
const isPlayer = params.get("role") === "player";
let roomId = params.get("room");

// ==========================================
// РЕЖИМ 1: СТІЛ НА ПК (ХОСТ)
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

    new QRCode(document.getElementById("qrcode"), {
        text: joinUrl,
        width: 115,
        height: 115
    });

    const hostPeerId = `cardgame-room-${roomId}`;
    const peer = new Peer(hostPeerId);

    const players = []; // масив об'єктів { id, name, hand, conn, out }
    let deck = createDeck();
    let trumpSuit = null;
    let trumpCard = null;
    let tablePairs = []; // [{ attack, defend }]
    let attackerIdx = 0;
    let defenderIdx = 1;
    let gamePhase = "lobby"; // "lobby" | "playing" | "finished"
    let defenderTook = false;

    const statusBanner = document.getElementById("status-banner");

    function setBanner(text) {
        statusBanner.textContent = text;
    }

    function canBeat(attackCard, defendCard) {
        if (defendCard.suit === attackCard.suit) {
            return defendCard.value > attackCard.value;
        }
        return defendCard.suit === trumpSuit && attackCard.suit !== trumpSuit;
    }

    function getTableRanks() {
        const ranks = new Set();
        tablePairs.forEach((pair) => {
            ranks.add(pair.attack.rank);
            if (pair.defend) ranks.add(pair.defend.rank);
        });
        return ranks;
    }

    function activeIndices() {
        return players.map((p, i) => (!p.out ? i : -1)).filter((i) => i !== -1);
    }

    function nextActiveIndex(fromIdx) {
        const active = activeIndices();
        if (active.length === 0) return -1;
        for (let step = 1; step <= players.length; step++) {
            const idx = (fromIdx + step) % players.length;
            if (!players[idx].out) return idx;
        }
        return active[0];
    }

    function drawCardsForAll() {
        // Спершу добирає атакувальник, потім інші по колу, останнім — захисник
        const order = [];
        if (players[attackerIdx] && !players[attackerIdx].out) order.push(attackerIdx);
        players.forEach((_, idx) => {
            if (idx !== attackerIdx && idx !== defenderIdx && !players[idx].out) {
                order.push(idx);
            }
        });
        if (players[defenderIdx] && !players[defenderIdx].out) order.push(defenderIdx);

        order.forEach((idx) => {
            const p = players[idx];
            while (p.hand.length < 6 && deck.length > 0) {
                p.hand.push(deck.pop());
            }
        });

        // Перевіряємо, хто вийшов із гри (коли колода пуста і 0 карт)
        if (deck.length === 0) {
            players.forEach((p) => {
                if (p.hand.length === 0) p.out = true;
            });
        }
    }

    function checkGameOver() {
        const active = activeIndices();
        if (gamePhase === "playing" && deck.length === 0 && active.length <= 1) {
            gamePhase = "finished";
            if (active.length === 1) {
                setBanner(`Гра завершена! Дурень: ${players[active[0]].name}`);
            } else {
                setBanner("Гра завершена! Нічия!");
            }
            broadcastState();
            return true;
        }
        return false;
    }

    function endRound(took) {
        if (took) {
            const defender = players[defenderIdx];
            tablePairs.forEach((pair) => {
                defender.hand.push(pair.attack);
                if (pair.defend) defender.hand.push(pair.defend);
            });
        }
        tablePairs = [];
        defenderTook = false;

        drawCardsForAll();
        if (checkGameOver()) return;

        // Якщо захисник взяв — він пропускає хід
        const baseIdx = took ? defenderIdx : attackerIdx;
        attackerIdx = nextActiveIndex(baseIdx);
        defenderIdx = nextActiveIndex(attackerIdx);

        setBanner(`Хід: ${players[attackerIdx].name} атакує → ${players[defenderIdx].name} відбивається`);
        updateTableUI();
        broadcastState();
    }

    function broadcastState() {
        const hasUnbeaten = tablePairs.some((p) => !p.defend);
        const allBeaten = tablePairs.length > 0 && !hasUnbeaten;

        players.forEach((p, idx) => {
            if (!p.conn || !p.conn.open) return;

            let role = "Глядач / очікує";
            let canTake = false;
            let canBito = false;

            if (gamePhase === "lobby") {
                role = "В очікуванні старту...";
            } else if (gamePhase === "finished") {
                role = p.out ? "Ти виграв!" : "Ти залишився дурнем!";
            } else if (p.out) {
                role = "Ти вже вийшов із гри!";
            } else if (idx === attackerIdx) {
                role = "Твій хід (Атака)";
                if (allBeaten) canBito = true;
            } else if (idx === defenderIdx) {
                role = hasUnbeaten ? "Відбивайся!" : "Чекай підкидання...";
                if (hasUnbeaten) canTake = true;
            } else {
                role = tablePairs.length > 0 ? "Можеш підкинути!" : "Чекай свого ходу";
            }

            p.conn.send({
                type: "state",
                hand: p.hand,
                trumpSuit,
                role,
                canTake,
                canBito,
                gamePhase
            });
        });
    }

    function updateTableUI() {
        document.getElementById("deck-count").textContent = deck.length;

        const trumpSlot = document.getElementById("trump-card-slot");
        const deckBack = document.getElementById("deck-back");
        const trumpLabel = document.getElementById("trump-label");
        trumpSlot.innerHTML = "";

        if (deck.length > 0 && trumpCard) {
            trumpSlot.appendChild(renderCard(trumpCard, "trump-card"));
            deckBack.classList.remove("hidden");
            trumpLabel.textContent = `Козир: ${trumpSuit}`;
        } else if (trumpSuit) {
            deckBack.classList.add("hidden");
            trumpLabel.textContent = `Козир: ${trumpSuit}`;
        } else {
            deckBack.classList.remove("hidden");
            trumpLabel.textContent = "";
        }

        const playersList = document.getElementById("players-list");
        playersList.innerHTML = "";
        players.forEach((p, idx) => {
            const box = document.createElement("div");
            box.className = "player-badge";
            if (gamePhase === "playing" && !p.out) {
                if (idx === attackerIdx) box.classList.add("is-attacker");
                if (idx === defenderIdx) box.classList.add("is-defender");
            }
            if (p.out) box.classList.add("is-out");

            const miniCards = document.createElement("div");
            miniCards.className = "mini-hand";
            const showCount = Math.min(p.hand.length, 6);
            for (let i = 0; i < showCount; i++) {
                const mini = document.createElement("div");
                mini.className = "mini-card-back";
                miniCards.appendChild(mini);
            }

            let tag = "";
            if (gamePhase === "playing") {
                if (p.out) tag = " • Вийшов";
                else if (idx === attackerIdx) tag = " • Атака";
                else if (idx === defenderIdx) tag = " • Захист";
            }

            const info = document.createElement("div");
            info.className = "player-info";
            info.innerHTML = `<strong>${p.name}</strong><span>${p.hand.length} карт${tag}</span>`;

            box.appendChild(miniCards);
            box.appendChild(info);
            playersList.appendChild(box);
        });

        const tableEl = document.getElementById("table-cards");
        tableEl.innerHTML = "";
        tablePairs.forEach((pair) => {
            const pairWrap = document.createElement("div");
            pairWrap.className = "card-pair";
            pairWrap.appendChild(renderCard(pair.attack, "attack-card"));
            if (pair.defend) {
                pairWrap.appendChild(renderCard(pair.defend, "defend-card"));
            }
            tableEl.appendChild(pairWrap);
        });
    }

    function sendError(conn, msg) {
        if (conn && conn.open) {
            conn.send({ type: "error", message: msg });
        }
    }

    peer.on("connection", (conn) => {
        conn.on("data", (data) => {
            if (data.type === "join") {
                if (players.length >= MAX_PLAYERS) {
                    sendError(conn, "Кімната заповнена (максимум 6 гравців)!");
                    setTimeout(() => conn.close(), 300);
                    return;
                }
                if (gamePhase === "playing") {
                    sendError(conn, "Гра вже почалася!");
                    setTimeout(() => conn.close(), 300);
                    return;
                }
                players.push({
                    id: conn.peer,
                    name: (data.name || "Гравець").slice(0, 16),
                    hand: [],
                    conn,
                    out: false
                });
                conn.send({ type: "joined" });
                setBanner(`Гравців у кімнаті: ${players.length}/${MAX_PLAYERS}`);
                updateTableUI();
                broadcastState();
            }

            if (data.type === "play_card" && gamePhase === "playing") {
                const pIdx = players.findIndex((p) => p.id === conn.peer);
                if (pIdx === -1) return;
                const player = players[pIdx];
                const cardIdx = player.hand.findIndex((c) => c.id === data.cardId);
                if (cardIdx === -1) return;
                const card = player.hand[cardIdx];

                const defender = players[defenderIdx];

                // Якщо це ЗАХИСНИК
                if (pIdx === defenderIdx) {
                    const targetPair = tablePairs.find((pair) => !pair.defend);
                    if (!targetPair) {
                        sendError(conn, "Немає карти, яку треба бити!");
                        return;
                    }
                    if (!canBeat(targetPair.attack, card)) {
                        sendError(conn, "Ця карта не б'є атаку!");
                        return;
                    }
                    player.hand.splice(cardIdx, 1);
                    targetPair.defend = card;
                } else {
                    // Атака або підкидання
                    const isEmpty = tablePairs.length === 0;
                    if (isEmpty && pIdx !== attackerIdx) {
                        sendError(conn, "Зараз хід іншого гравця!");
                        return;
                    }
                    const unbeatenCount = tablePairs.filter((pair) => !pair.defend).length;
                    if (tablePairs.length >= 6 || unbeatenCount >= defender.hand.length) {
                        sendError(conn, "Не можна підкинути більше карт!");
                        return;
                    }
                    if (!isEmpty && !getTableRanks().has(card.rank)) {
                        sendError(conn, "Підкидати можна лише такий самий номінал!");
                        return;
                    }
                    player.hand.splice(cardIdx, 1);
                    tablePairs.push({ attack: card, defend: null });
                }

                // Якщо у когось закінчились карти при порожній колоді
                if (deck.length === 0 && player.hand.length === 0) {
                    player.out = true;
                }

                updateTableUI();
                broadcastState();
            }

            if (data.type === "take" && gamePhase === "playing") {
                const pIdx = players.findIndex((p) => p.id === conn.peer);
                if (pIdx !== defenderIdx) return;
                if (tablePairs.some((pair) => !pair.defend)) {
                    endRound(true);
                }
            }

            if (data.type === "bito" && gamePhase === "playing") {
                const pIdx = players.findIndex((p) => p.id === conn.peer);
                if (pIdx !== attackerIdx) return;
                const allBeaten = tablePairs.length > 0 && tablePairs.every((pair) => !!pair.defend);
                if (allBeaten) {
                    endRound(false);
                }
            }
        });

        conn.on("close", () => {
            const idx = players.findIndex((p) => p.id === conn.peer);
            if (idx !== -1) {
                players.splice(idx, 1);
                if (gamePhase === "playing" && players.length < 2) {
                    gamePhase = "lobby";
                    tablePairs = [];
                    setBanner("Недостатньо гравців. Очікуємо нових...");
                }
                updateTableUI();
                broadcastState();
            }
        });
    });

    document.getElementById("start-btn").addEventListener("click", () => {
        if (players.length < 2) {
            setBanner("Для гри потрібно мінімум 2 гравці!");
            return;
        }
        deck = createDeck();
        tablePairs = [];
        players.forEach((p) => {
            p.hand = [];
            p.out = false;
        });

        // Нижня карта колоди — козир
        trumpCard = deck[0];
        trumpSuit = trumpCard.suit;

        // Роздача по 6 карт
        for (let i = 0; i < 6; i++) {
            players.forEach((p) => {
                if (deck.length > 0) p.hand.push(deck.pop());
            });
        }

        // Визначаємо, у кого найменший козир — той ходить першим
        let minVal = 999;
        attackerIdx = 0;
        players.forEach((p, idx) => {
            p.hand.forEach((c) => {
                if (c.suit === trumpSuit && c.value < minVal) {
                    minVal = c.value;
                    attackerIdx = idx;
                }
            });
        });
        defenderIdx = nextActiveIndex(attackerIdx);
        gamePhase = "playing";

        setBanner(`Гра почалась! Козир ${trumpSuit}. Атакує: ${players[attackerIdx].name} → ${players[defenderIdx].name}`);
        updateTableUI();
        broadcastState();
    });

    // Кнопка "Оновити / Нова кімната" — викидає всіх, збирає карти, робить нову кімнату
    document.getElementById("reset-btn").addEventListener("click", () => {
        players.forEach((p) => {
            if (p.conn && p.conn.open) {
                p.conn.send({ type: "kicked", message: "Стіл оновлено. Скануйте новий QR-код!" });
                p.conn.close();
            }
        });
        const newRoom = generateRoomCode();
        window.location.href = `${window.location.pathname}?room=${newRoom}`;
    });

    updateTableUI();
}

// ==========================================
// РЕЖИМ 2: ГРАВЕЦЬ НА ТЕЛЕФОНІ
// ==========================================
if (isPlayer) {
    document.getElementById("player-view").classList.remove("hidden");
    document.getElementById("player-room-label").textContent = roomId || "—";

    const joinBtn = document.getElementById("join-btn");
    const statusEl = document.getElementById("join-status");
    const msgEl = document.getElementById("player-message");
    const takeBtn = document.getElementById("take-btn");
    const bitoBtn = document.getElementById("bito-btn");

    let activeConn = null;
    let msgTimer = null;

    function showToast(text) {
        msgEl.textContent = text;
        msgEl.classList.remove("hidden");
        clearTimeout(msgTimer);
        msgTimer = setTimeout(() => msgEl.classList.add("hidden"), 2500);
    }

    takeBtn.addEventListener("click", () => {
        if (activeConn) activeConn.send({ type: "take" });
    });

    bitoBtn.addEventListener("click", () => {
        if (activeConn) activeConn.send({ type: "bito" });
    });

    joinBtn.addEventListener("click", () => {
        const name = document.getElementById("name-input").value.trim() || "Гравець";
        statusEl.textContent = "Підключення до столу...";
        joinBtn.disabled = true;

        const peer = new Peer();
        peer.on("open", () => {
            const conn = peer.connect(`cardgame-room-${roomId}`);
            activeConn = conn;

            conn.on("open", () => {
                conn.send({ type: "join", name });
            });

            conn.on("data", (data) => {
                if (data.type === "joined") {
                    document.getElementById("join-screen").classList.add("hidden");
                    document.getElementById("game-screen").classList.remove("hidden");
                    document.getElementById("player-name-title").textContent = name;
                }

                if (data.type === "error") {
                    if (!document.getElementById("join-screen").classList.contains("hidden")) {
                        statusEl.textContent = data.message;
                        joinBtn.disabled = false;
                    } else {
                        showToast(data.message);
                    }
                }

                if (data.type === "kicked") {
                    document.getElementById("game-screen").classList.add("hidden");
                    document.getElementById("join-screen").classList.remove("hidden");
                    statusEl.textContent = data.message;
                    joinBtn.disabled = false;
                }

                if (data.type === "state") {
                    document.getElementById("player-role").textContent = data.role;
                    document.getElementById("player-trump").textContent = data.trumpSuit ? `Козир: ${data.trumpSuit}` : "Козир: —";
                    document.getElementById("hand-count").textContent = `${data.hand.length} карт`;

                    takeBtn.classList.toggle("hidden", !data.canTake);
                    bitoBtn.classList.toggle("hidden", !data.canBito);

                    const handEl = document.getElementById("my-hand");
                    handEl.innerHTML = "";
                    data.hand.forEach((card) => {
                        const el = renderCard(card);
                        el.addEventListener("click", () => {
                            conn.send({ type: "play_card", cardId: card.id });
                        });
                        handEl.appendChild(el);
                    });
                }
            });

            conn.on("error", () => {
                statusEl.textContent = "Не вдалося підключитися. Перевір код кімнати.";
                joinBtn.disabled = false;
            });
        });
    });
}
