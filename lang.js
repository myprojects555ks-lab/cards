const TRANSLATIONS = {
    uk: {
        // Меню
        menuTitle: "Картковий клуб",
        menuSub: "Обери гру, у яку хочеш зіграти",
        backToMenu: "← В меню",
        newGame: "Нова гра",
        undo: "↩ Назад",
        hint: "💡 Підказка",
        autoComplete: "⚡ Автозбір",
        moves: "Ходів",
        time: "Час",
        score: "Рахунок",
        best: "Рекорд",

        // Назви та описи в меню
        durakTitle: "Класичний Дурень",
        durakDesc: "36 карт • 2–6 гравців • гра через QR-код з телефонами",
        solTitle: "Пасьянс (Косинка)",
        solDesc: "52 карти • 1 гравець • класична розкладка на ПК або телефоні",
        pegTitle: "Солітер з кульками",
        pegDesc: "32 кульки • 1 гравець • класична дерев'яна головоломка",
        g2048Title: "2048",
        g2048Desc: "1 гравець • об'єднуй плитки стрілками або свайпами",
        memTitle: "Знайди пару",
        memDesc: "1 гравець • тренуй пам'ять, відкриваючи однакові картки",
        hanoiTitle: "Ханойська вежа",
        hanoiDesc: "1 гравець • перенеси всі диски на правий стержень",
        msTitle: "Сапер",
        msDesc: "1 гравець • відкрий усі безпечні клітинки й не підірвися",

        // Заголовки та підписи в іграх
        g2048Hint: "Керуй стрілками на клавіатурі або свайпами на телефоні",
        pegLeft: "Залишилось кульок:",
        memFound: "Знайдено",
        hanoiMin: "Мінімум",
        hanoiHint: "Перенеси всю вежу на правий стержень. Більший диск не можна класти на менший.",
        msMines: "Міни",
        msLives: "Життя",
        msDig: "⛏️ Копати",
        msFlag: "🚩 Прапорець",
        msHint: "На ПК: лівий клік — відкрити, правий — прапорець. На телефоні користуйся перемикачем режиму.",
        msMineHit: "💥 Ой, міна! Залишилось життів:",
        msGameOver: "💥 Game Over! Відкрито 3 міни. Спробуйте ще раз.",
        msWin: "🎉 Перемога! Поле очищено за",
        durakStart: "Почати гру",
        durakReset: "Оновити / Нова кімната",
        durakJoinTitle: "Вхід у Дурень",
        durakJoinBtn: "Увійти",
        durakTake: "Беру",
        durakBito: "Бита",
        durakOnTable: "На столі",
        durakRoom: "Кімната:",
        durakWaiting: "Очікування гравців (2–6). Скануй QR-код телефоном!",
        durakCardsWord: "карт",
        durakNamePlaceholder: "Твоє ім'я",
        durakDeckLabel: "Колода:",
        
        memWin: "🎉 Вітаємо! Усі пари знайдено за {moves} ходів і {time}!",
        hanoiWinPerfect: "🎉 Ідеальна перемога! Вежу зібрано за мінімальні {moves} ходів!",
        hanoiWin: "🎉 Вітаємо! Вежу перенесено за {moves} ходів (мінімум: {min}).",
        g2048Win: "🎉 Вітаємо! Зібрано 2048! Можна продовжити гру далі.",
        g2048Over: "Ходів більше немає! Спробуйте «Нова гра».",
        solWin: "🎉 Вітаємо! Пасьянс складено!",
              
        bsTitle: "Морський бій",
        bsDesc: "2 гравці • гра через QR-код на телефонах",
        bsWaitPlayers: "Очікування гравців",
        bsWaitReady: "Розстановка кораблів",
        bsTurn: "Хід",
        bsReady: "Готово",
        bsPlacing: "Розставляє кораблі...",
        bsWinner: "Переможець",
        bsRoomFull: "Кімната заповнена (2/2)!",
        bsRotateH: "Горизонтально",
        bsRotateV: "Вертикально",
        bsWaitOpponent: "Очікуємо готовність суперника...",
        bsYourTurn: "Твій хід",
        bsEnemyTurn: "Хід суперника",
        bsMyField: "Моє поле",
        bsWinMsg: "🎉 Перемога! Усі кораблі суперника потоплено!",
        bsLoseMsg: "💥 Поразка! Увесь флот потоплено."

    },
    ru: {
        menuTitle: "Карточный клуб",
        menuSub: "Выбери игру, в которую хочешь сыграть",
        backToMenu: "← В меню",
        newGame: "Новая игра",
        undo: "↩ Назад",
        hint: "💡 Подсказка",
        autoComplete: "⚡ Автосбор",
        moves: "Ходов",
        time: "Время",
        score: "Счёт",
        best: "Рекорд",

        durakTitle: "Классический Дурак",
        durakDesc: "36 карт • 2–6 игроков • игра через QR-код с телефонами",
        solTitle: "Пасьянс (Косынка)",
        solDesc: "52 карты • 1 игрок • классический расклад на ПК или телефоне",
        pegTitle: "Солитёр с шариками",
        pegDesc: "32 шарика • 1 игрок • классическая деревянная головоломка",
        g2048Title: "2048",
        g2048Desc: "1 игрок • объединяй плитки стрелками или свайпами",
        memTitle: "Найди пару",
        memDesc: "1 игрок • тренируй память, открывая одинаковые карточки",
        hanoiTitle: "Ханойская башня",
        hanoiDesc: "1 игрок • перенеси все диски на правый стержень",
        msTitle: "Сапёр",
        msDesc: "1 игрок • открой все безопасные клетки и не подорвись",

        g2048Hint: "Управляй стрелками на клавиатуре или свайпами на телефоне",
        pegLeft: "Осталось шариков:",
        memFound: "Найдено",
        hanoiMin: "Минимум",
        hanoiHint: "Перенеси всю башню на правый стержень. Больший диск нельзя класть на меньший.",
        msMines: "Мины",
        msLives: "Жизни",
        msDig: "⛏️ Копать",
        msFlag: "🚩 Флажок",
        msHint: "На ПК: левый клик — открыть, правый — флажок. На телефоне используй переключатель режима.",
        msMineHit: "💥 Ой, мина! Осталось жизней:",
        msGameOver: "💥 Game Over! Открыто 3 мины. Попробуйте ещё раз.",
        msWin: "🎉 Победа! Поле очищено за",
        durakStart: "Начать игру",
        durakReset: "Обновить / Новая комната",
        durakJoinTitle: "Вход в Дурак",
        durakJoinBtn: "Войти",
        durakTake: "Беру",
        durakBito: "Бита",
        durakOnTable: "На столе",
        durakRoom: "Комната:",
        durakWaiting: "Ожидание игроков (2–6). Сканируй QR-код телефоном!",
        durakCardsWord: "карт",
        durakNamePlaceholder: "Твоё имя",
        durakDeckLabel: "Колода:",
        memWin: "🎉 Поздравляем! Все пары найдены за {moves} ходов и {time}!",
        hanoiWinPerfect: "🎉 Идеальная победа! Башня собрана за минимальные {moves} ходов!",
        hanoiWin: "🎉 Поздравляем! Башня перенесена за {moves} ходов (минимум: {min}).",
        g2048Win: "🎉 Поздравляем! Собрано 2048! Можно продолжить игру дальше.",
        g2048Over: "Ходов больше нет! Попробуйте «Новая игра».",
        solWin: "🎉 Поздравляем! Пасьянс сложен!",

        bsTitle: "Морской бой",
        bsDesc: "2 игрока • игра через QR-код на телефонах",
        bsWaitPlayers: "Ожидание игроков",
        bsWaitReady: "Расстановка кораблей",
        bsTurn: "Ход",
        bsReady: "Готово",
        bsPlacing: "Расставляет корабли...",
        bsWinner: "Победитель",
        bsRoomFull: "Комната заполнена (2/2)!",
        bsRotateH: "Горизонтально",
        bsRotateV: "Вертикально",
        bsWaitOpponent: "Ожидаем готовность соперника...",
        bsYourTurn: "Твой ход",
        bsEnemyTurn: "Ход соперника",
        bsMyField: "Моё поле",
        bsWinMsg: "🎉 Победа! Все корабли соперника потоплены!",
        bsLoseMsg: "💥 Поражение! Весь флот потоплен."
    },
    en: {
        menuTitle: "Card Club",
        menuSub: "Choose a game you want to play",
        backToMenu: "← Menu",
        newGame: "New Game",
        undo: "↩ Undo",
        hint: "💡 Hint",
        autoComplete: "⚡ Auto-finish",
        moves: "Moves",
        time: "Time",
        score: "Score",
        best: "Best",

        durakTitle: "Classic Durak",
        durakDesc: "36 cards • 2–6 players • play via QR code with phones",
        solTitle: "Solitaire (Klondike)",
        solDesc: "52 cards • 1 player • classic layout on PC or mobile",
        pegTitle: "Peg Solitaire",
        pegDesc: "32 marbles • 1 player • classic wooden puzzle",
        g2048Title: "2048",
        g2048Desc: "1 player • merge tiles with arrows or swipes",
        memTitle: "Memory Match",
        memDesc: "1 player • train your memory by matching pairs",
        hanoiTitle: "Tower of Hanoi",
        hanoiDesc: "1 player • move all disks to the right rod",
        msTitle: "Minesweeper",
        msDesc: "1 player • clear all safe tiles without hitting a mine",

        g2048Hint: "Use arrow keys on desktop or swipe on mobile",
        pegLeft: "Marbles left:",
        memFound: "Matched",
        hanoiMin: "Minimum",
        hanoiHint: "Move the entire tower to the right rod. Larger disks cannot be placed on smaller ones.",
        msMines: "Mines",
        msLives: "Lives",
        msDig: "⛏️ Dig",
        msFlag: "🚩 Flag",
        msHint: "PC: left click to open, right click to flag. Mobile: use the mode toggle button.",
        msMineHit: "💥 Oops, a mine! Lives left:",
        msGameOver: "💥 Game Over! You hit 3 mines. Try again.",
        msWin: "🎉 Victory! Board cleared in",
        durakStart: "Start Game",
        durakReset: "Reset / New Room",
        durakJoinTitle: "Join Durak",
        durakJoinBtn: "Join",
        durakTake: "Take",
        durakBito: "Pass / Done",
        durakOnTable: "On the table",
        durakRoom: "Room:",
        durakWaiting: "Waiting for players (2–6). Scan the QR code with your phone!",
        durakCardsWord: "cards",
        durakNamePlaceholder: "Your name",
        durakDeckLabel: "Deck:",
        
        memWin: "🎉 Congratulations! All pairs matched in {moves} moves and {time}!",
        hanoiWinPerfect: "🎉 Perfect victory! Tower solved in the minimum {moves} moves!",
        hanoiWin: "🎉 Congratulations! Tower moved in {moves} moves (minimum: {min}).",
        g2048Win: "🎉 Congratulations! You reached 2048! You can keep playing.",
        g2048Over: "No more moves! Try New Game.",
        solWin: "🎉 Congratulations! Solitaire solved!",

        bsTitle: "Battleship",
        bsDesc: "2 players • play via QR code on phones",
        bsWaitPlayers: "Waiting for players",
        bsWaitReady: "Placing ships",
        bsTurn: "Turn",
        bsReady: "Ready",
        bsPlacing: "Placing ships...",
        bsWinner: "Winner",
        bsRoomFull: "Room is full (2/2)!",
        bsRotateH: "Horizontal",
        bsRotateV: "Vertical",
        bsWaitOpponent: "Waiting for opponent...",
        bsYourTurn: "Your turn",
        bsEnemyTurn: "Opponent's turn",
        bsMyField: "My field",
        bsWinMsg: "🎉 Victory! All enemy ships sunk!",
        bsLoseMsg: "💥 Defeat! Your fleet was sunk."

    }
};

let currentLang = localStorage.getItem("portal_lang") || "uk";

function t(key) {
    return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) || TRANSLATIONS.uk[key] || key;
}

function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.dataset.i18n;
        el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        const key = el.dataset.i18nPlaceholder;
        el.placeholder = t(key);
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.lang === currentLang);
    });
}

function setLanguage(lang) {
    if (!TRANSLATIONS[lang]) return;
    currentLang = lang;
    localStorage.setItem("portal_lang", lang);
    applyTranslations();
}

function injectLangSwitcher() {
    if (document.getElementById("lang-switcher")) return;
    const bar = document.createElement("div");
    bar.id = "lang-switcher";
    bar.style.cssText = "position:fixed;top:12px;right:12px;z-index:999;display:flex;gap:4px;background:rgba(15,23,42,0.75);padding:4px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(6px);";

    ["uk", "ru", "en"].forEach((code) => {
        const btn = document.createElement("button");
        btn.className = "lang-btn";
        btn.dataset.lang = code;
        btn.textContent = code.toUpperCase();
        btn.style.cssText = "border:none;background:transparent;color:#e2e8f0;font-size:12px;font-weight:700;padding:5px 8px;border-radius:7px;cursor:pointer;";
        btn.addEventListener("click", () => setLanguage(code));
        bar.appendChild(btn);
    });

    const style = document.createElement("style");
    style.textContent = ".lang-btn.active { background:#facc15 !important; color:#111827 !important; }";
    document.head.appendChild(style);
    document.body.appendChild(bar);
}

document.addEventListener("DOMContentLoaded", () => {
    injectLangSwitcher();
    applyTranslations();
});
