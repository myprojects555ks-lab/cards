const SUITS = ["♠", "♣", "♥", "♦"];
const RANKS = ["6", "7", "8", "9", "10", "J", "Q", "K", "A"];

// Допоміжна функція: створення колоди на 36 карт
function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({
                id: `${rank}${suit}`,
                rank,
                suit,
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

// Малювання карти
function renderCard(card) {
    const div = document.createElement("div");
    div.className = `card ${card.color}`;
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

// Генерація короткого коду кімнати
function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

// Читаємо параметри з URL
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
        const newUrl = `${window.location.pathname}?room=${roomId}`;
        window.history.replaceState({}, "", newUrl);
    }

    document.getElementById("room-id-label").textContent = roomId;

    // Посилання для QR-коду (відкриває цю ж сторінку, але в режимі гравця)
    const baseUrl = window.location.href.split("?")[0];
    const joinUrl = `${baseUrl}?room=${roomId}&role=player`;

    new QRCode(document.getElementById("qrcode"), {
        text: joinUrl,
        width: 115,
        height: 115
    });

    const hostPeerId = `cardgame-room-${roomId}`;
    const peer = new Peer(hostPeerId);

    const players = {}; // peerId -> { id, name, hand, conn }
    let deck = createDeck();
    let tableCards = [];

    function updateTableUI() {
        document.getElementById("deck-count").textContent = deck.length;

        const playersList = document.getElementById("players-list");
        playersList.innerHTML = "";
        Object.values(players).forEach((p) => {
            const box = document.createElement("div");
            box.className = "player-badge";

            const miniCards = document.createElement("div");
            miniCards.className = "mini-hand";
            const showCount = Math.min(p.hand.length, 6);
            for (let i = 0; i < showCount; i++) {
                const mini = document.createElement("div");
                mini.className = "mini-card-back";
                miniCards.appendChild(mini);
            }

            const info = document.createElement("div");
            info.className = "player-info";
            info.innerHTML = `<strong>${p.name}</strong><span>${p.hand.length} карт</span>`;

            box.appendChild(miniCards);
            box.appendChild(info);
            playersList.appendChild(box);
        });

        const tableEl = document.getElementById("table-cards");
        tableEl.innerHTML = "";
        tableCards.forEach((item) => {
            const wrap = document.createElement("div");
            wrap.className = "played-wrap";
            const label = document.createElement("div");
            label.className = "played-by";
            label.textContent = item.player;
            wrap.appendChild(renderCard(item.card));
            wrap.appendChild(label);
            tableEl.appendChild(wrap);
        });
    }

    function sendHands() {
        Object.values(players).forEach((p) => {
            if (p.conn && p.conn.open) {
                p.conn.send({ type: "hand_update", hand: p.hand });
            }
        });
    }

    peer.on("connection", (conn) => {
        conn.on("data", (data) => {
            if (data.type === "join") {
                players[conn.peer] = {
                    id: conn.peer,
                    name: data.name || "Гравець",
                    hand: [],
                    conn
                };
                conn.send({ type: "joined" });
                updateTableUI();
            }

            if (data.type === "play_card") {
                const p = players[conn.peer];
                if (!p) return;
                const idx = p.hand.findIndex(c => c.id === data.cardId);
                if (idx !== -1) {
                    const [played] = p.hand.splice(idx, 1);
                    tableCards.push({ player: p.name, card: played });
                    updateTableUI();
                    conn.send({ type: "hand_update", hand: p.hand });
                }
            }
        });

        conn.on("close", () => {
            delete players[conn.peer];
            updateTableUI();
        });
    });

    document.getElementById("start-btn").addEventListener("click", () => {
        deck = createDeck();
        tableCards = [];
        const list = Object.values(players);
        list.forEach(p => p.hand = []);
        list.forEach(p => {
            while (p.hand.length < 6 && deck.length > 0) {
                p.hand.push(deck.pop());
            }
        });
        updateTableUI();
        sendHands();
    });

    document.getElementById("clear-btn").addEventListener("click", () => {
        tableCards = [];
        updateTableUI();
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

    joinBtn.addEventListener("click", () => {
        const name = document.getElementById("name-input").value.trim() || "Гравець";
        statusEl.textContent = "Підключення до столу...";
        joinBtn.disabled = true;

        const peer = new Peer();
        peer.on("open", () => {
            const conn = peer.connect(`cardgame-room-${roomId}`);

            conn.on("open", () => {
                conn.send({ type: "join", name });
            });

            conn.on("data", (data) => {
                if (data.type === "joined") {
                    document.getElementById("join-screen").classList.add("hidden");
                    document.getElementById("game-screen").classList.remove("hidden");
                    document.getElementById("player-name-title").textContent = name;
                }

                if (data.type === "hand_update") {
                    const handEl = document.getElementById("my-hand");
                    const countEl = document.getElementById("hand-count");
                    handEl.innerHTML = "";
                    countEl.textContent = `${data.hand.length} карт`;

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
