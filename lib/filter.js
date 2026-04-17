const Filter = require('bad-words');
const profanity = new Filter();

const MALAY_PROFANITY = [
  'babi','anjing','puki','pukimak','celaka','sial','bodoh','bangang',
  'pundek','lancau','kimak','cibai','sundal','pelacur','haram jadah',
  'kepala bapak','kepala hotak','mak kau','mak kau hijau','setan',
  'iblis','bangsat','bajingan','keparat','bedebah','kurang ajar',
  'pantat','butoh','butuh','cipap','tetek','kontol','tolol','goblok'
];

const MALAY_REGEX = new RegExp(
  MALAY_PROFANITY.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
  'gi'
);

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
    const cleaned = profanity.clean(text);
    return cleaned.replace(MALAY_REGEX, match => '*'.repeat(match.length));
  } catch {
    return text.replace(MALAY_REGEX, match => '*'.repeat(match.length));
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
