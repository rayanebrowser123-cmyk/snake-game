// Game Configuration
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// Game State
let snake = [];
let food = {};
let direction = 'RIGHT';
let nextDirection = 'RIGHT';
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameRunning = false;
let gameLoop;
let gameSpeed = 100;
let isPaused = false;

// DOM Elements
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const overlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMessage = document.getElementById('overlay-message');
const startBtn = document.getElementById('start-btn');

// Initialize
highScoreElement.textContent = highScore;

// Event Listeners
document.addEventListener('keydown', handleKeyPress);
startBtn.addEventListener('click', startGame);

// Mobile touch controls
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});

canvas.addEventListener('touchend', (e) => {
    if (!gameRunning) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;
    
    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0 && direction !== 'LEFT') {
            nextDirection = 'RIGHT';
        } else if (diffX < 0 && direction !== 'RIGHT') {
            nextDirection = 'LEFT';
        }
    } else {
        if (diffY > 0 && direction !== 'UP') {
            nextDirection = 'DOWN';
        } else if (diffY < 0 && direction !== 'DOWN') {
            nextDirection = 'UP';
        }
    }
});

function handleKeyPress(e) {
    if (e.code === 'Space') {
        e.preventDefault();
        if (gameRunning) {
            togglePause();
        }
        return;
    }
    
    if (isPaused) return;
    
    switch(e.key) {
        case 'ArrowUp':
            if (direction !== 'DOWN') nextDirection = 'UP';
            e.preventDefault();
            break;
        case 'ArrowDown':
            if (direction !== 'UP') nextDirection = 'DOWN';
            e.preventDefault();
            break;
        case 'ArrowLeft':
            if (direction !== 'RIGHT') nextDirection = 'LEFT';
            e.preventDefault();
            break;
        case 'ArrowRight':
            if (direction !== 'LEFT') nextDirection = 'RIGHT';
            e.preventDefault();
            break;
    }
}

function setDirection(dir) {
    if (isPaused || !gameRunning) return;
    
    if (dir === 'UP' && direction !== 'DOWN') {
        nextDirection = 'UP';
    } else if (dir === 'DOWN' && direction !== 'UP') {
        nextDirection = 'DOWN';
    } else if (dir === 'LEFT' && direction !== 'RIGHT') {
        nextDirection = 'LEFT';
    } else if (dir === 'RIGHT' && direction !== 'LEFT') {
        nextDirection = 'RIGHT';
    }
}

function startGame() {
    // Reset game state
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    direction = 'RIGHT';
    nextDirection = 'RIGHT';
    score = 0;
    gameSpeed = 100;
    isPaused = false;
    
    updateScore();
    spawnFood();
    
    overlay.classList.add('hidden');
    gameRunning = true;
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, gameSpeed);
}

function update() {
    if (isPaused) return;
    
    direction = nextDirection;
    
    // Calculate new head position
    const head = { x: snake[0].x, y: snake[0].y };
    
    switch(direction) {
        case 'UP': head.y--; break;
        case 'DOWN': head.y++; break;
        case 'LEFT': head.x--; break;
        case 'RIGHT': head.x++; break;
    }
    
    // Check collisions
    if (checkCollision(head)) {
        gameOver();
        return;
    }
    
    snake.unshift(head);
    
    // Check if food eaten
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScore();
        spawnFood();
        
        // Speed up slightly every 50 points
        if (score % 50 === 0 && gameSpeed > 50) {
            gameSpeed -= 5;
            clearInterval(gameLoop);
            gameLoop = setInterval(update, gameSpeed);
        }
    } else {
        snake.pop();
    }
    
    draw();
}

function checkCollision(head) {
    // Wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }
    
    // Self collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    return false;
}

function spawnFood() {
    let validPosition = false;
    
    while (!validPosition) {
        food = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        
        // Make sure food doesn't spawn on snake
        validPosition = true;
        for (let segment of snake) {
            if (food.x === segment.x && food.y === segment.y) {
                validPosition = false;
                break;
            }
        }
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = '#2d3436';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (subtle)
    ctx.strokeStyle = '#353b48';
    ctx.lineWidth = 0.5;
    
    for (let i = 0; i <= tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
    
    // Draw snake
    snake.forEach((segment, index) => {
        // Gradient color from head to tail
        const greenValue = Math.max(100, 200 - index * 10);
        ctx.fillStyle = `rgb(0, ${greenValue}, 100)`;
        
        // Rounded rectangles for snake segments
        const padding = 1;
        const radius = 5;
        const x = segment.x * gridSize + padding;
        const y = segment.y * gridSize + padding;
        const size = gridSize - padding * 2;
        
        roundRect(ctx, x, y, size, size, radius);
        
        // Draw eyes on head
        if (index === 0) {
            ctx.fillStyle = 'white';
            
            // Position eyes based on direction
            let eye1X, eye1Y, eye2X, eye2Y;
            const eyeSize = 4;
            const eyeOffset = 5;
            
            switch(direction) {
                case 'UP':
                    eye1X = x + 4; eye1Y = y + 6;
                    eye2X = x + size - 8; eye2Y = y + 6;
                    break;
                case 'DOWN':
                    eye1X = x + 4; eye1Y = y + size - 10;
                    eye2X = x + size - 8; eye2Y = y + size - 10;
                    break;
                case 'LEFT':
                    eye1X = x + 6; eye1Y = y + 4;
                    eye2X = x + 6; eye2Y = y + size - 8;
                    break;
                case 'RIGHT':
                    eye1X = x + size - 10; eye1Y = y + 4;
                    eye2X = x + size - 10; eye2Y = y + size - 8;
                    break;
            }
            
            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
            ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            
            // Pupils
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, 2, 0, Math.PI * 2);
            ctx.arc(eye2X, eye2Y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    
    // Draw food
    ctx.fillStyle = '#ff6b6b';
    const foodPadding = 2;
    const foodX = food.x * gridSize + foodPadding;
    const foodY = food.y * gridSize + foodPadding;
    const foodSize = gridSize - foodPadding * 2;
    
    // Pulsing animation for food
    const pulse = Math.sin(Date.now() / 200) * 2;
    
    ctx.beginPath();
    ctx.arc(
        foodX + foodSize / 2,
        foodY + foodSize / 2,
        (foodSize / 2) + pulse,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Food shine effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(
        foodX + foodSize / 2 - 3,
        foodY + foodSize / 2 - 3,
        3,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

function updateScore() {
    scoreElement.textContent = score;
    
    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }
}

function togglePause() {
    isPaused = !isPaused;
    
    if (isPaused) {
        overlayTitle.textContent = '⏸️ Paused';
        overlayMessage.textContent = 'Press Space to resume';
        startBtn.textContent = 'Resume';
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
        startBtn.textContent = 'Start Game';
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(gameLoop);
    
    overlayTitle.textContent = '💀 Game Over!';
    overlayMessage.textContent = `Final Score: ${score}`;
    startBtn.textContent = 'Play Again';
    overlay.classList.remove('hidden');
}

// Initial draw
draw();