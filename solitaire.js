const SUITS = ["♠", "♣", "♥", "♦"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let stock = [];
let waste = [];
let foundations = [[], [], [], []];
let tableau = [[], [], [], [], [], [], []];
let selected = null; // { source: 'waste' | 'tableau', col, index }
let history = [];
let hintState = null; // { from: ..., to: ..., text: ... }
let dragPayload = null;
let autoTimer = null;

function isRed(suit) {
    return suit === "♥" || suit === "♦";
}

function cloneState() {
    return JSON.stringify({ stock, waste, foundations, tableau });
}

function saveHistory() {
    history.push(cloneState());
    if (history.length > 100) history.shift();
}

function clearHint() {
    hintState = null;
    const hb = document.getElementById("hint-banner");
    if (hb) {
        hb.textContent = "";
        hb.classList.add("hidden");
    }
}

function showHintText(text) {
    const hb = document.getElementById("hint-banner");
    if (hb) {
        hb.textContent = text;
        hb.classList.remove("hidden");
    }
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
    if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
    }
    const deck = createDeck();
    stock = [];
    waste = [];
    foundations = [[], [], [], []];
    tableau = [[], [], [], [], [], [], []];
    selected = null;
    history = [];
    clearHint();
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

function undoMove() {
    if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
    }
    if (history.length === 0) return;
    const prev = JSON.parse(history.pop());
    stock = prev.stock;
    waste = prev.waste;
    foundations = prev.foundations;
    tableau = prev.tableau;
    selected = null;
    clearHint();
    document.getElementById("win-banner").classList.add("hidden");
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
        if (autoTimer) {
            clearInterval(autoTimer);
            autoTimer = null;
        }
        document.getElementById("win-banner").classList.remove("hidden");
        clearHint();
        return true;
    }
    return false;
}

function canAutoComplete() {
    if (stock.length > 0 || waste.length > 0) return false;
    const total = foundations.reduce((sum, p) => sum + p.length, 0);
    if (total === 52) return false;
    return tableau.every((pile) => pile.every((c) => c.faceUp));
}

function runAutoCompleteStep() {
    for (let col = 0; col < 7; col++) {
        const pile = tableau[col];
        if (pile.length === 0) continue;
        const card = pile[pile.length - 1];
        for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(card, f)) {
                saveHistory();
                pile.pop();
                foundations[f].push(card);
                selected = null;
                clearHint();
                render();
                checkWin();
                return true;
            }
        }
    }
    return false;
}

function startAutoComplete() {
    if (autoTimer) return;
    autoTimer = setInterval(() => {
        const moved = runAutoCompleteStep();
        if (!moved) {
            clearInterval(autoTimer);
            autoTimer = null;
        }
    }, 180);
}

function tryAutoFoundation(source, col, idx) {
    const pile = source === "waste" ? waste : tableau[col];
    if (idx !== pile.length - 1) return false;
    const card = pile[idx];
    for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(card, f)) {
            saveHistory();
            pile.pop();
            foundations[f].push(card);
            if (source === "tableau") flipTop(col);
            selected = null;
            clearHint();
            render();
            checkWin();
            return true;
        }
    }
    return false;
}

function moveFromToFoundation(src, fIdx) {
    if (!src) return false;
    const pile = src.source === "waste" ? waste : tableau[src.col];
    if (src.index !== pile.length - 1) return false;
    const card = pile[src.index];
    if (canMoveToFoundation(card, fIdx)) {
        saveHistory();
        pile.pop();
        foundations[fIdx].push(card);
        if (src.source === "tableau") flipTop(src.col);
        selected = null;
        clearHint();
        render();
        checkWin();
        return true;
    }
    return false;
}

function moveFromToTableau(src, targetCol) {
    if (!src) return false;
    if (src.source === "tableau" && src.col === targetCol) return false;
    const srcPile = src.source === "waste" ? waste : tableau[src.col];
    const moving = srcPile.slice(src.index);
    if (moving.length === 0) return false;

    if (canMoveToTableau(moving[0], targetCol)) {
        saveHistory();
        srcPile.splice(src.index, moving.length);
        tableau[targetCol].push(...moving);
        if (src.source === "tableau") flipTop(src.col);
        selected = null;
        clearHint();
        render();
        return true;
    }
    return false;
}

function findHint() {
    // 1. Хід у фундамент з відбою
    if (waste.length > 0) {
        const card = waste[waste.length - 1];
        for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(card, f)) {
                return {
                    from: { source: "waste", col: -1, index: waste.length - 1 },
                    to: { type: "foundation", index: f },
                    text: `💡 Підказка: перенеси ${card.rank}${card.suit} у верхній будиночок ${SUITS[f]}`
                };
            }
        }
    }

    // 2. Хід у фундамент зі стовпчиків
    for (let col = 0; col < 7; col++) {
        const pile = tableau[col];
        if (pile.length === 0) continue;
        const card = pile[pile.length - 1];
        for (let f = 0; f < 4; f++) {
            if (canMoveToFoundation(card, f)) {
                return {
                    from: { source: "tableau", col, index: pile.length - 1 },
                    to: { type: "foundation", index: f },
                    text: `💡 Підказка: перенеси ${card.rank}${card.suit} у верхній будиночок ${SUITS[f]}`
                };
            }
        }
    }

    // 3. Хід зі стовпчика на інший стовпчик (щоб відкрити закриту карту або звільнити місце)
    for (let col = 0; col < 7; col++) {
        const pile = tableau[col];
        const firstUpIdx = pile.findIndex((c) => c.faceUp);
        if (firstUpIdx === -1) continue;
        const card = pile[firstUpIdx];
        for (let target = 0; target < 7; target++) {
            if (target === col) continue;
            if (tableau[target].length === 0 && firstUpIdx === 0) continue; // не перекидаємо короля з порожнього на порожнє
            if (canMoveToTableau(card, target)) {
                const targetLabel = tableau[target].length === 0
                    ? `порожній стовпчик ${target + 1}`
                    : `${tableau[target][tableau[target].length - 1].rank}${tableau[target][tableau[target].length - 1].suit}`;
                return {
                    from: { source: "tableau", col, index: firstUpIdx },
                    to: { type: "tableau", index: target },
                    text: `💡 Підказка: перенеси ${card.rank}${card.suit} на ${targetLabel}`
                };
            }
        }
    }

    // 4. Хід з відбою на стовпчик
    if (waste.length > 0) {
        const card = waste[waste.length - 1];
        for (let target = 0; target < 7; target++) {
            if (canMoveToTableau(card, target)) {
                const targetLabel = tableau[target].length === 0
                    ? `порожній стовпчик ${target + 1}`
                    : `${tableau[target][tableau[target].length - 1].rank}${tableau[target][tableau[target].length - 1].suit}`;
                return {
                    from: { source: "waste", col: -1, index: waste.length - 1 },
                    to: { type: "tableau", index: target },
                    text: `💡 Підказка: поклади ${card.rank}${card.suit} на ${targetLabel}`
                };
            }
        }
    }

    if (stock.length > 0 || waste.length > 0) {
        return {
            from: null,
            to: { type: "stock" },
            text: "💡 Ходів на столі немає — натисни на синю колоду зліва вгорі!"
        };
    }

    return {
        from: null,
        to: null,
        text: "💡 Доступних ходів більше немає. Спробуй «Назад» або почни «Нову гру»."
    };
}

function makeCardEl(card, isSelected = false, isHintSource = false, isHintTarget = false) {
    const div = document.createElement("div");
    if (!card.faceUp) {
        div.className = "sol-card back";
        return div;
    }
    const classes = ["sol-card", card.red ? "red" : "black"];
    if (isSelected) classes.push("selected");
    if (isHintSource) classes.push("hint-source");
    if (isHintTarget) classes.push("hint-target");
    div.className = classes.join(" ");
    div.innerHTML = `
        <div class="sol-corner">${card.rank}${card.suit}</div>
        <div class="sol-suit">${card.suit}</div>
    `;
    return div;
}

function attachDragEvents(el, payload) {
    el.draggable = true;
    el.addEventListener("dragstart", (e) => {
        dragPayload = payload;
        selected = payload;
        el.classList.add("dragging");
        e.dataTransfer.setData("text/plain", JSON.stringify(payload));
        e.dataTransfer.effectAllowed = "move";
    });
    el.addEventListener("dragend", () => {
        el.classList.remove("dragging");
        dragPayload = null;
    });
}

function render() {
    document.getElementById("undo-btn").disabled = history.length === 0;
    document.getElementById("auto-btn").classList.toggle("hidden", !canAutoComplete());

    // Колода (stock)
    const stockEl = document.getElementById("stock");
    stockEl.innerHTML = "";
    stockEl.classList.toggle("hint-target", Boolean(hintState && hintState.to && hintState.to.type === "stock"));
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
        const isHintSrc = hintState && hintState.from && hintState.from.source === "waste" && hintState.from.index === idx;
        const el = makeCardEl(waste[idx], isSel, isHintSrc, false);

        attachDragEvents(el, { source: "waste", col: -1, index: idx });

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
        const isHintDst = hintState && hintState.to && hintState.to.type === "foundation" && hintState.to.index === fIdx;
        el.classList.toggle("hint-target", Boolean(isHintDst));

        const pile = foundations[fIdx];
        if (pile.length > 0) {
            el.appendChild(makeCardEl(pile[pile.length - 1]));
        } else {
            el.textContent = SUITS[fIdx];
        }

        el.onclick = () => {
            if (!moveFromToFoundation(selected, fIdx)) {
                selected = null;
                render();
            }
        };
        el.ondragover = (e) => e.preventDefault();
        el.ondrop = (e) => {
            e.preventDefault();
            if (dragPayload) moveFromToFoundation(dragPayload, fIdx);
        };
    });

    // 7 стовпчиків (tableau)
    const tabEl = document.getElementById("tableau");
    tabEl.innerHTML = "";
    tableau.forEach((pile, col) => {
        const colEl = document.createElement("div");
        colEl.className = "tableau-col";
        const isColHintDst = hintState && hintState.to && hintState.to.type === "tableau" && hintState.to.index === col && pile.length === 0;
        if (isColHintDst) colEl.classList.add("hint-target");

        colEl.onclick = () => {
            if (selected) {
                if (!moveFromToTableau(selected, col)) {
                    selected = null;
                    render();
                }
            }
        };
        colEl.ondragover = (e) => e.preventDefault();
        colEl.ondrop = (e) => {
            e.preventDefault();
            if (dragPayload) moveFromToTableau(dragPayload, col);
        };

        pile.forEach((card, idx) => {
            const isSel = selected && selected.source === "tableau" && selected.col === col && idx >= selected.index;
            const isHintSrc = hintState && hintState.from && hintState.from.source === "tableau" && hintState.from.col === col && idx >= hintState.from.index;
            const isHintDst = hintState && hintState.to && hintState.to.type === "tableau" && hintState.to.index === col && idx === pile.length - 1;
            const cardEl = makeCardEl(card, isSel, isHintSrc, isHintDst);
            cardEl.style.top = `${idx * 24}px`;

            if (card.faceUp) {
                attachDragEvents(cardEl, { source: "tableau", col, index: idx });

                cardEl.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (!selected) {
                        selected = { source: "tableau", col, index: idx };
                        render();
                    } else if (selected.source === "tableau" && selected.col === col && selected.index === idx) {
                        selected = null;
                        render();
                    } else if (!moveFromToTableau(selected, col)) {
                        selected = { source: "tableau", col, index: idx };
                        render();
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
    if (stock.length === 0 && waste.length === 0) return;
    saveHistory();
    selected = null;
    clearHint();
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

document.getElementById("undo-btn").addEventListener("click", undoMove);

document.getElementById("hint-btn").addEventListener("click", () => {
    hintState = findHint();
    showHintText(hintState.text);
    render();
});

document.getElementById("auto-btn").addEventListener("click", startAutoComplete);
document.getElementById("new-game-btn").addEventListener("click", startNewGame);

startNewGame();
