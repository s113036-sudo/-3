const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextContext = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold');
const holdContext = holdCanvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startButton = document.getElementById('start-button');

// New overlay elements
const pauseOverlay = document.getElementById('pause-overlay');
const gameOverOverlay = document.getElementById('game-over-overlay');
const finalScoreElement = document.getElementById('final-score');
const playAgainButton = document.getElementById('play-again-button');

const COLS = 12;
const ROWS = 20;
const BLOCK_SIZE = 20;
const NEXT_BLOCK_SIZE = 20;

context.scale(BLOCK_SIZE, BLOCK_SIZE);
nextContext.scale(NEXT_BLOCK_SIZE, NEXT_BLOCK_SIZE);
holdContext.scale(NEXT_BLOCK_SIZE, NEXT_BLOCK_SIZE);

const COLORS = [
    null,
    '#FF0D72', // T
    '#0DC2FF', // O
    '#0DFF72', // L
    '#F538FF', // J
    '#FF8E0D', // I
    '#FFE138', // S
    '#3877FF', // Z
    '#8A2BE2', // P (BlueViolet)
    '#DE3163', // U (Cerise)
];

let particles = [];

// --- Particle Effects Functions ---
function createParticle(x, y, color) {
    const size = Math.random() * 0.4 + 0.2;
    const speed = Math.random() * 2.5 + 1;
    const angle = Math.random() * Math.PI * 2;
    const life = Math.random() * 50 + 30;
    return {
        x: x + 0.5, y: y + 0.5,
        vx: Math.cos(angle) * speed / BLOCK_SIZE,
        vy: Math.sin(angle) * speed / BLOCK_SIZE,
        size: size, color: color, life: life, initialLife: life,
    };
}

function explode(x, y, value) {
    const color = COLORS[value];
    const count = 12;
    for (let i = 0; i < count; i++) {
        particles.push(createParticle(x, y, color));
    }
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.015;
        p.life--;
        if (p.life <= 0) {
            particles.splice(i, 1);
        } else {
            context.globalAlpha = p.life / p.initialLife;
            context.fillStyle = p.color;
            context.fillRect(p.x, p.y, p.size, p.size);
            context.globalAlpha = 1.0;
        }
    }
}
// --------------------------------

let arena = createMatrix(COLS, ROWS);
let nextArena = createMatrix(4, 4);

const player = {
    pos: {x: 0, y: 0},
    matrix: null, next: null, score: 0, hold: null, canHold: true,
};

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function createPiece(type) {
    if (type === 'T') return [[0, 0, 0], [1, 1, 1], [0, 1, 0]];
    else if (type === 'O') return [[2, 2], [2, 2]];
    else if (type === 'L') return [[0, 3, 0], [0, 3, 0], [0, 3, 3]];
    else if (type === 'J') return [[0, 4, 0], [0, 4, 0], [4, 4, 0]];
    else if (type === 'I') return [[0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0]];
    else if (type === 'S') return [[0, 6, 6], [6, 6, 0], [0, 0, 0]];
    else if (type === 'Z') return [[7, 7, 0], [0, 7, 7], [0, 0, 0]];
    else if (type === 'P') return [[8, 8], [8, 8], [8, 0]];
    else if (type === 'U') return [[9, 0, 9], [9, 9, 9], [0, 0, 0]];
}

function drawMatrix(matrix, offset, ctx = context) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                ctx.fillStyle = COLORS[value];
                ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(arena, {x: 0, y: 0});
    drawMatrix(player.matrix, player.pos);
}

function drawNext() {
    nextContext.fillStyle = '#000';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    drawMatrix(nextArena, {x:0, y:0}, nextContext);
    if (player.next) {
        const centeredPos = { x: (nextArena[0].length - player.next[0].length) / 2, y: (nextArena.length - player.next.length) / 2 };
        drawMatrix(player.next, centeredPos, nextContext);
    }
}

function drawHold() {
    holdContext.fillStyle = '#000';
    holdContext.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (player.hold) {
        const centeredPos = { x: (nextArena[0].length - player.hold[0].length) / 2, y: (nextArena.length - player.hold.length) / 2 };
        drawMatrix(player.hold, centeredPos, holdContext);
    }
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) matrix.forEach(row => row.reverse());
    else matrix.reverse();
}

async function playerDrop() {
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        player.canHold = true;
        await arenaSweep();
        playerReset();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function playerHold() {
    if (!player.canHold) return;
    player.canHold = false;
    if (player.hold === null) {
        player.hold = player.matrix;
        playerReset();
    } else {
        [player.matrix, player.hold] = [player.hold, player.matrix];
        player.pos.y = 0;
        player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
        if (collide(arena, player)) {
            [player.matrix, player.hold] = [player.hold, player.matrix];
        }
    }
    drawHold();
}

function playerReset() {
    const pieces = 'TJLOSZIPU';
    player.matrix = player.next ? player.next : createPiece(pieces[pieces.length * Math.random() | 0]);
    player.next = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    
    if (collide(arena, player)) {
        gameRunning = false;
        finalScoreElement.innerText = player.score;
        gameOverOverlay.style.display = 'flex';
        return;
    }
    drawNext();
    drawHold();
}

async function arenaSweep() {
    const rowsToClear = [];
    outer: for (let y = arena.length - 1; y >= 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) continue outer;
        }
        rowsToClear.push(y);
    }

    if (rowsToClear.length > 0) {
        rowsToClear.forEach(y => arena[y].forEach((value, x) => { if (value !== 0) explode(x, y, value); }));
        await new Promise(res => setTimeout(res, 100));
        let rowCount = 1;
        rowsToClear.forEach(y => {
            arena.splice(y, 1);
            arena.unshift(new Array(COLS).fill(0));
            player.score += rowCount * 10;
            rowCount *= 2;
        });
        const newLevel = Math.floor(player.score / 50);
        if (newLevel > level) {
            level = newLevel;
            dropInterval = Math.max(150, 1000 - level * 100);
        }
    }
}

function updateScore() {
    scoreElement.innerText = player.score;
}

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let gameRunning = false;
let isPaused = false;
let level = 0;

function update(time = 0) {
    if (isPaused || !gameRunning) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }

    draw();
    updateAndDrawParticles();
    requestAnimationFrame(update);
}

function startGame() {
    gameOverOverlay.style.display = 'none';
    pauseOverlay.style.display = 'none';
    startButton.style.display = 'none';

    arena.forEach(row => row.fill(0));
    player.score = 0;
    level = 0;
    dropInterval = 1000;
    player.hold = null;
    player.canHold = true;
    isPaused = false;
    
    playerReset();
    updateScore();
    
    gameRunning = true;
    lastTime = 0; // Reset time for the new game
    update();
}

document.addEventListener('keydown', event => {
    if (!gameRunning) return;

    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
        isPaused = !isPaused;
        if (isPaused) {
            pauseOverlay.style.display = 'flex';
        } else {
            pauseOverlay.style.display = 'none';
            update(); // Resume game loop
        }
        return;
    }

    if (isPaused) return;

    if (event.key === 'ArrowLeft') playerMove(-1);
    else if (event.key === 'ArrowRight') playerMove(1);
    else if (event.key === 'ArrowDown') playerDrop();
    else if (event.key === 'q' || event.key === 'Q') playerRotate(-1);
    else if (event.key === 'w' || event.key === 'W') playerRotate(1);
    else if (event.key === 'c' || event.key === 'C') playerHold();
});

startButton.addEventListener('click', startGame);
playAgainButton.addEventListener('click', startGame);

// Initial setup
drawNext();
drawHold();
// Removed initial alert