// ==================== 1. DOM 元素取得 ====================
const sudokuTable = document.querySelector('#sudokuTable');
const playerNameInput = document.querySelector('#playerName');
const displayNameEl = document.querySelector('#displayName');
const totalScoreEl = document.querySelector('#totalScore');
const winCountEl = document.querySelector('#winCount');
const colorInput = document.querySelector('#myColor');
const controlPanel = document.querySelector('.control-panel');
const chartPanel = document.querySelector('.chart-panel');
const resetBtn = document.querySelector('#resetBtn');
const statusMsg = document.querySelector('#statusMsg');

const pachinkoOverlay = document.querySelector('#pachinkoOverlay');
const marqueeText = document.querySelector('#marqueeText');
const closeOverlayBtn = document.querySelector('#closeOverlayBtn');
const chaosContainer = document.querySelector('#chaosContainer');

// ==================== 2. 遊戲狀態與混沌動畫變數 ====================
let totalScore = 0;
let winCount = 0;
let solutionGrid = [];
let targetRow = 0;
let targetCol = 0;
let targetCorrectValue = 0;

let dvdObjects = [];
let chaosAnimationId = null;

// 基準合法數獨模板
const baseSolution = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

// 隨機置換數字演算法
function generateRandomSudoku() {
    let mapping = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let i = mapping.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [mapping[i], mapping[j]] = [mapping[j], mapping[i]];
    }

    solutionGrid = baseSolution.map(row =>
        row.map(val => mapping[val - 1])
    );

    targetRow = Math.floor(Math.random() * 9);
    targetCol = Math.floor(Math.random() * 9);
    targetCorrectValue = solutionGrid[targetRow][targetCol];

    renderBoard();
    statusMsg.textContent = `提示：找出第 ${targetRow + 1} 列、第 ${targetCol + 1} 行的正確數字！`;
    statusMsg.style.color = "#ffaa00";
}

// 渲染棋盤
function renderBoard() {
    sudokuTable.innerHTML = "";

    for (let r = 0; r < 9; r++) {
        let tr = document.createElement('tr');
        for (let c = 0; c < 9; c++) {
            let td = document.createElement('td');

            if (r === targetRow && c === targetCol) {
                let input = document.createElement('input');
                input.type = "text";
                input.maxLength = 1;
                input.className = "sudoku-cell";
                input.id = "targetInput";
                input.autocomplete = "off";

                input.addEventListener('input', (e) => checkAnswer(e.target.value));
                td.appendChild(input);
            } else {
                td.textContent = solutionGrid[r][c];
                td.className = "fixed-cell";
            }
            tr.appendChild(td);
        }
        sudokuTable.appendChild(tr);
    }
}

// 答案檢查
function checkAnswer(val) {
    let parsedVal = parseInt(val, 10);
    if (parsedVal === targetCorrectValue) {
        triggerPachinkoJackpot();
    }
}

// 隨機整數輔助函式
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 啟動混沌特效與 DVD 移動邏輯
function startChaosElements() {
    chaosContainer.innerHTML = "";
    dvdObjects = [];

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    // 1. 隨機生成 1 到 2 個 DVD「你超ㄅㄧㄤˋ」
    const dvdCount = getRandomInt(1, 2);
    for (let i = 0; i < dvdCount; i++) {
        let el = document.createElement('div');
        el.className = "dvd-text";
        el.textContent = "你超ㄅㄧㄤˋ";
        chaosContainer.appendChild(el);

        let x = getRandomInt(50, screenWidth - 300);
        let y = getRandomInt(50, screenHeight - 150);

        let speed = 10;
        let angle = (getRandomInt(0, 3) * 90) + 45;
        let rad = angle * (Math.PI / 180);
        let vx = speed * Math.cos(rad);
        let vy = speed * Math.sin(rad);

        dvdObjects.push({ element: el, x, y, vx, vy });
    }

    // 2. 隨機生成 1 到 2 個「數獨天才」
    const geniusCount = getRandomInt(1, 2);
    for (let i = 0; i < geniusCount; i++) {
        let el = document.createElement('div');
        el.className = "chaos-genius";
        el.textContent = "數獨天才";
        el.style.left = getRandomInt(20, screenWidth - 450) + "px";
        el.style.top = getRandomInt(20, screenHeight - 250) + "px";
        chaosContainer.appendChild(el);
    }

    // 3. 按照 3:3:1 比例隨機產生 1 到 2 個 GIF (fire: 3, banana: 3, medetai: 1)
    const weightedGifs = [
        "fire.gif", "fire.gif", "fire.gif",
        "banana.gif", "banana.gif", "banana.gif",
        "medetai.gif"
    ];

    const gifCount = getRandomInt(1, 2);
    for (let i = 0; i < gifCount; i++) {
        let el = document.createElement('div');
        el.className = "chaos-gif";
        el.style.left = getRandomInt(20, screenWidth - 500) + "px";
        el.style.top = getRandomInt(20, screenHeight - 500) + "px";

        let img = document.createElement('img');
        // 按權重比例隨機抽樣
        img.src = weightedGifs[Math.floor(Math.random() * weightedGifs.length)];
        el.appendChild(img);
        chaosContainer.appendChild(el);
    }

    // 動畫迴圈：中心離開畫面邊界就更改 90 度角繼續移動
    function updateChaos() {
        const w = window.innerWidth;
        const h = window.innerHeight;

        dvdObjects.forEach(obj => {
            obj.x += obj.vx;
            obj.y += obj.vy;

            // 檢查中心點是否超出畫面邊界
            if (obj.x <= 0 || obj.x >= w || obj.y <= 0 || obj.y >= h) {
                let temp = obj.vx;
                obj.vx = -obj.vy;
                obj.vy = temp;

                if (obj.x <= 0) obj.x = 2;
                if (obj.x >= w) obj.x = w - 2;
                if (obj.y <= 0) obj.y = 2;
                if (obj.y >= h) obj.y = h - 2;
            }

            obj.element.style.transform = `translate(${obj.x}px, ${obj.y}px)`;
        });

        chaosAnimationId = requestAnimationFrame(updateChaos);
    }

    updateChaos();
}

// 停止混沌動畫
function stopChaosElements() {
    if (chaosAnimationId) {
        cancelAnimationFrame(chaosAnimationId);
        chaosAnimationId = null;
    }
    chaosContainer.innerHTML = "";
}

// 觸發大當選特效
function triggerPachinkoJackpot() {
    const minScore = 100000000;
    const maxScore = 1000000000000;
    const earnedScore = Math.floor(Math.random() * (maxScore - minScore + 1)) + minScore;

    totalScore += earnedScore;
    winCount++;

    totalScoreEl.textContent = totalScore.toLocaleString();
    winCountEl.textContent = winCount;

    let playerName = playerNameInput.value.trim() || "無名ドパガキ";
    marqueeText.textContent = `🚨🎉 【大當選】 恭喜 ${playerName} 達成極限數獨！獲得狂熱積分 +${earnedScore.toLocaleString()} 分！！ 🎉🚨`;

    pachinkoOverlay.classList.remove('hidden');
    statusMsg.textContent = "🔥 恭喜中獎！ドパガキ大滿足！";
    statusMsg.style.color = "#00ffcc";

    // 啟動混沌特效
    startChaosElements();

    let targetInput = document.querySelector('#targetInput');
    if (targetInput) targetInput.disabled = true;
}

// 事件監聽
closeOverlayBtn.addEventListener('click', () => {
    pachinkoOverlay.classList.add('hidden');
    stopChaosElements();
    generateRandomSudoku();
});

resetBtn.addEventListener('click', () => {
    generateRandomSudoku();
});

playerNameInput.addEventListener('input', () => {
    let name = playerNameInput.value.trim();
    displayNameEl.textContent = name !== "" ? name : "無名ドパガキ";
});

colorInput.addEventListener('input', () => {
    let hex = colorInput.value;
    controlPanel.style.setProperty('--glow-color', hex);
    controlPanel.style.setProperty('--comp-glow-color', hex);
    controlPanel.style.setProperty('--theme-color', hex);
    chartPanel.style.setProperty('--theme-color', hex);
});

// 初始化
window.addEventListener('DOMContentLoaded', () => {
    generateRandomSudoku();
});