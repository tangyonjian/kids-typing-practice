// Word Practice Module
(function() {
  let selectedLevel = 'all';
  let selectedCategory = 'all';
  let queue = [];
  let currentIndex = 0;
  let letterIndex = 0;
  let correctCount = 0;
  let errorCount = 0;
  let startTime = null;
  let timerInterval = null;
  let isActive = false;

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('logo-cat').innerHTML = getCatSVG('happy');
    document.getElementById('cat-mascot').innerHTML = getCatSVG('normal');
    createKeyboard('keyboard-container');
    buildCategoryTabs();
  });

  function buildCategoryTabs() {
    const cats = [...new Set(WORDS_DATA.map(w => w.category))];
    const tabs = document.getElementById('category-tabs');
    tabs.innerHTML = '<button class="tab-item active" data-cat="all" onclick="selectCategory(this)">全部</button>';
    cats.forEach(cat => {
      tabs.innerHTML += `<button class="tab-item" data-cat="${cat}" onclick="selectCategory(this)">${cat}</button>`;
    });
  }

  window.selectLevel = function(btn) {
    document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedLevel = btn.dataset.level;
  };

  window.selectCategory = function(btn) {
    document.querySelectorAll('#category-tabs .tab-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCategory = btn.dataset.cat;
  };

  window.startPractice = function() {
    let filtered = [...WORDS_DATA];
    if (selectedLevel !== 'all') filtered = filtered.filter(w => w.level === selectedLevel);
    if (selectedCategory !== 'all') filtered = filtered.filter(w => w.category === selectedCategory);

    if (filtered.length === 0) {
      alert('没有找到匹配的单词，请调整筛选条件');
      return;
    }

    queue = shuffleArray(filtered);
    currentIndex = 0;
    letterIndex = 0;
    correctCount = 0;
    errorCount = 0;
    isActive = true;

    document.getElementById('mode-select').style.display = 'none';
    document.getElementById('practice-area').style.display = 'block';

    showCurrentWord();
    startTimer();
  };

  function showCurrentWord() {
    if (currentIndex >= queue.length) {
      finishPractice();
      return;
    }
    const word = queue[currentIndex];
    letterIndex = 0;

    document.getElementById('word-translation').textContent = word.translation;
    document.getElementById('word-phonetic').textContent = word.phonetic || '';

    // Build letter boxes
    const container = document.getElementById('word-letters');
    container.innerHTML = word.word.split('').map((ch, i) =>
      `<div class="word-letter${i === 0 ? ' current' : ''}" data-index="${i}">${ch.toUpperCase()}</div>`
    ).join('');

    document.getElementById('char-hint').textContent = `输入: ${word.word}`;
    updateProgress();
    setNextKey(word.word[0]);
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
    const word = queue[currentIndex];
    const expected = word.word[letterIndex];
    const typed = e.key.toLowerCase();
    const letterEl = document.querySelector(`.word-letter[data-index="${letterIndex}"]`);

    if (typed === expected) {
      correctCount++;
      if (letterEl) {
        letterEl.classList.remove('current', 'wrong');
        letterEl.classList.add('correct');
      }
      flashKey(expected, true);
      CatMascot.happy();
      letterIndex++;

      if (letterIndex >= word.word.length) {
        // Word complete
        currentIndex++;
        setTimeout(showCurrentWord, 400);
      } else {
        // Highlight next letter
        const nextEl = document.querySelector(`.word-letter[data-index="${letterIndex}"]`);
        if (nextEl) nextEl.classList.add('current');
        setNextKey(word.word[letterIndex]);
      }
    } else {
      errorCount++;
      if (letterEl) {
        letterEl.classList.add('wrong');
        setTimeout(() => letterEl.classList.remove('wrong'), 500);
      }
      flashKey(typed, false);
      CatMascot.sad();
      storageManager.addError('word', word.word, word.translation, '单词练习');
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

    const diffLabel = selectedLevel === 'all' ? '全部' : selectedLevel;
    const catLabel = selectedCategory === 'all' ? '' : `·${selectedCategory}`;

    storageManager.addScore({
      module: 'words',
      duration: elapsed,
      correctCount,
      errorCount,
      accuracy,
      difficulty: diffLabel + catLabel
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
    window.startPractice();
  };
})();
