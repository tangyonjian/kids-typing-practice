// Virtual Keyboard Component

const KEY_MAP = {
  // Row 1: numbers
  '`': { row: 0, col: 0, finger: 'lpinky' },
  '1': { row: 0, col: 1, finger: 'lpinky' },
  '2': { row: 0, col: 2, finger: 'lring' },
  '3': { row: 0, col: 3, finger: 'lmiddle' },
  '4': { row: 0, col: 4, finger: 'lindex' },
  '5': { row: 0, col: 5, finger: 'lindex' },
  '6': { row: 0, col: 6, finger: 'rindex' },
  '7': { row: 0, col: 7, finger: 'rindex' },
  '8': { row: 0, col: 8, finger: 'rmiddle' },
  '9': { row: 0, col: 9, finger: 'rring' },
  '0': { row: 0, col: 10, finger: 'rpinky' },
  '-': { row: 0, col: 11, finger: 'rpinky' },
  '=': { row: 0, col: 12, finger: 'rpinky' },
  // Row 2: QWERTY
  'q': { row: 1, col: 0, finger: 'lpinky' },
  'w': { row: 1, col: 1, finger: 'lring' },
  'e': { row: 1, col: 2, finger: 'lmiddle' },
  'r': { row: 1, col: 3, finger: 'lindex' },
  't': { row: 1, col: 4, finger: 'lindex' },
  'y': { row: 1, col: 5, finger: 'rindex' },
  'u': { row: 1, col: 6, finger: 'rindex' },
  'i': { row: 1, col: 7, finger: 'rmiddle' },
  'o': { row: 1, col: 8, finger: 'rring' },
  'p': { row: 1, col: 9, finger: 'rpinky' },
  // Row 3: ASDF
  'a': { row: 2, col: 0, finger: 'lpinky' },
  's': { row: 2, col: 1, finger: 'lring' },
  'd': { row: 2, col: 2, finger: 'lmiddle' },
  'f': { row: 2, col: 3, finger: 'lindex' },
  'g': { row: 2, col: 4, finger: 'lindex' },
  'h': { row: 2, col: 5, finger: 'rindex' },
  'j': { row: 2, col: 6, finger: 'rindex' },
  'k': { row: 2, col: 7, finger: 'rmiddle' },
  'l': { row: 2, col: 8, finger: 'rring' },
  ';': { row: 2, col: 9, finger: 'rpinky' },
  // Row 4: ZXCV
  'z': { row: 3, col: 0, finger: 'lpinky' },
  'x': { row: 3, col: 1, finger: 'lring' },
  'c': { row: 3, col: 2, finger: 'lmiddle' },
  'v': { row: 3, col: 3, finger: 'lindex' },
  'b': { row: 3, col: 4, finger: 'lindex' },
  'n': { row: 3, col: 5, finger: 'rindex' },
  'm': { row: 3, col: 6, finger: 'rindex' },
  ',': { row: 3, col: 7, finger: 'rmiddle' },
  '.': { row: 3, col: 8, finger: 'rring' },
  '/': { row: 3, col: 9, finger: 'rpinky' },
  ' ': { row: 4, col: 0, finger: 'thumb' }
};

const FINGER_COLORS = {
  lpinky: '#FF6B6B',
  lring: '#FFA07A',
  lmiddle: '#FFD700',
  lindex: '#98FB98',
  rindex: '#87CEEB',
  rmiddle: '#9370DB',
  rring: '#DDA0DD',
  rpinky: '#F0E68C',
  thumb: '#D3D3D3'
};

const FINGER_NAMES = {
  lpinky: '左小指', lring: '左无名指', lmiddle: '左中指', lindex: '左食指',
  rindex: '右食指', rmiddle: '右中指', rring: '右无名指', rpinky: '右小指', thumb: '拇指'
};

function createKeyboard(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const rows = [
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
    [' ']
  ];

  let html = '<div class="keyboard">';

  rows.forEach((row, ri) => {
    html += '<div class="keyboard-row">';
    row.forEach(key => {
      const info = KEY_MAP[key];
      const fingerClass = info ? `finger-${info.finger}` : '';
      const isSpace = key === ' ';
      const label = isSpace ? '' : key.toUpperCase();
      const extraClass = isSpace ? 'key key-space' : 'key';
      html += `<div class="${extraClass} ${fingerClass}" data-key="${key}">${label}</div>`;
    });
    html += '</div>';
  });

  html += '</div>';

  // Finger guide
  html += '<div class="finger-guide">';
  Object.entries(FINGER_NAMES).forEach(([finger, name]) => {
    html += `<div class="finger-item"><span class="finger-dot" style="background:${FINGER_COLORS[finger]}"></span>${name}</div>`;
  });
  html += '</div>';

  container.innerHTML = html;
}

function highlightKey(key, state) {
  // state: 'active', 'correct', 'wrong', 'next'
  const k = key.toLowerCase();
  const el = document.querySelector(`.key[data-key="${k}"]`);
  if (!el) return;

  // Remove previous states
  el.classList.remove('active', 'correct', 'wrong', 'next');
  void el.offsetWidth;
  el.classList.add(state);

  if (state === 'correct' || state === 'wrong') {
    setTimeout(() => el.classList.remove(state), 300);
  }
}

function setNextKey(key) {
  // Remove all 'next' highlights
  document.querySelectorAll('.key.next').forEach(el => el.classList.remove('next'));
  if (key) highlightKey(key, 'next');
}

function flashKey(key, correct) {
  highlightKey(key, correct ? 'correct' : 'wrong');
}
