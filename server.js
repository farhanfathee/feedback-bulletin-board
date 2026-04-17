const express = require('express');
const http = require('http');
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

const config = require('./lib/config');
const FeedbackQueue = require('./lib/queue');
const { sanitize, cleanProfanity, randomColor, RateLimiter } = require('./lib/filter');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const queue = new FeedbackQueue(config.MAX_MESSAGES);
const limiter = new RateLimiter(config.RATE_LIMIT_MS);
let moderationEnabled = config.PROFANITY_FILTER;

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.socket.remoteAddress
    || 'unknown';
}

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return 'localhost';
}

app.post('/api/message', (req, res) => {
  const ip = getClientIp(req);
  const rl = limiter.check(ip);
  if (!rl.ok) {
    return res.status(429).json({
      error: `Too fast! Wait ${Math.ceil(rl.wait / 1000)}s.`
    });
  }

  let text = sanitize(req.body.text, config.MAX_CHARS);
  let name = sanitize(req.body.name, config.MAX_NAME_CHARS);

  if (!text) return res.status(400).json({ error: 'Message is empty.' });

  if (moderationEnabled) {
    text = cleanProfanity(text);
    if (name) name = cleanProfanity(name);
  }

  const { added, removed } = queue.add({
    text, name: name || 'Anonymous', color: randomColor()
  });

  io.emit('message:new', added);
  if (removed) io.emit('message:remove', { id: removed.id });

  res.json({ ok: true, id: added.id });
});

function getPublicHost(req) {
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return process.env.RAILWAY_PUBLIC_DOMAIN;
  if (process.env.PUBLIC_HOST) return process.env.PUBLIC_HOST;
  const forwarded = req.headers['x-forwarded-host'] || req.headers.host;
  if (forwarded && !forwarded.includes('localhost')) return forwarded;
  return `${getLanIp()}:${config.PORT}`;
}

app.get('/api/qr', async (req, res) => {
  const host = req.query.host || getPublicHost(req);
  const proto = host.includes('localhost') || host.match(/^\d+\.\d+/) ? 'http' : 'https';
  const url = `${proto}://${host}/`;
  try {
    const png = await QRCode.toBuffer(url, {
      width: 600, margin: 2,
      color: { dark: '#0f0f1e', light: '#ffffff' }
    });
    res.type('png').send(png);
  } catch (e) {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

app.get('/api/info', (req, res) => {
  const host = getPublicHost(req);
  const proto = host.includes('localhost') || host.match(/^\d+\.\d+/) ? 'http' : 'https';
  res.json({
    submitUrl: `${proto}://${host}/`,
    count: queue.all().length,
    max: queue.maxSize,
    moderation: moderationEnabled
  });
});

function adminAuth(req, res, next) {
  const key = req.query.key || req.headers['x-admin-key'] || req.body.key;
  if (key !== config.ADMIN_KEY) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

app.post('/api/admin/clear', adminAuth, (req, res) => {
  queue.clear();
  io.emit('state:clear');
  res.json({ ok: true });
});

app.post('/api/admin/max', adminAuth, (req, res) => {
  const n = parseInt(req.body.max);
  if (!n || n < 1) return res.status(400).json({ error: 'Invalid max' });
  const removed = queue.setMaxSize(n);
  removed.forEach(r => io.emit('message:remove', { id: r.id }));
  io.emit('state:config', { max: queue.maxSize });
  res.json({ ok: true, max: queue.maxSize });
});

app.post('/api/admin/moderation', adminAuth, (req, res) => {
  moderationEnabled = !!req.body.enabled;
  res.json({ ok: true, moderation: moderationEnabled });
});

app.post('/api/admin/remove', adminAuth, (req, res) => {
  const id = parseInt(req.body.id);
  queue.items = queue.items.filter(m => m.id !== id);
  io.emit('message:remove', { id });
  res.json({ ok: true });
});

io.on('connection', (socket) => {
  socket.emit('state:sync', {
    messages: queue.all(),
    max: queue.maxSize
  });
});

server.listen(config.PORT, '0.0.0.0', () => {
  const ip = getLanIp();
  console.log(`\nFeedback Bulletin Board running`);
  console.log(`  Submit page: http://${ip}:${config.PORT}/`);
  console.log(`  Display:     http://${ip}:${config.PORT}/display.html`);
  console.log(`  Admin:       http://${ip}:${config.PORT}/admin.html?key=${config.ADMIN_KEY}`);
  console.log(`  QR (PNG):    http://${ip}:${config.PORT}/api/qr\n`);
});
