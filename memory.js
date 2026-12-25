const SYMBOLS = [
    { icon: "♠", color: "black" },
    { icon: "♥", color: "red" },
    { icon: "♣", color: "black" },
    { icon: "♦", color: "red" },
    { icon: "👑", color: "black" },
    { icon: "🎲", color: "black" },
    { icon: "🃏", color: "red" },
    { icon: "⭐", color: "black" },
    { icon: "🔮", color: "black" },
    { icon: "🍀", color: "black" }
];

let totalPairs = 8;
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let moves = 0;
let matchedPairs = 0;
let seconds = 0;
let timerInterval = null;
let timerStarted = false;

function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
}

function startTimer() {
    if (timerStarted) return;
    timerStarted = true;
    timerInterval = setInterval(() => {
        seconds++;
        document.getElementById("timer").textContent = formatTime(seconds);
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function initGame() {
    stopTimer();
    totalPairs = Number(document.getElementById("level-select").value);
    firstCard = null;
    secondCard = null;
    lockBoard = false;
    moves = 0;
    matchedPairs = 0;
    seconds = 0;
    timerStarted = false;

    document.getElementById("moves").textContent = "0";
    document.getElementById("pairs").textContent = `0 / ${totalPairs}`;
    document.getElementById("timer").textContent = "00:00";

    const banner = document.getElementById("win-banner");
    banner.classList.add("hidden");
    banner.textContent = "";

    const chosen = SYMBOLS.slice(0, totalPairs);
    const deck = shuffle([...chosen, ...chosen]);

    const grid = document.getElementById("memory-grid");
    grid.innerHTML = "";

    deck.forEach((item) => {
        const card = document.createElement("div");
        card.className = "mem-card";
        card.dataset.icon = item.icon;

        card.innerHTML = `
            <div class="mem-face mem-back"></div>
            <div class="mem-face mem-front ${item.color}">${item.icon}</div>
        `;

        card.addEventListener("click", () => flipCard(card));
        grid.appendChild(card);
    });
}

function flipCard(card) {
    if (lockBoard) return;
    if (card === firstCard) return;
    if (card.classList.contains("matched")) return;

    startTimer();
    card.classList.add("flipped");

    if (!firstCard) {
        firstCard = card;
        return;
    }

    secondCard = card;
    moves++;
    document.getElementById("moves").textContent = moves;

    checkMatch();
}

function checkMatch() {
    const isMatch = firstCard.dataset.icon === secondCard.dataset.icon;

    if (isMatch) {
        firstCard.classList.add("matched");
        secondCard.classList.add("matched");
        matchedPairs++;
        document.getElementById("pairs").textContent = `${matchedPairs} / ${totalPairs}`;
        resetTurn();

        if (matchedPairs === totalPairs) {
            stopTimer();
            const banner = document.getElementById("win-banner");
            const msg = typeof t === "function"
                ? t("memWin").replace("{moves}", moves).replace("{time}", formatTime(seconds))
                : `🎉 Вітаємо! Усі пари знайдено за ${moves} ходів і ${formatTime(seconds)}!`;
            banner.textContent = msg;
            banner.classList.remove("hidden");
        }

    } else {
        lockBoard = true;
        setTimeout(() => {
            firstCard.classList.remove("flipped");
            secondCard.classList.remove("flipped");
            resetTurn();
        }, 700);
    }
}

function resetTurn() {
    firstCard = null;
    secondCard = null;
    lockBoard = false;
}

document.getElementById("new-game-btn").addEventListener("click", initGame);
document.getElementById("level-select").addEventListener("change", initGame);

initGame();
