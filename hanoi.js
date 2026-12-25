let pegs = [[], [], []];
let diskCount = 4;
let selectedPeg = null;
let moves = 0;

function initGame() {
    diskCount = Number(document.getElementById("disk-select").value);
    pegs = [[], [], []];
    for (let i = diskCount; i >= 1; i--) {
        pegs[0].push(i);
    }
    selectedPeg = null;
    moves = 0;

    document.getElementById("moves").textContent = "0";
    document.getElementById("min-moves").textContent = String(Math.pow(2, diskCount) - 1);

    const banner = document.getElementById("win-banner");
    banner.classList.add("hidden");
    banner.textContent = "";

    render();
}

function handlePegClick(pegIdx) {
    if (selectedPeg === null) {
        if (pegs[pegIdx].length === 0) return;
        selectedPeg = pegIdx;
        render();
        return;
    }

    if (selectedPeg === pegIdx) {
        selectedPeg = null;
        render();
        return;
    }

    const fromStack = pegs[selectedPeg];
    const toStack = pegs[pegIdx];
    const movingDisk = fromStack[fromStack.length - 1];
    const topTarget = toStack[toStack.length - 1];

    if (toStack.length === 0 || movingDisk < topTarget) {
        toStack.push(fromStack.pop());
        moves++;
        document.getElementById("moves").textContent = moves;
        selectedPeg = null;
        render();
        checkWin();
    } else {
        // Неможливо покласти більший диск на менший — просто перемикаємо вибір на цей стержень
        selectedPeg = pegIdx;
        render();
    }
}

function checkWin() {
    if (pegs[2].length === diskCount) {
        const min = Math.pow(2, diskCount) - 1;
        const banner = document.getElementById("win-banner");
        if (moves === min) {
            banner.textContent = typeof t === "function"
                ? t("hanoiWinPerfect").replace("{moves}", moves)
                : `🎉 Ідеальна перемога! Вежу зібрано за мінімальні ${moves} ходів!`;
        } else {
            banner.textContent = typeof t === "function"
                ? t("hanoiWin").replace("{moves}", moves).replace("{min}", min)
                : `🎉 Вітаємо! Вежу перенесено за ${moves} ходів (мінімум: ${min}).`;
        }
        banner.classList.remove("hidden");
    }
}


function render() {
    document.querySelectorAll(".peg-container").forEach((el, idx) => {
        el.classList.toggle("selected-peg", selectedPeg === idx);
    });

    for (let p = 0; p < 3; p++) {
        const stackEl = document.getElementById(`peg-${p}`);
        stackEl.innerHTML = "";
        const stack = pegs[p];
        stack.forEach((diskSize, i) => {
            const disk = document.createElement("div");
            disk.className = `disk d-${diskSize}`;
            const widthPercent = 28 + (diskSize / diskCount) * 64;
            disk.style.width = `${widthPercent}%`;
            if (selectedPeg === p && i === stack.length - 1) {
                disk.classList.add("lifted");
            }
            stackEl.appendChild(disk);
        });
    }
}

document.querySelectorAll(".peg-container").forEach((el) => {
    el.addEventListener("click", () => handlePegClick(Number(el.dataset.peg)));
});

document.getElementById("disk-select").addEventListener("change", initGame);
document.getElementById("new-game-btn").addEventListener("click", initGame);

initGame();
