// App.js - Global application logic

// ============ Theme Management ============
function initTheme() {
  const saved = storageManager.getTheme();
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  storageManager.setTheme(next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const btn = document.querySelector('.theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.title = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
  }
}

// ============ Cat Mascot ============
const CatMascot = {
  el: null,

  init() {
    this.el = document.querySelector('.cat-mascot');
  },

  setMood(mood) {
    if (!this.el) return;
    this.el.classList.remove('happy', 'sad');
    void this.el.offsetWidth; // trigger reflow
    this.el.classList.add(mood);
    setTimeout(() => this.el.classList.remove(mood), 600);
  },

  happy() { this.setMood('happy'); },
  sad() { this.setMood('sad'); }
};

// ============ Cat SVG Mascot ============
function getCatSVG(mood = 'normal') {
  const eyes = mood === 'happy' ? 'M15 16c0-2 2-3 4-3s4 1 4 3' : mood === 'sad' ? 'M15 18c0-2 2-1 4-1s4-1 4 1' : 'M15 16a2 2 0 104 0 2 2 0 10-4 0zm10 0a2 2 0 104 0 2 2 0 10-4 0';
  const mouth = mood === 'happy' ? 'M18 22c2 2 6 2 8 0' : mood === 'sad' ? 'M18 24c2-2 6-2 8 0' : 'M18 22h8';
  return `<svg viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
    <!-- Ears -->
    <path d="M8 4 L4 16 L14 14 Z" fill="#F4A460" stroke="#E8956A" stroke-width="1"/>
    <path d="M36 4 L40 16 L30 14 Z" fill="#F4A460" stroke="#E8956A" stroke-width="1"/>
    <path d="M9 6 L6 15 L13 13.5 Z" fill="#FFB6C1"/>
    <path d="M35 6 L38 15 L31 13.5 Z" fill="#FFB6C1"/>
    <!-- Head -->
    <circle cx="22" cy="24" r="16" fill="#F4A460" stroke="#E8956A" stroke-width="1"/>
    <!-- Eyes -->
    ${mood === 'happy' ?
      '<path d="M14 18c1.5-2 5-2 6.5 0" stroke="#333" stroke-width="1.5" fill="none"/>' +
      '<path d="M23.5 18c1.5-2 5-2 6.5 0" stroke="#333" stroke-width="1.5" fill="none"/>' :
      '<circle cx="17" cy="20" r="2.5" fill="#333"/>' +
      '<circle cx="27" cy="20" r="2.5" fill="#333"/>' +
      '<circle cx="17.8" cy="19.2" r="0.8" fill="white"/>' +
      '<circle cx="27.8" cy="19.2" r="0.8" fill="white"/>'
    }
    <!-- Nose -->
    <path d="M21 24 L22 26 L23 24 Z" fill="#FF69B4"/>
    <!-- Mouth -->
    <path d="${mouth}" stroke="#333" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <!-- Whiskers -->
    <line x1="6" y1="22" x2="14" y2="23" stroke="#999" stroke-width="0.8"/>
    <line x1="6" y1="25" x2="14" y2="24" stroke="#999" stroke-width="0.8"/>
    <line x1="38" y1="22" x2="30" y2="23" stroke="#999" stroke-width="0.8"/>
    <line x1="38" y1="25" x2="30" y2="24" stroke="#999" stroke-width="0.8"/>
    <!-- Blush -->
    <circle cx="13" cy="24" r="2.5" fill="#FFB6C1" opacity="0.4"/>
    <circle cx="31" cy="24" r="2.5" fill="#FFB6C1" opacity="0.4"/>
  </svg>`;
}

function getCatPawSVG() {
  return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="20" cy="25" rx="10" ry="8" fill="#FFB6C1"/>
    <circle cx="10" cy="15" r="5" fill="#FFB6C1"/>
    <circle cx="20" cy="12" r="5" fill="#FFB6C1"/>
    <circle cx="30" cy="15" r="5" fill="#FFB6C1"/>
    <circle cx="8" cy="24" r="4" fill="#FFB6C1"/>
    <circle cx="32" cy="24" r="4" fill="#FFB6C1"/>
  </svg>`;
}

// ============ Page Header Builder ============
function buildHeader(opts = {}) {
  const { title, showBack = true, showNav = false } = opts;
  return `
    <header class="header">
      <div class="header-inner">
        <div style="display:flex;align-items:center;gap:1rem">
          ${showBack ? '<a href="../index.html" class="btn-back">← 返回</a>' : ''}
          <div class="logo">
            <span class="logo-icon" style="display:inline-flex">${getCatSVG('happy')}</span>
            <span>${title || '糖小喵打字课堂'}</span>
          </div>
        </div>
        <div class="nav-links">
          ${showNav ? `
            <a href="letters.html" class="nav-link">字母</a>
            <a href="numbers.html" class="nav-link">数字</a>
            <a href="pinyin.html" class="nav-link">拼音</a>
            <a href="words.html" class="nav-link">单词</a>
          ` : ''}
          <button class="theme-toggle" onclick="toggleTheme()" title="切换主题">🌙</button>
        </div>
      </div>
    </header>
  `;
}

// ============ Error Feedback ============
function showErrorFeedback(el) {
  if (!el) return;
  el.classList.add('wrong', 'screen-error-flash');
  soundManager.wrong();
  // Vibrate if supported
  if (navigator.vibrate) navigator.vibrate(100);
  setTimeout(() => el.classList.remove('wrong', 'screen-error-flash'), 500);
}

function showCorrectFeedback(el) {
  if (!el) return;
  el.classList.add('correct');
  soundManager.correct();
  setTimeout(() => el.classList.remove('correct'), 300);
}

// ============ Utility ============
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  soundManager.init();
  CatMascot.init();
});
