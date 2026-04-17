const form = document.getElementById('form');
const text = document.getElementById('text');
const name = document.getElementById('name');
const count = document.getElementById('count');
const btn = document.getElementById('send');
const toast = document.getElementById('toast');

text.addEventListener('input', () => {
  count.textContent = `${text.value.length} / 200`;
});

function showToast(msg, type = 'success') {
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.className = 'toast';
  }, 2600);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    text: text.value.trim(),
    name: name.value.trim()
  };
  if (!payload.text) return;

  btn.disabled = true;
  btn.textContent = 'Sending...';
  try {
    const res = await fetch('/api/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Something went wrong', 'error');
    } else {
      showToast('On the wall! ✨', 'success');
      text.value = '';
      count.textContent = '0 / 200';
    }
  } catch (err) {
    showToast('Network error. Try again.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send to wall';
  }
});
