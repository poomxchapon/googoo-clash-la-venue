// ============================================================
// GOO GOO CLASH × LA VENUE BRIEFING
// Password gate + AES-GCM payload decryption
// ============================================================

const PAYLOAD_URL = './payload.json';

// ---- Crypto helpers ---------------------------------------------------------

const enc = new TextEncoder();
const dec = new TextDecoder();

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(password, salt) {
  const baseKey = await crypto.subtle.importKey(
    'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

async function tryDecrypt(password, payload) {
  const salt = b64ToBytes(payload.salt);
  const iv = b64ToBytes(payload.iv);
  const data = b64ToBytes(payload.ciphertext);
  const key = await deriveKey(password, salt);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return JSON.parse(dec.decode(plain));
}

// ---- DOM helpers ------------------------------------------------------------

const $ = (sel) => document.querySelector(sel);
const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c == null) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
};

// ---- Renderer ---------------------------------------------------------------

function renderHero(content) {
  const root = $('#hero');
  root.innerHTML = '';
  root.append(
    el('div', { class: 'hero-meta' },
      el('span', { class: 'accent' }, content.hero.tag),
      ...content.hero.meta.map((m) => el('span', {}, m))
    ),
    el('span', { class: 'eyebrow' }, content.hero.eyebrow),
    el('h1', {}, content.hero.title),
    el('p', { class: 'hero-lead' }, content.hero.lead),
    el('div', { class: 'hero-stats' },
      ...content.hero.stats.map((s) =>
        el('div', {},
          el('div', { class: 'hero-stat-num' }, s.num),
          el('div', { class: 'hero-stat-label' }, s.label)
        )
      )
    )
  );
}

function renderTLDR(content) {
  const root = $('#tldr');
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, 'TL;DR'),
    el('h2', {}, content.tldr.title),
    el('div', { class: 'callout' },
      el('h3', {}, content.tldr.headline),
      ...content.tldr.bullets.map((b) => el('p', { html: b }))
    )
  );
}

function renderVenues(content) {
  const root = $('#venues');
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, 'Shortlist'),
    el('h2', {}, 'Top Venue Picks'),
    el('p', { class: 'muted' }, content.venues.intro),
    el('div', { class: 'grid' },
      ...content.venues.list.map((v, i) => {
        const card = el('div', { class: 'card' + (v.pick ? ' is-pick' : '') });
        card.append(
          el('div', { class: 'card-rank' }, `#${String(i + 1).padStart(2, '0')} · ${v.category}`),
          el('div', { class: 'card-title' }, v.name),
          el('div', { class: 'card-sub' }, v.neighborhood)
        );
        const dl = el('dl');
        for (const row of v.specs) {
          dl.append(
            el('div', { class: 'card-row' },
              el('dt', {}, row.label),
              el('dd', {}, row.value)
            )
          );
        }
        card.append(dl);
        if (v.note) card.append(el('div', { class: 'card-note' }, v.note));
        if (v.url) {
          card.append(
            el('a', { class: 'card-link', href: v.url, target: '_blank', rel: 'noopener' },
              'Visit', '↗'
            )
          );
        }
        return card;
      })
    )
  );
}

function renderTable(content) {
  const root = $('#compare');
  root.innerHTML = '';
  const tbl = el('table');
  const thead = el('thead', {}, el('tr', {}, ...content.compare.cols.map((c) => el('th', {}, c))));
  const tbody = el('tbody');
  for (const row of content.compare.rows) {
    const tr = el('tr');
    for (const cell of row) {
      if (typeof cell === 'object' && cell.pill) {
        tr.append(el('td', {}, el('span', { class: `pill ${cell.pill}` }, cell.text)));
      } else {
        tr.append(el('td', { html: cell }));
      }
    }
    tbody.append(tr);
  }
  tbl.append(thead, tbody);
  root.append(
    el('span', { class: 'eyebrow' }, 'Decision Matrix'),
    el('h2', {}, 'Side-by-Side'),
    el('div', { class: 'table-wrap' }, tbl)
  );
}

function renderLogistics(content) {
  const root = $('#logistics');
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, 'Operations'),
    el('h2', {}, content.logistics.title),
    el('p', { class: 'muted' }, content.logistics.intro),
    el('div', { class: 'two-col' },
      ...content.logistics.blocks.map((b) =>
        el('div', {},
          el('h3', {}, b.title),
          el('ul', { class: 'bullets' }, ...b.items.map((i) => el('li', { html: i })))
        )
      )
    )
  );
}

function renderTimeline(content) {
  const root = $('#timeline');
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, 'Critical Path' ),
    el('h2', {}, content.timeline.title),
    el('p', { class: 'muted' }, content.timeline.intro),
    el('div', { class: 'timeline' },
      ...content.timeline.items.map((t) =>
        el('div', { class: 'timeline-item' },
          el('div', { class: 'timeline-when' }, t.when),
          el('div', { class: 'timeline-what' },
            el('strong', {}, t.what),
            t.detail || ''
          )
        )
      )
    )
  );
}

function renderRecommend(content) {
  const root = $('#recommend');
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, 'Friday Recommendation'),
    el('h2', {}, content.recommend.title),
    ...content.recommend.paragraphs.map((p) => el('p', { html: p })),
    el('div', { class: 'callout' },
      el('h3', {}, 'Next Steps'),
      el('ul', { class: 'bullets' }, ...content.recommend.next.map((n) => el('li', { html: n })))
    )
  );
}

function renderMetaPlay(content) {
  const root = $('#metaPlay');
  if (!content.metaPlay) return;
  const m = content.metaPlay;
  root.innerHTML = '';
  root.append(
    el('span', { class: 'eyebrow' }, m.eyebrow),
    el('h2', {}, m.title),
    el('p', { html: m.intro })
  );
  // Sequence callout
  if (m.callout) {
    const tl = el('div', { class: 'timeline' },
      ...m.callout.steps.map((t) =>
        el('div', { class: 'timeline-item' },
          el('div', { class: 'timeline-when' }, t.when),
          el('div', { class: 'timeline-what' },
            el('strong', {}, t.what),
            el('span', { html: t.detail || '' })
          )
        )
      )
    );
    root.append(
      el('div', { class: 'callout' },
        el('h3', {}, m.callout.title),
        tl
      )
    );
  }
  // Tier groups
  for (const tier of m.tiers || []) {
    root.append(
      el('h3', { class: 'meta-tier-h' }, tier.tier),
      el('div', { class: 'grid' },
        ...tier.people.map((p) => {
          const card = el('div', { class: 'card' });
          card.append(
            el('div', { class: 'card-title' }, p.name),
            el('div', { class: 'card-sub' }, p.role),
            el('p', { class: 'small', html: p.why })
          );
          const dl = el('dl');
          dl.append(
            el('div', { class: 'card-row' }, el('dt', {}, 'Channel'), el('dd', {}, p.channel)),
            el('div', { class: 'card-row' }, el('dt', {}, 'Reply rate'), el('dd', {}, p.rate))
          );
          card.append(dl);
          return card;
        })
      )
    );
  }
  // Don't waste
  if (m.dontWaste) {
    root.append(
      el('div', { class: 'callout callout-warn' },
        el('h3', {}, m.dontWaste.title),
        el('ul', { class: 'bullets' }, ...m.dontWaste.items.map((i) => el('li', { html: i })))
      )
    );
  }
  // Emails
  if (m.emails) {
    root.append(
      el('h3', { class: 'meta-tier-h' }, m.emails.title),
      el('p', { class: 'muted', html: m.emails.intro }),
      el('div', { class: 'grid' },
        ...m.emails.items.map((e) =>
          el('div', { class: 'card' },
            el('div', { class: 'card-sub' }, 'TO · ' + e.to),
            el('div', { class: 'card-title', style: 'font-size:16px' }, e.subject),
            el('p', { class: 'small', html: '"' + e.snippet + '"' })
          )
        )
      )
    );
  }
  // Checklist
  if (m.okrr) {
    root.append(
      el('div', { class: 'callout' },
        el('h3', {}, m.okrr.title),
        el('ul', { class: 'bullets' }, ...m.okrr.items.map((i) => el('li', { html: i })))
      )
    );
  }
}

function render(content) {
  document.title = content.meta.title;
  renderHero(content);
  renderTLDR(content);
  renderVenues(content);
  renderTable(content);
  renderLogistics(content);
  renderTimeline(content);
  renderRecommend(content);
  renderMetaPlay(content);
  document.body.classList.add('is-revealed');
}

// ---- Gate flow --------------------------------------------------------------

let payload = null;

async function loadPayload() {
  if (payload) return payload;
  const res = await fetch(PAYLOAD_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error('payload fetch failed');
  payload = await res.json();
  return payload;
}

async function unlock(password) {
  const p = await loadPayload();
  const content = await tryDecrypt(password, p);
  render(content);
  $('#gate').classList.add('is-unlocked');
  try { sessionStorage.setItem('ggcla_pw', password); } catch (_) {}
}

function flashError(input, errEl, msg) {
  errEl.textContent = msg;
  errEl.classList.add('is-visible');
  input.classList.add('is-shake');
  setTimeout(() => input.classList.remove('is-shake'), 400);
}

document.addEventListener('DOMContentLoaded', async () => {
  const form = $('#gateForm');
  const input = $('#gateInput');
  const btn = $('#gateBtn');
  const errEl = $('#gateErr');

  // Try restore from session
  const saved = (() => { try { return sessionStorage.getItem('ggcla_pw'); } catch { return null; } })();
  if (saved) {
    try { await unlock(saved); return; } catch (_) { /* fallthrough */ }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = input.value.trim().toLowerCase();
    if (!pw) return;
    btn.disabled = true;
    errEl.classList.remove('is-visible');
    try {
      await unlock(pw);
    } catch (err) {
      flashError(input, errEl, '› access denied — invalid key');
      input.value = '';
    } finally {
      btn.disabled = false;
    }
  });

  input.focus();
});
