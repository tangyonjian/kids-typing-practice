// Airplane Shooting Game
(function() {
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let canvas, ctx;
  let plane = { x: 0, y: 0, width: 50, height: 30, targetX: 0 };
  let targets = []; // { char, x, y, alive, hitAnim, speed }
  let bullets = []; // { x, y, targetChar }
  let score = 0;
  let lives = 3;
  let combo = 0;
  let maxCombo = 0;
  let correctCount = 0;
  let errorCount = 0;
  let difficulty = 'normal';
  let gameActive = false;
  let startTime = 0;
  let animFrame = null;
  let spawnTimer = null;
  let timerInterval = null;

  const DIFF_SETTINGS = {
    easy:   { spawnInterval: 2500, speed: 0.5, maxTargets: 4 },
    normal: { spawnInterval: 1800, speed: 0.8, maxTargets: 6 },
    hard:   { spawnInterval: 1200, speed: 1.2, maxTargets: 8 }
  };

  const BALLOON_COLORS = ['#FF6B6B','#FFD93D','#6BCB77','#4D96FF','#FF6FB7','#A66CFF','#FF9F45','#45B7D1'];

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

    plane.x = canvas.width / 2;
    plane.y = canvas.height - 60;
    plane.targetX = plane.x;

    score = 0; lives = 3; combo = 0; maxCombo = 0;
    correctCount = 0; errorCount = 0;
    targets = []; bullets = [];
    gameActive = true;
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
    plane.y = canvas.height - 60;
  }

  function startSpawning() {
    const settings = DIFF_SETTINGS[difficulty];
    if (spawnTimer) clearInterval(spawnTimer);
    spawnTimer = setInterval(() => {
      if (!gameActive) return;
      if (targets.filter(t => t.alive).length < settings.maxTargets) {
        spawnTarget();
      }
    }, settings.spawnInterval);
  }

  function spawnTarget() {
    const ch = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    const settings = DIFF_SETTINGS[difficulty];
    targets.push({
      char: ch,
      x: 50 + Math.random() * (canvas.width - 100),
      y: -40,
      speed: settings.speed + Math.random() * 0.3,
      alive: true,
      hitAnim: 0,
      color: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
      wobble: Math.random() * Math.PI * 2
    });
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (!gameActive) return;
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      document.getElementById('hud-time').textContent = formatTime(elapsed);
    }, 1000);
  }

  function updateHUD() {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-lives').textContent = '❤'.repeat(Math.max(0, lives));
    document.getElementById('hud-combo').textContent = combo;
  }

  function gameLoop() {
    if (!gameActive) return;
    animFrame = requestAnimationFrame(gameLoop);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const theme = document.documentElement.getAttribute('data-theme');
    const textColor = theme === 'dark' ? '#E0E0E0' : '#212529';

    // Move plane towards target
    const dx = plane.targetX - plane.x;
    plane.x += dx * 0.15;

    // Draw plane (cat plane!)
    drawPlane(plane.x, plane.y);

    // Draw bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.y -= 8;
      if (b.y < -20) {
        bullets.splice(i, 1);
        continue;
      }
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Check collision with target
      for (let j = 0; j < targets.length; j++) {
        const t = targets[j];
        if (!t.alive) continue;
        const dist = Math.hypot(b.x - t.x, b.y - t.y);
        if (dist < 25) {
          t.alive = false;
          t.hitAnim = 1;
          bullets.splice(i, 1);
          break;
        }
      }
    }

    // Update targets
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];

      if (!t.alive) {
        t.hitAnim -= 0.05;
        if (t.hitAnim <= 0) {
          targets.splice(i, 1);
        } else {
          // Draw explosion
          ctx.globalAlpha = t.hitAnim;
          ctx.font = 'bold 28px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFD700';
          ctx.fillText('💥', t.x, t.y);
          ctx.globalAlpha = 1;
        }
        continue;
      }

      t.y += t.speed;
      t.wobble += 0.03;
      const wobbleX = Math.sin(t.wobble) * 15;

      // Check if escaped
      if (t.y > canvas.height + 40) {
        targets.splice(i, 1);
        lives--;
        combo = 0;
        soundManager.wrong();
        CatMascot.sad();
        updateHUD();
        if (lives <= 0) { endGame(); return; }
        continue;
      }

      // Draw balloon
      const bx = t.x + wobbleX;
      drawBalloon(bx, t.y, t.color, t.char, textColor);
    }
  }

  function drawPlane(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Body
    ctx.fillStyle = '#4361EE';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(-20, 15);
    ctx.lineTo(20, 15);
    ctx.closePath();
    ctx.fill();
    // Wings
    ctx.fillStyle = '#3A56D4';
    ctx.fillRect(-30, 5, 60, 8);
    // Cat ears
    ctx.fillStyle = '#F4A460';
    ctx.beginPath();
    ctx.moveTo(-8, -15);
    ctx.lineTo(-12, -25);
    ctx.lineTo(-2, -18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -15);
    ctx.lineTo(12, -25);
    ctx.lineTo(2, -18);
    ctx.closePath();
    ctx.fill();
    // Cat face
    ctx.fillStyle = '#F4A460';
    ctx.beginPath();
    ctx.arc(0, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(-4, -10, 2, 0, Math.PI * 2);
    ctx.arc(4, -10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBalloon(x, y, color, char, textColor) {
    // Balloon
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    // String
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 25);
    ctx.lineTo(x, y + 40);
    ctx.stroke();
    // Knot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y + 25, 3, 0, Math.PI * 2);
    ctx.fill();
    // Character
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(char, x, y + 6);
  }

  // Key handler
  document.addEventListener('keydown', function(e) {
    if (!gameActive) return;
    if (e.key.length !== 1) return;

    soundManager.keyPress();
    const typed = e.key.toUpperCase();

    // Find matching target
    let target = null;
    for (let i = 0; i < targets.length; i++) {
      if (targets[i].alive && targets[i].char === typed) {
        target = targets[i];
        break;
      }
    }

    if (target) {
      // Shoot bullet towards target
      plane.targetX = target.x;
      bullets.push({ x: plane.x, y: plane.y - 20, targetChar: typed });
      correctCount++;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      score += 10 + combo * 2;
      soundManager.gameScore();
      CatMascot.happy();
    } else {
      errorCount++;
      combo = 0;
      soundManager.wrong();
      canvas.classList.add('screen-error-flash');
      setTimeout(() => canvas.classList.remove('screen-error-flash'), 300);
    }
    updateHUD();
  });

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

    storageManager.addScore({
      module: 'game-plane',
      score,
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: difficulty === 'easy' ? '简单' : difficulty === 'normal' ? '普通' : '困难'
    });

    document.getElementById('go-score').textContent = score;
    document.getElementById('go-time').textContent = formatTime(elapsed);
    document.getElementById('go-correct').textContent = correctCount;
    document.getElementById('go-accuracy').textContent = accuracy.toFixed(1) + '%';
    document.getElementById('go-title').textContent = '游戏结束';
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
