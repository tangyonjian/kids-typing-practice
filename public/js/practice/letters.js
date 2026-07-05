// Letter Practice Module
(function() {
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let currentMode = 'sequential';
  let queue = [];
  let currentIndex = 0;
  let correctCount = 0;
  let errorCount = 0;
  let startTime = null;
  let timerInterval = null;
  let isActive = false;

  // Initialize
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logo-cat').innerHTML = getCatSVG('happy');
    document.getElementById('cat-mascot').innerHTML = getCatSVG('normal');
    createKeyboard('keyboard-container');
  });

  // Start practice
  window.startPractice = function(mode) {
    currentMode = mode;
    if (mode === 'grid') {
      startGridView();
      return;
    }

    queue = mode === 'sequential' ? [...LETTERS] : shuffleArray([...LETTERS]);
    currentIndex = 0;
    correctCount = 0;
    errorCount = 0;
    isActive = true;

    document.getElementById('mode-select').style.display = 'none';
    document.getElementById('practice-area').style.display = 'block';
    document.getElementById('single-view').style.display = 'block';
    document.getElementById('grid-view').style.display = 'none';
    document.getElementById('practice-title').textContent = mode === 'sequential' ? '字母顺序练习' : '字母随机练习';

    showCurrentChar();
    startTimer();
  };

  // Grid view
  function startGridView() {
    currentMode = 'grid';
    queue = [...LETTERS];
    currentIndex = 0;
    correctCount = 0;
    errorCount = 0;
    isActive = true;

    document.getElementById('mode-select').style.display = 'none';
    document.getElementById('practice-area').style.display = 'block';
    document.getElementById('single-view').style.display = 'none';
    document.getElementById('grid-view').style.display = 'block';
    document.getElementById('practice-title').textContent = '字母总览练习';

    const grid = document.getElementById('letter-grid');
    grid.innerHTML = LETTERS.map(l =>
      `<div class="grid-item unvisited" data-letter="${l}">${l}</div>`
    ).join('');

    updateProgress();
    startTimer();
    highlightNextGridItem();
  }

  function highlightNextGridItem() {
    if (currentIndex >= LETTERS.length) {
      finishPractice();
      return;
    }
    const nextLetter = LETTERS[currentIndex];
    setNextKey(nextLetter.toLowerCase());
  }

  // Show current character
  function showCurrentChar() {
    if (currentIndex >= queue.length) {
      finishPractice();
      return;
    }
    const letter = queue[currentIndex];
    const display = document.getElementById('char-display');
    display.textContent = letter;
    display.className = 'char-current';
    document.getElementById('char-hint').textContent = `按下 ${letter} 键...`;
    updateProgress();
    setNextKey(letter.toLowerCase());
  }

  // Update progress
  function updateProgress() {
    const total = queue.length;
    const pct = total > 0 ? (currentIndex / total * 100) : 0;
    document.getElementById('progress-num').textContent = `${currentIndex}/${total}`;
    document.getElementById('progress-fill').style.width = pct + '%';
  }

  // Timer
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

  // Key handler
  document.addEventListener('keydown', function(e) {
    if (!isActive) return;
    if (e.key.length !== 1) return;

    const typed = e.key.toUpperCase();
    soundManager.keyPress();

    if (currentMode === 'grid') {
      handleGridInput(typed);
      return;
    }

    if (currentIndex >= queue.length) return;
    const expected = queue[currentIndex];
    const display = document.getElementById('char-display');

    if (typed === expected) {
      correctCount++;
      showCorrectFeedback(display);
      flashKey(expected.toLowerCase(), true);
      CatMascot.happy();
      currentIndex++;
      setTimeout(showCurrentChar, 300);
    } else {
      errorCount++;
      showErrorFeedback(display);
      flashKey(typed.toLowerCase(), false);
      CatMascot.sad();
      storageManager.addError('letter', expected, null, '字母练习');
    }
  });

  // Grid input handler
  function handleGridInput(typed) {
    if (currentIndex >= LETTERS.length) return;
    const expected = LETTERS[currentIndex];
    const gridItem = document.querySelector(`.grid-item[data-letter="${expected}"]`);

    if (typed === expected) {
      correctCount++;
      if (gridItem) {
        gridItem.classList.remove('unvisited', 'wrong');
        gridItem.classList.add('correct');
      }
      flashKey(expected.toLowerCase(), true);
      CatMascot.happy();
      currentIndex++;
      setTimeout(highlightNextGridItem, 200);
    } else {
      errorCount++;
      if (gridItem) {
        gridItem.classList.add('wrong');
        setTimeout(() => gridItem.classList.remove('wrong'), 500);
      }
      flashKey(typed.toLowerCase(), false);
      CatMascot.sad();
      storageManager.addError('letter', expected, null, '字母练习');
    }
    updateProgress();
  }

  // Finish
  function finishPractice() {
    isActive = false;
    stopTimer();
    soundManager.levelClear();
    CatMascot.happy();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const total = correctCount + errorCount;
    const accuracy = total > 0 ? (correctCount / total * 100) : 0;

    // Save score
    storageManager.addScore({
      module: 'letters',
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: currentMode === 'sequential' ? '顺序' : currentMode === 'random' ? '随机' : '总览'
    });

    // Show result
    document.getElementById('practice-area').style.display = 'none';
    document.getElementById('result-screen').style.display = 'block';
    document.getElementById('result-time').textContent = formatTime(elapsed);
    document.getElementById('result-correct').textContent = correctCount;
    document.getElementById('result-errors').textContent = errorCount;
    document.getElementById('result-accuracy').textContent = accuracy.toFixed(1) + '%';
    document.getElementById('result-icon').textContent = accuracy >= 90 ? '🎉' : accuracy >= 70 ? '👍' : '💪';
    document.getElementById('result-title').textContent = accuracy >= 90 ? '太棒了！完美练习！' : accuracy >= 70 ? '不错哦，继续加油！' : '别灰心，多练几次！';
  }

  // Navigation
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
