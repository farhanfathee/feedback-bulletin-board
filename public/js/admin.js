const params = new URLSearchParams(location.search);
const key = params.get('key') || prompt('Admin key:') || '';

const maxInput = document.getElementById('maxInput');
const saveMax = document.getElementById('saveMax');
const modToggle = document.getElementById('modToggle');
const clearBtn = document.getElementById('clearBtn');
const msgs = document.getElementById('msgs');
const toast = document.getElementById('toast');

const socket = io();
const state = new Map();

function showToast(msg, type = 'success') {
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { toast.className = 'toast'; }, 2200);
}

async function api(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
    body: JSON.stringify(body || {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    showToast(data.error || 'Request failed', 'error');
    throw new Error(data.error);
  }
  return data;
}

function render() {
  msgs.innerHTML = '';
  if (state.size === 0) {
    msgs.innerHTML = '<div class="msg-item" style="color:var(--muted);border:none;">No messages yet.</div>';
    return;
  }
  for (const m of [...state.values()].reverse()) {
    const row = document.createElement('div');
    row.className = 'msg-item';
    const t = document.createElement('div');
    t.className = 'msg-text';
    const b = document.createElement('b');
    b.textContent = m.name;
    t.appendChild(b);
    t.appendChild(document.createTextNode(m.text));
    const btn = document.createElement('button');
    btn.textContent = 'Remove';
    btn.onclick = () => api('/api/admin/remove', { id: m.id }).catch(() => {});
    row.appendChild(t);
    row.appendChild(btn);
    msgs.appendChild(row);
  }
}

fetch('/api/info').then(r => r.json()).then(info => {
  maxInput.value = info.max;
  modToggle.checked = info.moderation;
});

saveMax.onclick = async () => {
  const n = parseInt(maxInput.value);
  if (!n) return;
  await api('/api/admin/max', { max: n });
  showToast(`Max set to ${n}`);
};

modToggle.onchange = async () => {
  await api('/api/admin/moderation', { enabled: modToggle.checked });
  showToast(`Moderation ${modToggle.checked ? 'on' : 'off'}`);
};

clearBtn.onclick = async () => {
  if (!confirm('Clear all messages from the wall?')) return;
  await api('/api/admin/clear');
  showToast('Wall cleared');
};

socket.on('state:sync', ({ messages }) => {
  state.clear();
  messages.forEach(m => state.set(m.id, m));
  render();
});
socket.on('message:new', (m) => { state.set(m.id, m); render(); });
socket.on('message:remove', ({ id }) => { state.delete(id); render(); });
socket.on('state:clear', () => { state.clear(); render(); });
