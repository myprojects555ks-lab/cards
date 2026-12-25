const SIZE = 4;
let board = [];
let score = 0;
let bestScore = Number(localStorage.getItem("game2048_best") || 0);
let wonShown = false;

function initGame() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    score = 0;
    wonShown = false;
    const banner = document.getElementById("status-banner");
    banner.className = "status-banner hidden";
    banner.textContent = "";

    addRandomTile();
    addRandomTile();
    render();
}

function addRandomTile() {
    const empty = [];
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (board[r][c] === 0) empty.push({ r, c });
        }
    }
    if (empty.length === 0) return;
    const { r, c } = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
}

function slideLine(line) {
    const nums = line.filter((v) => v !== 0);
    const result = [];
    for (let i = 0; i < nums.length; i++) {
        if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
            const merged = nums[i] * 2;
            result.push(merged);
            score += merged;
            i++;
        } else {
            result.push(nums[i]);
        }
    }
    while (result.length < SIZE) result.push(0);
    return result;
}

function move(dir) {
    let moved = false;

    if (dir === "left" || dir === "right") {
        for (let r = 0; r < SIZE; r++) {
            const orig = [...board[r]];
            const line = dir === "left" ? [...orig] : [...orig].reverse();
            const next = slideLine(line);
            const finalLine = dir === "left" ? next : next.reverse();
            if (finalLine.some((v, i) => v !== orig[i])) moved = true;
            board[r] = finalLine;
        }
    } else {
        for (let c = 0; c < SIZE; c++) {
            const orig = board.map((row) => row[c]);
            const line = dir === "up" ? [...orig] : [...orig].reverse();
            const next = slideLine(line);
            const finalLine = dir === "up" ? next : next.reverse();
            if (finalLine.some((v, i) => v !== orig[i])) moved = true;
            for (let r = 0; r < SIZE; r++) board[r][c] = finalLine[r];
        }
    }

    if (moved) {
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem("game2048_best", bestScore);
        }
        addRandomTile();
        render();
        checkStatus();
    }
}

function canMove() {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const v = board[r][c];
            if (v === 0) return true;
            if (c + 1 < SIZE && board[r][c + 1] === v) return true;
            if (r + 1 < SIZE && board[r + 1][c] === v) return true;
        }
    }
    return false;
}

function checkStatus() {
    const banner = document.getElementById("status-banner");
    const has2048 = board.some((row) => row.includes(2048));
    if (has2048 && !wonShown) {
        wonShown = true;
        banner.className = "status-banner";
        banner.textContent = typeof t === "function"
            ? t("g2048Win")
            : "🎉 Вітаємо! Зібрано 2048! Можна продовжити гру далі.";
    } else if (!canMove()) {
        banner.className = "status-banner over";
        banner.textContent = typeof t === "function"
            ? t("g2048Over")
            : "Ходів більше немає! Спробуйте «Нова гра».";
    }
}


function render() {
    document.getElementById("score").textContent = score;
    document.getElementById("best-score").textContent = bestScore;

    const grid = document.getElementById("grid");
    grid.innerHTML = "";
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const v = board[r][c];
            const tile = document.createElement("div");
            let cls = "tile";
            if (v > 0) cls += v <= 2048 ? ` v-${v}` : " v-super";
            tile.className = cls;
            tile.textContent = v > 0 ? v : "";
            grid.appendChild(tile);
        }
    }
}

// Клавіатура
document.addEventListener("keydown", (e) => {
    const map = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down"
    };
    if (map[e.key]) {
        e.preventDefault();
        move(map[e.key]);
    }
});

// Свайпи на телефоні
let touchStartX = 0;
let touchStartY = 0;
document.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const minSwipe = 25;
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
        move(dx > 0 ? "right" : "left");
    } else {
        move(dy > 0 ? "down" : "up");
    }
}, { passive: true });

document.getElementById("new-game-btn").addEventListener("click", initGame);
initGame();
