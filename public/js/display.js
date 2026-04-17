const stage = document.getElementById('stage');
const counter = document.getElementById('counter');
const qrImg = document.getElementById('qrImg');
const qrUrl = document.getElementById('qrUrl');

const socket = io();
const bubbles = new Map();
let maxMessages = 30;

fetch('/api/info').then(r => r.json()).then(info => {
  qrUrl.textContent = info.submitUrl.replace(/^https?:\/\//, '');
  qrImg.src = '/api/qr';
  maxMessages = info.max;
});

function updateCounter() {
  const n = bubbles.size;
  counter.textContent = n === 0 ? 'Waiting for thoughts…' : `${n} message${n===1?'':'s'} on the wall`;
  toggleEmpty(n === 0);
}

function toggleEmpty(show) {
  let el = stage.querySelector('.empty');
  if (show && !el) {
    el = document.createElement('div');
    el.className = 'empty';
    el.innerHTML = '<h2>Scan the QR →</h2><p>Your words will float up here.</p>';
    stage.appendChild(el);
  } else if (!show && el) {
    el.remove();
  }
}

function pickPosition(el) {
  const pad = 40;
  const headerH = 140;
  const footerH = 70;
  const stageW = window.innerWidth;
  const stageH = window.innerHeight;
  const w = 320, h = 140;

  const placed = [...bubbles.values()].map(b => b.rect).filter(Boolean);

  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 40; i++) {
    const x = pad + Math.random() * (stageW - w - pad * 2);
    const y = headerH + Math.random() * (stageH - headerH - footerH - h);
    let minDist = Infinity;
    for (const r of placed) {
      const dx = (x + w/2) - (r.x + r.w/2);
      const dy = (y + h/2) - (r.y + r.h/2);
      const d = Math.hypot(dx, dy);
      if (d < minDist) minDist = d;
    }
    const score = placed.length ? minDist : 1000;
    if (score > bestScore) { bestScore = score; best = { x, y, w, h }; }
    if (minDist > 260) break;
  }
  return best;
}

function sizeClass(text) {
  if (text.length < 40) return 'size-s';
  if (text.length < 120) return 'size-m';
  return 'size-l';
}

function addBubble(msg) {
  if (bubbles.has(msg.id)) return;
  const el = document.createElement('div');
  el.className = `bubble ${sizeClass(msg.text)}`;
  el.style.background = msg.color;
  el.style.animationDelay = `0s, ${Math.random() * 2}s`;

  const who = document.createElement('span');
  who.className = 'who';
  who.textContent = msg.name || 'Anonymous';
  const what = document.createElement('span');
  what.className = 'what';
  what.textContent = msg.text;
  el.appendChild(who);
  el.appendChild(what);

  stage.appendChild(el);
  const pos = pickPosition(el);
  if (pos) {
    el.style.left = pos.x + 'px';
    el.style.top = pos.y + 'px';
  }
  const rotate = (Math.random() - 0.5) * 6;
  el.style.setProperty('--rot', `${rotate}deg`);
  el.style.transform = `rotate(${rotate}deg)`;

  bubbles.set(msg.id, { el, rect: pos });
  updateCounter();
}

function removeBubble(id) {
  const b = bubbles.get(id);
  if (!b) return;
  b.el.classList.add('leaving');
  bubbles.delete(id);
  setTimeout(() => b.el.remove(), 600);
  updateCounter();
}

function clearAll() {
  for (const [id] of bubbles) removeBubble(id);
}

socket.on('state:sync', ({ messages, max }) => {
  maxMessages = max;
  stage.innerHTML = '';
  bubbles.clear();
  messages.forEach(m => addBubble(m));
  updateCounter();
});

socket.on('message:new', (msg) => addBubble(msg));
socket.on('message:remove', ({ id }) => removeBubble(id));
socket.on('state:clear', () => clearAll());
socket.on('state:config', ({ max }) => { maxMessages = max; });

window.addEventListener('resize', () => {
  for (const [id, b] of bubbles) {
    const pos = pickPosition(b.el);
    if (pos) {
      b.el.style.left = pos.x + 'px';
      b.el.style.top = pos.y + 'px';
      b.rect = pos;
    }
  }
});

updateCounter();
