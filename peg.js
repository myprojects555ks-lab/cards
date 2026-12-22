// Класичне поле 7x7 (33 лунки): -1 = поза дошкою, 0 = порожньо, 1 = кулька
const MARBLE_COLORS = [
    "radial-gradient(circle at 32% 28%, #93c5fd 0%, #2563eb 55%, #1e3a8a 100%)",
    "radial-gradient(circle at 32% 28%, #86efac 0%, #16a34a 55%, #14532d 100%)",
    "radial-gradient(circle at 32% 28%, #e2e8f0 0%, #64748b 55%, #1e293b 100%)",
    "radial-gradient(circle at 32% 28%, #fcd34d 0%, #d97706 55%, #78350f 100%)",
    "radial-gradient(circle at 32% 28%, #f9a8d4 0%, #db2777 55%, #831843 100%)",
    "radial-gradient(circle at 32% 28%, #5eead4 0%, #0d9488 55%, #134e4a 100%)"
];

let board = [];
let colors = [];
let selected = null; // { r, c }
let history = [];

function isValidCell(r, c) {
    if (r < 0 || r >= 7 || c < 0 || c >= 7) return false;
    return !((r < 2 || r > 4) && (c < 2 || c > 4));
}

function initGame() {
    board = [];
    colors = [];
    selected = null;
    history = [];

    for (let r = 0; r < 7; r++) {
        board[r] = [];
        colors[r] = [];
        for (let c = 0; c < 7; c++) {
            if (!isValidCell(r, c)) {
                board[r][c] = -1;
                colors[r][c] = null;
            } else if (r === 3 && c === 3) {
                board[r][c] = 0;
                colors[r][c] = null;
            } else {
                board[r][c] = 1;
                colors[r][c] = MARBLE_COLORS[(r * 7 + c) % MARBLE_COLORS.length];
            }
        }
    }

    const banner = document.getElementById("status-banner");
    banner.className = "status-banner hidden";
    banner.textContent = "";
    render();
}

function saveHistory() {
    history.push({
        board: board.map((row) => [...row]),
        colors: colors.map((row) => [...row])
    });
}

function undoMove() {
    if (history.length === 0) return;
    const prev = history.pop();
    board = prev.board;
    colors = prev.colors;
    selected = null;
    const banner = document.getElementById("status-banner");
    banner.className = "status-banner hidden";
    banner.textContent = "";
    render();
}

function getValidMovesFrom(r, c) {
    const dirs = [
        [-2, 0], [2, 0], [0, -2], [0, 2]
    ];
    const moves = [];
    if (!isValidCell(r, c) || board[r][c] !== 1) return moves;

    for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const mr = r + dr / 2;
        const mc = c + dc / 2;
        if (isValidCell(nr, nc) && board[mr][mc] === 1 && board[nr][nc] === 0) {
            moves.push({ r: nr, c: nc, mr, mc });
        }
    }
    return moves;
}

function countPegs() {
    let total = 0;
    for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
            if (board[r][c] === 1) total++;
        }
    }
    return total;
}

function hasAnyMove() {
    for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
            if (board[r][c] === 1 && getValidMovesFrom(r, c).length > 0) return true;
        }
    }
    return false;
}

function checkGameState() {
    const pegs = countPegs();
    document.getElementById("peg-count").textContent = pegs;
    const banner = document.getElementById("status-banner");

    if (pegs === 1) {
        banner.className = "status-banner win";
        if (board[3][3] === 1) {
            banner.textContent = "🎉 Ідеальна перемога! Залишилась 1 кулька прямо в центрі!";
        } else {
            banner.textContent = "🎉 Вітаємо! Залишилась лише 1 кулька!";
        }
    } else if (!hasAnyMove()) {
        banner.className = "status-banner";
        banner.textContent = `Ходів більше немає. Залишилось кульок: ${pegs}. Спробуй «Назад» або «Нова гра».`;
    } else {
        banner.className = "status-banner hidden";
    }
}

function handleCellClick(r, c) {
    if (!isValidCell(r, c)) return;

    if (board[r][c] === 1) {
        if (selected && selected.r === r && selected.c === c) {
            selected = null;
        } else {
            selected = { r, c };
        }
        render();
        return;
    }

    if (board[r][c] === 0 && selected) {
        const moves = getValidMovesFrom(selected.r, selected.c);
        const match = moves.find((m) => m.r === r && m.c === c);
        if (match) {
            saveHistory();
            board[selected.r][selected.c] = 0;
            board[match.mr][match.mc] = 0;
            board[r][c] = 1;
            colors[r][c] = colors[selected.r][selected.c];
            colors[selected.r][selected.c] = null;
            colors[match.mr][match.mc] = null;
            selected = null;
            render();
        }
    }
}

function render() {
    document.getElementById("undo-btn").disabled = history.length === 0;
    const grid = document.getElementById("peg-grid");
    grid.innerHTML = "";

    const targets = selected ? getValidMovesFrom(selected.r, selected.c) : [];

    for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
            const cell = document.createElement("div");
            if (!isValidCell(r, c)) {
                cell.className = "cell invalid";
                grid.appendChild(cell);
                continue;
            }

            const isTarget = targets.some((m) => m.r === r && m.c === c);
            cell.className = `cell valid ${isTarget ? "target" : ""}`;
            cell.addEventListener("click", () => handleCellClick(r, c));

            if (board[r][c] === 1) {
                const marble = document.createElement("div");
                const isSel = selected && selected.r === r && selected.c === c;
                marble.className = `marble ${isSel ? "selected" : ""}`;
                marble.style.background = colors[r][c];
                cell.appendChild(marble);
            }

            grid.appendChild(cell);
        }
    }

    checkGameState();
}

document.getElementById("undo-btn").addEventListener("click", undoMove);
document.getElementById("new-game-btn").addEventListener("click", initGame);

initGame();
