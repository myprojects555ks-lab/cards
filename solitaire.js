const SUITS = ["♠", "♣", "♥", "♦"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let stock = [];
let waste = [];
let foundations = [[], [], [], []];
let tableau = [[], [], [], [], [], [], []];
let selected = null; // { source: 'waste' | 'tableau', col, index }

function isRed(suit) {
    return suit === "♥" || suit === "♦";
}

function createDeck() {
    const deck = [];
    for (const suit of SUITS) {
        RANKS.forEach((rank, i) => {
            deck.push({
                id: `${rank}${suit}`,
                rank,
                suit,
                value: i + 1, // A=1 ... K=13
                red: isRed(suit),
                faceUp: false
            });
        });
    }
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

function startNewGame() {
    const deck = createDeck();
    stock = [];
    waste = [];
    foundations = [[], [], [], []];
    tableau = [[], [], [], [], [], [], []];
    selected = null;
    document.getElementById("win-banner").classList.add("hidden");

    for (let col = 0; col < 7; col++) {
        for (let row = 0; row <= col; row++) {
            const card = deck.pop();
            card.faceUp = (row === col);
            tableau[col].push(card);
        }
    }
    stock = deck;
    render();
}

function canMoveToFoundation(card, fIdx) {
    const pile = foundations[fIdx];
    const suit = SUITS[fIdx];
    if (card.suit !== suit) return false;
    if (pile.length === 0) return card.value === 1;
    return pile[pile.length - 1].value + 1 === card.value;
}

function canMoveToTableau(card, col) {
    const pile = tableau[col];
    if (pile.length === 0) return card.value === 13; // на порожнє місце — лише Король
    const top = pile[pile.length - 1];
    return top.faceUp && top.red !== card.red && top.value === card.value + 1;
}

function flipTop(col) {
    const pile = tableau[col];
    if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
        pile[pile.length - 1].faceUp = true;
    }
}

function checkWin() {
    const total = foundations.reduce((sum, p) => sum + p.length, 0);
    if (total === 52) {
        document.getElementById("win-banner").classList.remove("hidden");
    }
}

function tryAutoFoundation(source, col, idx) {
    const pile = source === "waste" ? waste : tableau[col];
    if (idx !== pile.length - 1) return false;
    const card = pile[idx];
    for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(card, f)) {
            pile.pop();
            foundations[f].push(card);
            if (source === "tableau") flipTop(col);
            selected = null;
            render();
            checkWin();
            return true;
        }
    }
    return false;
}

function moveSelectedToFoundation(fIdx) {
    if (!selected) return;
    const pile = selected.source === "waste" ? waste : tableau[selected.col];
    if (selected.index !== pile.length - 1) {
        selected = null;
        render();
        return;
    }
    const card = pile[selected.index];
    if (canMoveToFoundation(card, fIdx)) {
        pile.pop();
        foundations[fIdx].push(card);
        if (selected.source === "tableau") flipTop(selected.col);
        checkWin();
    }
    selected = null;
    render();
}

function moveSelectedToTableau(targetCol) {
    if (!selected) return;
    const srcPile = selected.source === "waste" ? waste : tableau[selected.col];
    const moving = srcPile.slice(selected.index);
    if (moving.length === 0) return;

    if (canMoveToTableau(moving[0], targetCol)) {
        srcPile.splice(selected.index, moving.length);
        tableau[targetCol].push(...moving);
        if (selected.source === "tableau") flipTop(selected.col);
    }
    selected = null;
    render();
}

function makeCardEl(card, isSelected = false) {
    const div = document.createElement("div");
    if (!card.faceUp) {
        div.className = "sol-card back";
        return div;
    }
    div.className = `sol-card ${card.red ? "red" : "black"} ${isSelected ? "selected" : ""}`;
    div.innerHTML = `
        <div class="sol-corner">${card.rank}${card.suit}</div>
        <div class="sol-suit">${card.suit}</div>
    `;
    return div;
}

function render() {
    // Колода (stock)
    const stockEl = document.getElementById("stock");
    stockEl.innerHTML = "";
    if (stock.length > 0) {
        const back = document.createElement("div");
        back.className = "sol-card back";
        stockEl.appendChild(back);
    } else {
        stockEl.textContent = "↻";
    }

    // Відкрита карта (waste)
    const wasteEl = document.getElementById("waste");
    wasteEl.innerHTML = "";
    if (waste.length > 0) {
        const idx = waste.length - 1;
        const isSel = selected && selected.source === "waste" && selected.index === idx;
        const el = makeCardEl(waste[idx], isSel);
        el.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isSel) selected = null;
            else selected = { source: "waste", col: -1, index: idx };
            render();
        });
        el.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            tryAutoFoundation("waste", -1, idx);
        });
        wasteEl.appendChild(el);
    }

    // Фундаменти
    const foundEls = document.querySelectorAll(".foundation");
    foundEls.forEach((el, fIdx) => {
        el.innerHTML = "";
        const pile = foundations[fIdx];
        if (pile.length > 0) {
            el.appendChild(makeCardEl(pile[pile.length - 1]));
        } else {
            el.textContent = SUITS[fIdx];
        }
        el.onclick = () => moveSelectedToFoundation(fIdx);
    });

    // 7 стовпчиків (tableau)
    const tabEl = document.getElementById("tableau");
    tabEl.innerHTML = "";
    tableau.forEach((pile, col) => {
        const colEl = document.createElement("div");
        colEl.className = "tableau-col";
        colEl.onclick = () => {
            if (selected) moveSelectedToTableau(col);
        };

        pile.forEach((card, idx) => {
            const isSel = selected && selected.source === "tableau" && selected.col === col && idx >= selected.index;
            const cardEl = makeCardEl(card, isSel);
            cardEl.style.top = `${idx * 24}px`;

            if (card.faceUp) {
                cardEl.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (!selected) {
                        selected = { source: "tableau", col, index: idx };
                        render();
                    } else if (selected.source === "tableau" && selected.col === col && selected.index === idx) {
                        selected = null;
                        render();
                    } else {
                        moveSelectedToTableau(col);
                    }
                });
                cardEl.addEventListener("dblclick", (e) => {
                    e.stopPropagation();
                    tryAutoFoundation("tableau", col, idx);
                });
            }
            colEl.appendChild(cardEl);
        });

        tabEl.appendChild(colEl);
    });
}

document.getElementById("stock").addEventListener("click", () => {
    selected = null;
    if (stock.length > 0) {
        const card = stock.pop();
        card.faceUp = true;
        waste.push(card);
    } else {
        while (waste.length > 0) {
            const card = waste.pop();
            card.faceUp = false;
            stock.push(card);
        }
    }
    render();
});

document.getElementById("new-game-btn").addEventListener("click", startNewGame);

startNewGame();
