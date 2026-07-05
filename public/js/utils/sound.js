// Sound effects using Web Audio API
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  // Play a tone with given frequency and duration
  playTone(freq, duration, type = 'sine', volume = 0.3) {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + duration);
  }

  // Key press click sound
  keyPress() {
    this.playTone(800, 0.05, 'square', 0.1);
  }

  // Correct key - pleasant ding + cat meow
  correct() {
    this.playTone(523, 0.1, 'sine', 0.25);
    setTimeout(() => this.playTone(659, 0.1, 'sine', 0.25), 80);
    setTimeout(() => this.playTone(784, 0.15, 'sine', 0.2), 160);
  }

  // Wrong key - buzzer + cat hiss
  wrong() {
    this.playTone(200, 0.15, 'sawtooth', 0.35);
    setTimeout(() => this.playTone(150, 0.2, 'sawtooth', 0.3), 100);
  }

  // Level complete - celebration melody
  levelClear() {
    const notes = [523, 587, 659, 698, 784, 880, 988, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.15, 'sine', 0.2), i * 80);
    });
  }

  // Game score - short chime
  gameScore() {
    this.playTone(880, 0.1, 'sine', 0.2);
    setTimeout(() => this.playTone(1100, 0.15, 'sine', 0.15), 80);
  }

  // Game over - sad meow
  gameOver() {
    this.playTone(400, 0.3, 'sine', 0.25);
    setTimeout(() => this.playTone(350, 0.3, 'sine', 0.2), 200);
    setTimeout(() => this.playTone(300, 0.4, 'sine', 0.15), 400);
  }

  // Cat purr
  purr() {
    this.playTone(120, 0.2, 'sine', 0.1);
    setTimeout(() => this.playTone(130, 0.2, 'sine', 0.08), 150);
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

// Global instance
window.soundManager = new SoundManager();
