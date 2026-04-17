# Feedback Bulletin Board

A real-time floating-bubble feedback wall for live events. Attendees scan a QR code on their phone, type a thought, and it pops onto the big screen instantly as a floating coloured bubble.

## Features

- Mobile-friendly submit page (QR target)
- Large-screen display with floating, colourful bubbles, pop-in/pop-out animations, FIFO when full
- Real-time via Socket.io (low latency, many concurrent users)
- Admin panel: clear all, remove individual, adjust max, toggle profanity filter
- Rate limiting (1 message / 5s per IP) + profanity filter + char limit
- Built-in QR code generator (no external service)
- In-memory only — no database to set up

## Folder structure

```
feedback-bulletin-board/
├── server.js                 # Express + Socket.io server
├── package.json
├── lib/
│   ├── config.js             # tunables
│   ├── queue.js              # FIFO queue
│   └── filter.js             # sanitization, profanity, rate limit
└── public/
    ├── index.html            # mobile submit page (QR target)
    ├── display.html          # big-screen wall
    ├── admin.html            # admin panel
    ├── css/
    │   ├── submit.css
    │   └── display.css
    └── js/
        ├── submit.js
        ├── display.js
        └── admin.js
```

## Setup

```bash
npm install
npm start
```

The server prints the local URLs on boot, e.g.:

```
Submit page: http://192.168.1.42:3000/
Display:     http://192.168.1.42:3000/display.html
Admin:       http://192.168.1.42:3000/admin.html?key=change-me
QR (PNG):    http://192.168.1.42:3000/api/qr
```

## Running the event

1. **Start the server** on a laptop connected to the same Wi-Fi as attendees.
2. **Open `/display.html`** on the TV / projector in full-screen (F11).
3. **Point phones at the QR** — the display shows the QR in the top-right; you can also hit `/api/qr` to print a larger one.
4. **Open `/admin.html?key=<ADMIN_KEY>`** on a second device to moderate.

### Environment variables

| Var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port |
| `MAX_MESSAGES` | `30` | Max bubbles on wall before FIFO kicks in |
| `ADMIN_KEY` | `change-me` | Admin auth key — **change this** |

Example:

```bash
PORT=8080 MAX_MESSAGES=40 ADMIN_KEY=secret123 npm start
```

On Windows PowerShell:

```powershell
$env:ADMIN_KEY="secret123"; $env:MAX_MESSAGES=40; npm start
```

## Deploy to cloud

Any Node host works. For Render/Railway/Fly:

1. Push the repo.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set env var `ADMIN_KEY`.

Socket.io works out of the box on these — no extra config needed.

## Generating a printable QR

Visit `http://<host>/api/qr` to get a 600×600 PNG. Save and print, or pass a custom host:

```
/api/qr?host=mywall.example.com
```

## Tech

- Node.js + Express + Socket.io
- Vanilla HTML/CSS/JS on the frontend (no build step)
- In-memory queue (cleared on restart — intentional for events)
