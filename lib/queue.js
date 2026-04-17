class FeedbackQueue {
  constructor(maxSize = 30) {
    this.maxSize = maxSize;
    this.items = [];
    this.nextId = 1;
  }

  add(message) {
    const item = {
      id: this.nextId++,
      name: message.name || 'Anonymous',
      text: message.text,
      color: message.color,
      createdAt: Date.now()
    };
    this.items.push(item);
    let removed = null;
    if (this.items.length > this.maxSize) {
      removed = this.items.shift();
    }
    return { added: item, removed };
  }

  clear() {
    this.items = [];
  }

  setMaxSize(n) {
    this.maxSize = Math.max(1, Math.min(200, n));
    const removed = [];
    while (this.items.length > this.maxSize) {
      removed.push(this.items.shift());
    }
    return removed;
  }

  all() {
    return [...this.items];
  }
}

module.exports = FeedbackQueue;
