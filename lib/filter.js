const Filter = require('bad-words');
const profanity = new Filter();

const BUBBLE_COLORS = [
  '#FF6B9D', '#FFD166', '#06D6A0', '#4ECDC4',
  '#B983FF', '#FF9A76', '#7DD3FC', '#F472B6',
  '#A3E635', '#FDBA74'
];

function sanitize(text, maxLen) {
  if (typeof text !== 'string') return '';
  return text.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanProfanity(text) {
  try {
    return profanity.clean(text);
  } catch {
    return text;
  }
}

function randomColor() {
  return BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)];
}

class RateLimiter {
  constructor(intervalMs) {
    this.intervalMs = intervalMs;
    this.last = new Map();
  }
  check(key) {
    const now = Date.now();
    const prev = this.last.get(key) || 0;
    if (now - prev < this.intervalMs) {
      return { ok: false, wait: this.intervalMs - (now - prev) };
    }
    this.last.set(key, now);
    if (this.last.size > 5000) {
      for (const [k, t] of this.last) {
        if (now - t > this.intervalMs * 10) this.last.delete(k);
      }
    }
    return { ok: true };
  }
}

module.exports = { sanitize, cleanProfanity, randomColor, RateLimiter };
