# Goo Goo Clash · LA Venue Briefing

Internal briefing site — research for a one-day LA playtest venue rental for **Goo Goo Clash** (SIGGRAPH 2026 Immersive Pavilion, July 20–23).

Password-gated, content encrypted client-side via AES-GCM (PBKDF2-SHA256, 250k iters).

## Local

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Edit content

Edit `content.json`, then re-encrypt:

```bash
node encrypt.mjs <password>
```

This produces `payload.json` which is what the page actually fetches & decrypts.

## Deploy (GitHub Pages)

1. Repo → Settings → Pages → Deploy from `main` branch (root).
2. URL pattern: `https://<user>.github.io/<repo>/`

## Stack

- Static HTML / CSS / vanilla JS (no build).
- Web Crypto API for password-based decryption.
- Brand inherits from `googoo-clash-web` design system.

## Files

- `index.html` — login gate + section scaffolding
- `styles.css` — design system (Russo One, Chakra Petch, JetBrains Mono)
- `app.js` — gate flow, decryption, content rendering
- `encrypt.mjs` — Node script to re-encrypt `content.json` → `payload.json`
- `content.json` — plaintext source (gitignored, do not commit)
- `payload.json` — committed ciphertext
