// Storage utility - API wrapper for Markdown data
class StorageManager {
  constructor() {
    this.baseUrl = '/api';
  }

  // ============ Error Book ============

  async getErrorBook(type) {
    const url = type ? `${this.baseUrl}/error-book?type=${type}` : `${this.baseUrl}/error-book`;
    const res = await fetch(url);
    const data = await res.json();
    return data.success ? data.data : null;
  }

  async addError(type, content, translation, source) {
    const res = await fetch(`${this.baseUrl}/error-book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, content, translation, source })
    });
    return res.json();
  }

  async markCorrect(type, content) {
    const res = await fetch(`${this.baseUrl}/error-book/correct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, content })
    });
    return res.json();
  }

  async deleteError(type, content) {
    const res = await fetch(`${this.baseUrl}/error-book/${type}/${encodeURIComponent(content)}`, {
      method: 'DELETE'
    });
    return res.json();
  }

  async clearMastered() {
    const res = await fetch(`${this.baseUrl}/error-book/clear-mastered`, {
      method: 'POST'
    });
    return res.json();
  }

  // ============ Scores ============

  async getScores(module) {
    const url = module ? `${this.baseUrl}/scores?module=${module}` : `${this.baseUrl}/scores`;
    const res = await fetch(url);
    const data = await res.json();
    return data.success ? data.data : null;
  }

  async addScore({ module, score, duration, correctCount, errorCount, accuracy, difficulty }) {
    const res = await fetch(`${this.baseUrl}/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module, score, duration, correctCount, errorCount, accuracy, difficulty })
    });
    return res.json();
  }

  async clearScores(module) {
    const url = module ? `${this.baseUrl}/scores?module=${module}` : `${this.baseUrl}/scores`;
    const res = await fetch(url, { method: 'DELETE' });
    return res.json();
  }

  // ============ Local Storage (theme, preferences) ============

  getTheme() {
    return localStorage.getItem('theme') || 'light';
  }

  setTheme(theme) {
    localStorage.setItem('theme', theme);
  }
}

// Global instance
window.storageManager = new StorageManager();
