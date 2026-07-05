// Falling Characters Game
(function() {
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let canvas, ctx;
  let fallingChars = [];
  let score = 0;
  let lives = 3;
  let combo = 0;
  let maxCombo = 0;
  let correctCount = 0;
  let errorCount = 0;
  let difficulty = 'normal';
  let gameActive = false;
  let gamePaused = false;
  let startTime = 0;
  let animFrame = null;
  let spawnTimer = null;
  let timerInterval = null;
  let groundY = 0;

  const DIFF_SETTINGS = {
    easy:   { spawnInterval: 2000, fallSpeed: 0.8, maxChars: 4 },
    normal: { spawnInterval: 1400, fallSpeed: 1.2, maxChars: 6 },
    hard:   { spawnInterval: 900,  fallSpeed: 1.8, maxChars: 8 }
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logo-cat').innerHTML = getCatSVG('happy');
    document.getElementById('cat-mascot').innerHTML = getCatSVG('normal');
  });

  window.startGame = function(diff) {
    difficulty = diff;
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-area').style.display = 'block';
    document.getElementById('game-over-overlay').style.display = 'none';

    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();

    score = 0; lives = 3; combo = 0; maxCombo = 0;
    correctCount = 0; errorCount = 0;
    fallingChars = [];
    gameActive = true; gamePaused = false;
    startTime = Date.now();

    updateHUD();
    startSpawning();
    startTimer();
    gameLoop();
  };

  function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = 500;
    groundY = canvas.height - 40;
  }

  function startSpawning() {
    const settings = DIFF_SETTINGS[difficulty];
    if (spawnTimer) clearInterval(spawnTimer);
    spawnTimer = setInterval(() => {
      if (!gameActive || gamePaused) return;
      if (fallingChars.length < settings.maxChars) {
        spawnChar();
      }
    }, settings.spawnInterval);
  }

  function spawnChar() {
    const ch = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    const settings = DIFF_SETTINGS[difficulty];
    const x = 40 + Math.random() * (canvas.width - 80);
    fallingChars.push({
      char: ch,
      x: x,
      y: -40,
      speed: settings.fallSpeed + Math.random() * 0.3,
      size: 32 + Math.random() * 8,
      alive: true,
      hit: false,
      hitTimer: 0
    });
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (!gameActive || gamePaused) return;
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      document.getElementById('hud-time').textContent = formatTime(elapsed);
    }, 1000);
  }

  function updateHUD() {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-lives').textContent = '❤'.repeat(Math.max(0, lives));
    document.getElementById('hud-combo').textContent = combo;
  }

  // Game loop
  function gameLoop() {
    if (!gameActive) return;
    animFrame = requestAnimationFrame(gameLoop);
    if (gamePaused) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw ground
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
    ctx.fillRect(0, groundY, canvas.width, 2);

    // Draw paw prints on ground
    ctx.font = '16px sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    for (let i = 30; i < canvas.width; i += 60) {
      ctx.fillText('🐾', i, groundY + 20);
    }

    // Update and draw chars
    for (let i = fallingChars.length - 1; i >= 0; i--) {
      const fc = fallingChars[i];

      if (fc.hit) {
        fc.hitTimer++;
        if (fc.hitTimer > 15) {
          fallingChars.splice(i, 1);
        }
        // Draw hit effect
        ctx.globalAlpha = 1 - fc.hitTimer / 15;
        ctx.font = `bold ${fc.size + fc.hitTimer}px sans-serif`;
        ctx.fillStyle = '#2DC653';
        ctx.textAlign = 'center';
        ctx.fillText(fc.char, fc.x, fc.y);
        ctx.globalAlpha = 1;
        continue;
      }

      fc.y += fc.speed;

      // Check ground
      if (fc.y >= groundY) {
        fallingChars.splice(i, 1);
        lives--;
        combo = 0;
        soundManager.wrong();
        CatMascot.sad();
        updateHUD();
        if (lives <= 0) {
          endGame();
          return;
        }
        continue;
      }

      // Draw character
      const theme = document.documentElement.getAttribute('data-theme');
      ctx.font = `bold ${fc.size}px sans-serif`;
      ctx.textAlign = 'center';

      // Character background bubble
      ctx.fillStyle = theme === 'dark' ? 'rgba(123,140,222,0.15)' : 'rgba(67,97,238,0.1)';
      ctx.beginPath();
      ctx.arc(fc.x, fc.y - fc.size/4, fc.size * 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme === 'dark' ? '#E0E0E0' : '#212529';
      ctx.fillText(fc.char, fc.x, fc.y);
    }
  }

  // Key handler
  document.addEventListener('keydown', function(e) {
    if (!gameActive || gamePaused) return;
    if (e.key.length !== 1) return;

    soundManager.keyPress();
    const typed = e.key.toUpperCase();

    // Find lowest matching char
    let target = null;
    let targetIdx = -1;
    for (let i = fallingChars.length - 1; i >= 0; i--) {
      if (!fallingChars[i].hit && fallingChars[i].char === typed) {
        if (!target || fallingChars[i].y > target.y) {
          target = fallingChars[i];
          targetIdx = i;
        }
      }
    }

    if (target) {
      // Hit!
      target.hit = true;
      target.hitTimer = 0;
      correctCount++;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      score += 10 + combo * 2;
      soundManager.gameScore();
      CatMascot.happy();
    } else {
      // Miss
      errorCount++;
      combo = 0;
      soundManager.wrong();
      // Flash screen
      canvas.classList.add('screen-error-flash');
      setTimeout(() => canvas.classList.remove('screen-error-flash'), 300);
    }
    updateHUD();
  });

  window.pauseGame = function() {
    gamePaused = !gamePaused;
    if (!gamePaused) {
      // Adjust startTime to account for pause
      // (simplified: just continue)
    }
  };

  function endGame() {
    gameActive = false;
    if (animFrame) cancelAnimationFrame(animFrame);
    if (spawnTimer) clearInterval(spawnTimer);
    if (timerInterval) clearInterval(timerInterval);

    soundManager.gameOver();
    CatMascot.sad();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const total = correctCount + errorCount;
    const accuracy = total > 0 ? (correctCount / total * 100) : 0;

    // Save score
    storageManager.addScore({
      module: 'game-drop',
      score,
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: difficulty === 'easy' ? '简单' : difficulty === 'normal' ? '普通' : '困难'
    });

    // Show overlay
    document.getElementById('go-score').textContent = score;
    document.getElementById('go-time').textContent = formatTime(elapsed);
    document.getElementById('go-correct').textContent = correctCount;
    document.getElementById('go-accuracy').textContent = accuracy.toFixed(1) + '%';
    document.getElementById('go-title').textContent = lives <= 0 ? '游戏结束' : '暂停';
    document.getElementById('game-over-overlay').style.display = 'flex';
  }

  window.restartGame = function() {
    document.getElementById('game-over-overlay').style.display = 'none';
    window.startGame(difficulty);
  };

  window.addEventListener('resize', () => {
    if (canvas) resizeCanvas();
  });
})();
