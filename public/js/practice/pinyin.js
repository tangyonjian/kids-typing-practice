// Pinyin Practice Module
(function() {
  let currentMode = 'shengmu';
  let queue = [];
  let currentIndex = 0;
  let correctCount = 0;
  let errorCount = 0;
  let startTime = null;
  let timerInterval = null;
  let isActive = false;
  let inputBuffer = '';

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
    inputBuffer = '';
    isActive = true;

    if (mode === 'shengmu') {
      queue = shuffleArray([...PINYIN_DATA.shengmu]);
    } else if (mode === 'yunmu') {
      queue = shuffleArray([...PINYIN_DATA.yunmu]);
    } else if (mode === 'zhengti') {
      queue = shuffleArray([...PINYIN_DATA.zhengti]);
    } else {
      // Random all
      const all = [...PINYIN_DATA.shengmu, ...PINYIN_DATA.yunmu, ...PINYIN_DATA.zhengti];
      queue = shuffleArray(all);
    }

    const modeNames = { shengmu: '声母', yunmu: '韵母', zhengti: '整体认读', random: '随机混合' };
    document.getElementById('mode-select').style.display = 'none';
    document.getElementById('practice-area').style.display = 'block';
    document.getElementById('practice-title').textContent = `拼音${modeNames[mode]}练习`;

    showCurrent();
    startTimer();
  };

  function showCurrent() {
    if (currentIndex >= queue.length) {
      finishPractice();
      return;
    }
    const item = queue[currentIndex];
    inputBuffer = '';
    document.getElementById('pinyin-text').textContent = item.pinyin;
    document.getElementById('pinyin-example').textContent = item.example;
    document.getElementById('char-hint').textContent = `输入: ${item.input}`;
    updateProgress();
    if (item.input.length > 0) setNextKey(item.input[0]);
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

    if (currentIndex >= queue.length) return;
    const item = queue[currentIndex];
    const expected = item.input;
    const pinyinText = document.getElementById('pinyin-text');

    const typed = e.key.toLowerCase();
    inputBuffer += typed;

    // Check if input matches so far
    if (expected.startsWith(inputBuffer)) {
      flashKey(typed, true);
      if (inputBuffer === expected) {
        // Complete match
        correctCount++;
        showCorrectFeedback(pinyinText);
        CatMascot.happy();
        currentIndex++;
        setTimeout(showCurrent, 400);
      } else {
        // Partial match - show next expected key
        setNextKey(expected[inputBuffer.length]);
      }
    } else {
      // Wrong input
      errorCount++;
      showErrorFeedback(pinyinText);
      flashKey(typed, false);
      CatMascot.sad();
      storageManager.addError('pinyin', item.pinyin, item.example, '拼音练习');
      inputBuffer = inputBuffer.slice(0, -1); // Remove last wrong char
    }
  });

  function finishPractice() {
    isActive = false;
    stopTimer();
    soundManager.levelClear();
    CatMascot.happy();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const total = correctCount + errorCount;
    const accuracy = total > 0 ? (correctCount / total * 100) : 0;

    const modeNames = { shengmu: '声母', yunmu: '韵母', zhengti: '整体认读', random: '随机' };
    storageManager.addScore({
      module: 'pinyin',
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: modeNames[currentMode]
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
