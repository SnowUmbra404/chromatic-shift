const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 600;

const COLORS = {
    RED: '#ff4757',
    GREEN: '#2ed573',
    BLUE: '#1e90ff',
    BACKGROUND: '#111'
};

const PLAYER_SIZE = 30;
const GRAVITY = 0.5;
const JUMP_FORCE = -12;
const MOVE_SPEED = 6;
const PLATFORM_HEIGHT = 20;
const MIN_PLATFORM_WIDTH = 80;
const MAX_PLATFORM_WIDTH = 200;

let player, platforms, score, shifts, gameOver, gameStarted, keys, lastTime, particles, highScore, stars;

function init() {
    player = {
        x: 100,
        y: canvas.height - 100,
        width: PLAYER_SIZE,
        height: PLAYER_SIZE,
        color: COLORS.RED,
        velocityX: 0,
        velocityY: 0,
        isJumping: false,
        onPlatform: false
    };
    
    platforms = [];
    particles = [];
    stars = [];
    score = 0;
    shifts = 3;
    gameOver = false;
    gameStarted = false;
    keys = {};
    lastTime = 0;
    
    // Initialize stars
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 0.5 + 0.1
        });
    }
    
    // Load high score from localStorage
    highScore = localStorage.getItem('chromaticShiftHighScore') || 0;
    
    generateInitialPlatforms();
    updateUI();
    
    // Update high score on start screen
    document.getElementById('start-high-score').textContent = `High Score: ${highScore}`;
    
    // Show start screen
    document.getElementById('start-screen').style.display = 'block';
    document.getElementById('game-over').style.display = 'none';
}

function createParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x,
            y: y,
            color: color,
            size: Math.random() * 5 + 2,
            speedX: (Math.random() - 0.5) * 8,
            speedY: (Math.random() - 0.5) * 8,
            life: 1
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.life -= 0.02;
        p.speedY += 0.1; // gravity on particles
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    for (let p of particles) {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function updateStars() {
    for (let star of stars) {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    }
}

function drawStars() {
    ctx.fillStyle = '#ffffff';
    for (let star of stars) {
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function generateInitialPlatforms() {
    // Ground platform
    platforms.push({
        x: 0,
        y: canvas.height - 30,
        width: canvas.width,
        height: PLATFORM_HEIGHT,
        color: COLORS.RED
    });
    
    // Generate some initial platforms
    for (let i = 0; i < 5; i++) {
        generatePlatform(200 + i * 150, canvas.height - 150 - i * 80);
    }
}

function generatePlatform(x, y) {
    const width = MIN_PLATFORM_WIDTH + Math.random() * (MAX_PLATFORM_WIDTH - MIN_PLATFORM_WIDTH);
    const colorKeys = Object.keys(COLORS).filter(key => key !== 'BACKGROUND');
    const color = COLORS[colorKeys[Math.floor(Math.random() * colorKeys.length)]];
    
    platforms.push({
        x: x,
        y: y,
        width: width,
        height: PLATFORM_HEIGHT,
        color: color
    });
}

function updateUI() {
    document.getElementById('score').textContent = `Score: ${score}`;
    document.getElementById('shifts').textContent = `Shifts: ${shifts}`;
    document.getElementById('high-score').textContent = `High Score: ${highScore}`;
    
    // Update high score if current score is higher
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('chromaticShiftHighScore', highScore);
        document.getElementById('high-score').textContent = `High Score: ${highScore}`;
    }
}

function handleInput() {
    if (keys['ArrowLeft'] || keys['a']) {
        player.velocityX = -MOVE_SPEED;
    } else if (keys['ArrowRight'] || keys['d']) {
        player.velocityX = MOVE_SPEED;
    } else {
        player.velocityX *= 0.8; // friction
    }
    
    if ((keys['ArrowUp'] || keys['w'] || keys[' ']) && player.onPlatform) {
        player.velocityY = JUMP_FORCE;
        player.isJumping = true;
        player.onPlatform = false;
        createParticles(player.x + player.width/2, player.y + player.height, player.color, 5);
    }
}

function shiftColor(newColor) {
    if (shifts > 0 && player.color !== newColor) {
        // Create particles at player position
        createParticles(player.x + player.width/2, player.y + player.height/2, player.color, 10);
        player.color = newColor;
        shifts--;
        updateUI();
    }
}

function checkCollisions() {
    player.onPlatform = false;
    
    for (let platform of platforms) {
        // Check if player is above platform and falling
        if (player.velocityY >= 0 &&
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            player.y + player.height > platform.y &&
            player.y + player.height < platform.y + platform.height + 10 &&
            player.color === platform.color) {
            
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.isJumping = false;
            player.onPlatform = true;
        }
    }
}

function update() {
    if (gameOver) return;
    
    handleInput();
    
    // Apply gravity
    player.velocityY += GRAVITY;
    
    // Update position
    player.x += player.velocityX;
    player.y += player.velocityY;
    
    // Boundary checks
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;
    
    // Check collisions
    checkCollisions();
    
    // Update particles
    updateParticles();
    
    // Update score based on height
    const newScore = Math.floor((canvas.height - player.y) / 10);
    if (newScore > score) {
        score = newScore;
        updateUI();
    }
    
    // Generate new platforms as player moves up
    if (player.y < canvas.height / 2) {
        const lastPlatform = platforms[platforms.length - 1];
        if (lastPlatform && lastPlatform.y > 100) {
            generatePlatform(
                Math.random() * (canvas.width - MAX_PLATFORM_WIDTH),
                lastPlatform.y - 100 - Math.random() * 100
            );
        }
    }
    
    // Check if player fell off screen
    if (player.y > canvas.height + 100) {
        endGame();
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#0a0a0a');
    gradient.addColorStop(1, '#1a1a1a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw stars
    updateStars();
    drawStars();
    
    // Draw platforms
    for (let platform of platforms) {
        ctx.fillStyle = platform.color;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        
        // Add glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = platform.color;
    }
    
    // Reset shadow
    ctx.shadowBlur = 0;
    
    // Draw particles
    drawParticles();
    
    // Draw player
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Add player glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    ctx.shadowBlur = 0;
    
    // Draw color indicator
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.fillText('Current Color:', 10, canvas.height - 10);
    ctx.fillStyle = player.color;
    ctx.fillRect(120, canvas.height - 25, 20, 15);
}

function endGame() {
    gameOver = true;
    document.getElementById('final-score').textContent = score;
    document.getElementById('final-high-score').textContent = highScore;
    document.getElementById('game-over').style.display = 'block';
    
    // Check for new high score
    const isNewHighScore = score > highScore;
    if (isNewHighScore) {
        highScore = score;
        localStorage.setItem('chromaticShiftHighScore', highScore);
        document.getElementById('final-high-score').textContent = highScore;
        
        // Show new high score message
        const newHighScoreMsg = document.createElement('p');
        newHighScoreMsg.textContent = '🎉 New High Score! 🎉';
        newHighScoreMsg.style.color = '#ffd700';
        newHighScoreMsg.style.fontSize = '24px';
        newHighScoreMsg.style.margin = '10px 0';
        document.getElementById('game-over').insertBefore(newHighScoreMsg, document.getElementById('game-over-buttons'));
    }
    
    // Update tweet button
    const tweetBtn = document.getElementById('tweet');
    tweetBtn.onclick = () => {
        const tweetText = `I scored ${score} points in Chromatic Shift! 🎮 Can you beat my score? #ChromaticShift #IndieGame`;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(tweetUrl, '_blank');
    };
}

function gameLoop(timestamp) {
    if (!gameStarted) {
        gameStarted = true;
        lastTime = timestamp;
    }
    
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    update();
    draw();
    
    if (!gameOver) {
        requestAnimationFrame(gameLoop);
    }
}

function startGame() {
    init();
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-over').style.display = 'none';
    
    // Remove any new high score message
    const newHighScoreMsg = document.querySelector('#game-over p[style*="color: rgb(255, 215, 0)"]');
    if (newHighScoreMsg) {
        newHighScoreMsg.remove();
    }
    
    requestAnimationFrame(gameLoop);
}

// Event listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
    }
    
    // Color shifting
    if (e.key === '1') {
        shiftColor(COLORS.RED);
    } else if (e.key === '2') {
        shiftColor(COLORS.GREEN);
    } else if (e.key === '3') {
        shiftColor(COLORS.BLUE);
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Touch controls for mobile
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    
    // Tap to jump
    if (player.onPlatform) {
        player.velocityY = JUMP_FORCE;
        player.isJumping = true;
        player.onPlatform = false;
        createParticles(player.x + player.width/2, player.y + player.height, player.color, 5);
    }
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    
    // Move based on touch direction
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal movement
        if (deltaX > 0) {
            player.velocityX = MOVE_SPEED;
        } else {
            player.velocityX = -MOVE_SPEED;
        }
    }
});

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    player.velocityX = 0;
});

// Color shift buttons for mobile
document.getElementById('color-buttons').addEventListener('click', (e) => {
    if (e.target.classList.contains('color-btn')) {
        const color = e.target.dataset.color;
        if (color === 'red') {
            shiftColor(COLORS.RED);
        } else if (color === 'green') {
            shiftColor(COLORS.GREEN);
        } else if (color === 'blue') {
            shiftColor(COLORS.BLUE);
        }
    }
});

document.getElementById('restart').addEventListener('click', startGame);
document.getElementById('start').addEventListener('click', startGame);

// Start the game
startGame();