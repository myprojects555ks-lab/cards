const LEVELS = {
    easy: { size: 9, mines: 10 },
    medium: { size: 12, mines: 22 },
    hard: { size: 16, mines: 40 }
};

const MAX_LIVES = 3;

let size = 9;
let totalMines = 10;
let grid = [];
let firstClick = true;
let gameOver = false;
let flagMode = false;
let flagsUsed = 0;
let minesHit = 0;
let lives = MAX_LIVES;
let revealedCount = 0;
let seconds = 0;
let timerInterval = null;

function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
}

function updateLivesUI() {
    const el = document.getElementById("lives");
    if (el) {
        el.textContent = "❤️".repeat(lives) + "🤍".repeat(MAX_LIVES - lives);
    }
}

function updateMinesLeftUI() {
    document.getElementById("mines-left").textContent = totalMines - flagsUsed - minesHit;
}

function startTimer() {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
        seconds++;
        document.getElementById("timer").textContent = formatTime(seconds);
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function initGame() {
    stopTimer();
    const levelKey = document.getElementById("level-select").value;
    size = LEVELS[levelKey].size;
    totalMines = LEVELS[levelKey].mines;

    firstClick = true;
    gameOver = false;
    flagsUsed = 0;
    minesHit = 0;
    lives = MAX_LIVES;
    revealedCount = 0;
    seconds = 0;

    updateMinesLeftUI();
    updateLivesUI();
    document.getElementById("timer").textContent = "00:00";

    const banner = document.getElementById("status-banner");
    banner.className = "status-banner hidden";
    banner.textContent = "";

    grid = [];
    for (let r = 0; r < size; r++) {
        grid[r] = [];
        for (let c = 0; c < size; c++) {
            grid[r][c] = {
                r,
                c,
                mine: false,
                revealed: false,
                flagged: false,
                count: 0,
                el: null
            };
        }
    }

    renderBoard();
}

function placeMines(safeR, safeC) {
    let placed = 0;
    while (placed < totalMines) {
        const r = Math.floor(Math.random() * size);
        const c = Math.floor(Math.random() * size);
        const isSafeZone = Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1;
        if (!grid[r][c].mine && !isSafeZone) {
            grid[r][c].mine = true;
            placed++;
        }
    }

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (grid[r][c].mine) continue;
            let cnt = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc].mine) {
                        cnt++;
                    }
                }
            }
            grid[r][c].count = cnt;
        }
    }
}

function renderBoard() {
    const boardEl = document.getElementById("ms-grid");
    boardEl.innerHTML = "";
    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const cell = grid[r][c];
            const el = document.createElement("div");
            el.className = "ms-cell";
            cell.el = el;

            el.addEventListener("click", () => {
                if (flagMode) toggleFlag(r, c);
                else revealCell(r, c);
            });

            el.addEventListener("contextmenu", (e) => {
                e.preventDefault();
                toggleFlag(r, c);
            });

            boardEl.appendChild(el);
        }
    }
}

function toggleFlag(r, c) {
    if (gameOver) return;
    const cell = grid[r][c];
    if (cell.revealed) return;

    cell.flagged = !cell.flagged;
    flagsUsed += cell.flagged ? 1 : -1;
    cell.el.textContent = cell.flagged ? "🚩" : "";
    updateMinesLeftUI();
}

function revealCell(r, c) {
    if (gameOver) return;
    const cell = grid[r][c];
    if (cell.revealed || cell.flagged) return;

    if (firstClick) {
        firstClick = false;
        placeMines(r, c);
        startTimer();
    }

    if (cell.mine) {
        cell.revealed = true;
        cell.el.classList.add("revealed", "mine");
        cell.el.textContent = "💣";
        minesHit++;
        lives--;
        updateLivesUI();
        updateMinesLeftUI();

        const banner = document.getElementById("status-banner");
        if (lives <= 0) {
            gameOver = true;
            stopTimer();
            revealAllMines();
            banner.className = "status-banner lose";
            banner.textContent = typeof t === "function"
                ? t("msGameOver")
                : "💥 Game Over! Відкрито 3 міни. Спробуйте ще раз.";
        } else {
            banner.className = "status-banner lose";
            banner.textContent = typeof t === "function"
                ? `${t("msMineHit")} ${lives}`
                : `💥 Ой, міна! Залишилось життів: ${lives}`;
        }
        return;
    }

    const queue = [cell];
    while (queue.length > 0) {
        const cur = queue.shift();
        if (cur.revealed || cur.flagged) continue;
        cur.revealed = true;
        revealedCount++;
        cur.el.classList.add("revealed");

        if (cur.count > 0) {
            cur.el.textContent = cur.count;
            cur.el.classList.add(`n${cur.count}`);
        } else {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = cur.r + dr;
                    const nc = cur.c + dc;
                    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                        const neighbor = grid[nr][nc];
                        if (!neighbor.revealed && !neighbor.flagged) {
                            queue.push(neighbor);
                        }
                    }
                }
            }
        }
    }

    checkWin();
}

function revealAllMines() {
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const cell = grid[r][c];
            if (cell.mine) {
                cell.el.classList.add("revealed", "mine");
                cell.el.textContent = "💣";
            }
        }
    }
}

function checkWin() {
    if (revealedCount === size * size - totalMines) {
        gameOver = true;
        stopTimer();
        const banner = document.getElementById("status-banner");
        banner.className = "status-banner";
                banner.textContent = typeof t === "function"
            ? `${t("msWin")} ${formatTime(seconds)}!`
            : `🎉 Перемога! Поле очищено за ${formatTime(seconds)}!`;
    }
}

document.getElementById("mode-btn").addEventListener("click", (e) => {
    flagMode = !flagMode;
    e.target.classList.toggle("flag-mode", flagMode);
    const key = flagMode ? "msFlag" : "msDig";
    e.target.dataset.i18n = key;
    if (typeof t === "function") {
        e.target.textContent = t(key);
    } else {
        e.target.textContent = flagMode ? "🚩 Прапорець" : "⛏️ Копати";
    }
});

document.getElementById("level-select").addEventListener("change", initGame);
document.getElementById("new-game-btn").addEventListener("click", initGame);

initGame();
