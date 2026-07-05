// Number Practice Module
(function() {
  const DIGITS = '0123456789'.split('');
  let currentMode = 'sequential';
  let queue = [];
  let currentIndex = 0;
  let correctCount = 0;
  let errorCount = 0;
  let startTime = null;
  let timerInterval = null;
  let isActive = false;
  let currentCombo = '';
  let comboIndex = 0;

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logo-cat').innerHTML = getCatSVG('happy');
    document.getElementById('cat-mascot').innerHTML = getCatSVG('normal');
    createKeyboard('keyboard-container');
  });

  window.startPractice = function(mode) {
    currentMode = mode;
    currentIndex = 0;
    correctCount = 0;
    errorCount = 0;
    isActive = true;

    if (mode === 'sequential') {
      queue = [...DIGITS];
    } else if (mode === 'random') {
      queue = [];
      for (let i = 0; i < 20; i++) queue.push(DIGITS[Math.floor(Math.random() * 10)]);
    } else {
      // Combination mode - generate multi-digit numbers
      queue = [];
      for (let i = 0; i < 10; i++) {
        const len = Math.floor(Math.random() * 3) + 2; // 2-4 digits
        let num = '';
        for (let j = 0; j < len; j++) num += DIGITS[Math.floor(Math.random() * 10)];
        queue.push(num);
      }
    }

    document.getElementById('mode-select').style.display = 'none';
    document.getElementById('practice-area').style.display = 'block';
    document.getElementById('practice-title').textContent =
      mode === 'sequential' ? '数字顺序练习' : mode === 'random' ? '数字随机练习' : '数字组合练习';

    showCurrent();
    startTimer();
  };

  function showCurrent() {
    if (currentIndex >= queue.length) {
      finishPractice();
      return;
    }
    const item = queue[currentIndex];
    if (currentMode === 'combination') {
      currentCombo = item;
      comboIndex = 0;
      showComboChar();
    } else {
      const display = document.getElementById('char-display');
      display.textContent = item;
      display.className = 'char-current';
      document.getElementById('char-hint').textContent = `按下数字 ${item} 键...`;
      setNextKey(item);
    }
    updateProgress();
  }

  function showComboChar() {
    const display = document.getElementById('char-display');
    if (comboIndex >= currentCombo.length) {
      currentIndex++;
      setTimeout(showCurrent, 300);
      return;
    }
    display.textContent = currentCombo;
    display.className = 'char-current';
    // Highlight current digit with underline
    const typed = currentCombo.substring(0, comboIndex);
    const remaining = currentCombo.substring(comboIndex);
    document.getElementById('char-hint').innerHTML =
      `<span style="color:var(--success)">${typed}</span><span style="text-decoration:underline;color:var(--accent);font-weight:700">${remaining[0]}</span><span>${remaining.substring(1)}</span>`;
    setNextKey(remaining[0]);
  }

  function updateProgress() {
    const total = queue.length;
    const pct = total > 0 ? (currentIndex / total * 100) : 0;
    document.getElementById('progress-num').textContent = `${currentIndex}/${total}`;
    document.getElementById('progress-fill').style.width = pct + '%';
  }

  function startTimer() {
    startTime = Date.now();
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      document.getElementById('timer').textContent = formatTime(elapsed);
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
  }

  document.addEventListener('keydown', function(e) {
    if (!isActive) return;
    if (e.key.length !== 1) return;

    soundManager.keyPress();

    if (currentMode === 'combination') {
      handleComboInput(e.key);
      return;
    }

    if (currentIndex >= queue.length) return;
    const expected = queue[currentIndex];
    const display = document.getElementById('char-display');

    if (e.key === expected) {
      correctCount++;
      showCorrectFeedback(display);
      flashKey(expected, true);
      CatMascot.happy();
      currentIndex++;
      setTimeout(showCurrent, 300);
    } else {
      errorCount++;
      showErrorFeedback(display);
      flashKey(e.key, false);
      CatMascot.sad();
      storageManager.addError('number', expected, null, '数字练习');
    }
  });

  function handleComboInput(key) {
    if (comboIndex >= currentCombo.length) return;
    const expected = currentCombo[comboIndex];
    const display = document.getElementById('char-display');

    if (key === expected) {
      correctCount++;
      flashKey(key, true);
      CatMascot.happy();
      comboIndex++;
      showComboChar();
    } else {
      errorCount++;
      showErrorFeedback(display);
      flashKey(key, false);
      CatMascot.sad();
      storageManager.addError('number', expected, null, '数字组合练习');
    }
  }

  function finishPractice() {
    isActive = false;
    stopTimer();
    soundManager.levelClear();
    CatMascot.happy();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const total = correctCount + errorCount;
    const accuracy = total > 0 ? (correctCount / total * 100) : 0;

    storageManager.addScore({
      module: 'numbers',
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: currentMode === 'sequential' ? '顺序' : currentMode === 'random' ? '随机' : '组合'
    });

    document.getElementById('practice-area').style.display = 'none';
    document.getElementById('result-screen').style.display = 'block';
    document.getElementById('result-time').textContent = formatTime(elapsed);
    document.getElementById('result-correct').textContent = correctCount;
    document.getElementById('result-errors').textContent = errorCount;
    document.getElementById('result-accuracy').textContent = accuracy.toFixed(1) + '%';
    document.getElementById('result-icon').textContent = accuracy >= 90 ? '🎉' : accuracy >= 70 ? '👍' : '💪';
    document.getElementById('result-title').textContent = accuracy >= 90 ? '太棒了！完美练习！' : accuracy >= 70 ? '不错哦，继续加油！' : '别灰心，多练几次！';
  }

  window.backToMenu = function() {
    isActive = false;
    stopTimer();
    document.getElementById('mode-select').style.display = 'block';
    document.getElementById('practice-area').style.display = 'none';
    document.getElementById('result-screen').style.display = 'none';
  };

  window.retryPractice = function() {
    document.getElementById('result-screen').style.display = 'none';
    window.startPractice(currentMode);
  };
})();
