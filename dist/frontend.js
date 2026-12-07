// Janitor Home — a JanitorAI-style home screen for Lumiverse.
//  • Recent chats as a left-to-right "Continue" row
//  • Your installed bots in a paged two-column grid with tags, sorts and search
//  • Discover: search JannyAI (JanitorAI's public index) and Chub, import in one tap

const API = '/api/v1'
const PREFS_KEY = 'janny_home:prefs'
const IMPORTED_KEY = 'janny_home:imported'
const PAGE_SIZE = 24

const JANNY_SEARCH = 'https://search.jannyai.com/multi-search'
// Public read-only search key served by JannyAI's own web client. It can rotate;
// paste a fresh one in the drawer tab settings if Discover stops working.
const JANNY_DEFAULT_TOKEN = '88a6463b66e04fb07ba87ee3db06af337f492ce511d93df6e2d2968cb2ff2b30'
const JANNY_IMG = 'https://image.jannyai.com/bot-avatars/'
const CHUB_API = 'https://gateway.chub.ai'
const CHUB_AVATAR = 'https://avatars.charhub.io/avatars/'

const JANNY_TAGS = {
  1: ['Male', '👦'], 2: ['Female', '👩'], 3: ['Non-binary', '🧑'], 4: ['Celebrity', '🌟'],
  5: ['OC', '🧑‍🎨'], 6: ['Fictional', '📚'], 7: ['Real', '🌍'], 8: ['Game', '🎮'],
  9: ['Anime', '📺'], 10: ['Historical', '🏛️'], 11: ['Royalty', '👑'], 12: ['Detective', '🕵️'],
  13: ['Hero', '🦸'], 14: ['Villain', '🦹'], 15: ['Magical', '🔮'], 16: ['Non-human', '🦄'],
  17: ['Monster', '👹'], 18: ['Monster Girl', '🐍'], 19: ['Alien', '👽'], 20: ['Robot', '🤖'],
  21: ['Politics', '🏛'], 22: ['Vampire', '🧛'], 23: ['Giant', '🗿'], 24: ['OpenAI', '🧠'],
  25: ['Elf', '🧝'], 26: ['Multiple', '👭'], 27: ['VTuber', '🎙️'], 28: ['Dominant', '⛓️'],
  29: ['Submissive', '🙇'], 30: ['Scenario', '🪢'], 31: ['Pokemon', '⚡'], 32: ['Assistant', '🛎️'],
  34: ['Non-English', '🈳'], 36: ['Philosophy', '🤔'], 38: ['RPG', '🎲'], 39: ['Religion', '🙏'],
  41: ['Books', '📖'], 42: ['AnyPOV', '👤'], 43: ['Angst', '💔'], 44: ['Demi-Human', '🐺'],
  45: ['Enemies to Lovers', '⚔️'], 46: ['Smut', '❤️‍🔥'], 47: ['MLM', '💑'], 48: ['WLW', '👩‍❤️‍👩'],
  49: ['Action', '💥'], 50: ['Romance', '🌹'], 51: ['Horror', '🩸'], 52: ['Slice of Life', '☕'],
  53: ['Fantasy', '🐉'], 54: ['Drama', '🎭'], 55: ['Comedy', '😂'], 56: ['Mystery', '🔎'],
  57: ['Sci-Fi', '🚀'], 59: ['Yandere', '🔪'], 60: ['Furry', '🐾'], 61: ['Movies/TV', '🎬'],
}
const JANNY_TAG_ORDER = [2, 1, 6, 5, 46, 28, 29, 8, 9, 16, 42, 55, 30, 26, 52, 50, 45, 53, 15, 14, 13, 11, 17, 18, 59, 43, 54, 57, 51, 56, 49, 44, 60, 10, 22, 25, 38, 47, 48, 61, 3, 4, 7, 12, 19, 20, 23, 27, 31, 32, 34, 36, 39, 41, 21, 24]

const CHUB_TAGS = ['Female', 'Male', 'Fantasy', 'Romance', 'Anime', 'OC', 'Roleplay', 'Scenario', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Monster Girl', 'Furry', 'Yandere', 'Villain', 'Multiple Characters', 'Slice of Life', 'Adventure', 'Game Characters', 'Dominant', 'Submissive', 'Tsundere', 'Fluff', 'Angst', 'RPG', 'Vampire', 'Elf', 'Demon', 'NSFW']

const TAG_EMOJI = Object.fromEntries(Object.values(JANNY_TAGS).map(([n, e]) => [n.toLowerCase(), e]))

const LOCAL_SORTS = [
  { id: 'recent', label: 'Recent', sort: 'recent', direction: 'desc', icon: '🕘' },
  { id: 'favorites', label: 'Favorites', sort: 'recent', direction: 'desc', filter: 'favorites', icon: '❤️' },
  { id: 'most_chats', label: 'Most chatted', sort: 'most_chats', direction: 'desc', icon: '🔥' },
  { id: 'created', label: 'Newest', sort: 'created', direction: 'desc', icon: '✨' },
  { id: 'name', label: 'A–Z', sort: 'name', direction: 'asc', icon: '🔤' },
  { id: 'discover', label: 'Shuffle', sort: 'discover', direction: 'desc', icon: '🎲' },
]

const JANNY_SORTS = [
  { id: 'newest', label: 'Newest', meili: ['createdAtStamp:desc'] },
  { id: 'relevance', label: 'Relevance', meili: [] },
  { id: 'tokens_desc', label: 'Most tokens', meili: ['totalToken:desc'] },
  { id: 'oldest', label: 'Oldest', meili: ['createdAtStamp:asc'] },
]
const CHUB_SORTS = [
  { id: 'trending_downloads', label: 'Trending' },
  { id: 'download_count', label: 'Popular' },
  { id: 'star_count', label: 'Most stars' },
  { id: 'created_at', label: 'Latest' },
  { id: 'last_activity_at', label: 'Recently updated' },
  { id: 'n_tokens', label: 'Most tokens' },
  { id: 'default', label: 'Relevance' },
]
const MIN_TOKENS = [0, 500, 1000, 2000, 4000]

// ───────────────────────── helpers ─────────────────────────

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function stripHtml(v) {
  const t = document.createElement('template')
  t.innerHTML = String(v || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n')
  return String(t.content.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

function fmtNum(n) {
  const x = Number(n)
  if (!Number.isFinite(x) || x <= 0) return '0'
  if (x >= 1e6) return (x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'm'
  if (x >= 1e3) return (x / 1e3).toFixed(x >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k'
  return String(Math.round(x))
}

function timeAgo(sec) {
  const ms = Number(sec) > 1e12 ? Number(sec) : Number(sec) * 1000
  if (!Number.isFinite(ms) || ms <= 0) return ''
  const d = Math.max(0, (Date.now() - ms) / 1000)
  if (d < 60) return 'just now'
  const units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']]
  for (const [s, name] of units) {
    if (d >= s) { const n = Math.floor(d / s); return `${n} ${name}${n === 1 ? '' : 's'} ago` }
  }
  return ''
}

function slugify(v) {
  return String(v || 'character').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'character'
}

function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback } catch { return fallback }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ }
}

// Tiny markdown → HTML for Chub notes (result is DOMPurify-sanitized by ctx.dom.inject)
function miniMarkdown(src) {
  let s = esc(src)
  s = s.replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, '<img src="$2" alt="$1">')
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
  s = s.replace(/^#{1,6}\s*(.+)$/gm, '<b>$1</b>')
  return s.replace(/\n/g, '<br>')
}

const ICONS = {
  search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h12v9H9l-4 3v-3H4z"/><path d="M16 9h4v8h-1v3l-4-3h-5v-2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  books: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z"/></svg>',
  chevDown: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>',
  swap: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg>',
}

// ───────────────────────── styles ─────────────────────────

const CSS = `
.jh-root {
  --jh-accent: var(--lumiverse-primary, #a066d3);
  --jh-gold: #e7b94e;
  --jh-card: color-mix(in srgb, var(--jh-accent) 18%, #15101f);
  --jh-panel: color-mix(in srgb, var(--lumiverse-bg, #26262c) 94%, transparent);
  --jh-text: var(--lumiverse-text, #f2eefa);
  --jh-dim: var(--lumiverse-text-muted, #b6adc4);
  --jh-border: var(--lumiverse-border, rgba(255,255,255,.12));
  position: absolute; inset: 0; z-index: 30; overflow-y: auto; overflow-x: hidden;
  background: var(--jh-panel); color: var(--jh-text);
  -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
  font-size: calc(15px * var(--lumiverse-font-scale, 1));
}
.jh-root *, .jh-modal * { box-sizing: border-box; }
.jh-wrap { max-width: 1180px; margin: 0 auto; padding: 0 14px 90px; }
.jh-top {
  position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 10px;
  padding: 12px 14px; margin: 0 -14px 6px;
  background: color-mix(in srgb, var(--lumiverse-bg, #26262c) 88%, transparent);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--jh-border);
}
.jh-logo {
  width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; flex: none;
  background: linear-gradient(135deg, var(--jh-accent), color-mix(in srgb, var(--jh-accent) 40%, #ff7ad9));
  color: #fff; font-weight: 800; font-size: 18px; box-shadow: 0 4px 16px color-mix(in srgb, var(--jh-accent) 45%, transparent);
}
.jh-title { font-weight: 800; font-size: 1.15em; letter-spacing: .02em; flex: 1; min-width: 0; }
.jh-iconbtn {
  width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none;
  border: 1px solid var(--jh-border); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.04));
  color: var(--jh-text); cursor: pointer;
}
.jh-iconbtn:hover { border-color: var(--jh-accent); }

.jh-h { display: flex; align-items: baseline; gap: 10px; margin: 18px 2px 10px; }
.jh-h b { font-size: 1.25em; font-family: Georgia, 'Times New Roman', serif; }
.jh-h small { color: var(--jh-dim); font-size: .8em; text-transform: uppercase; letter-spacing: .14em; }

/* Continue row */
.jh-row {
  display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory;
  padding: 2px 2px 12px; margin: 0 -14px; padding-left: 14px; padding-right: 14px;
  scrollbar-width: thin;
}
.jh-cont {
  flex: 0 0 min(86vw, 420px); scroll-snap-align: start; display: grid;
  grid-template-columns: 112px 1fr; gap: 12px; padding: 10px; border-radius: 16px; cursor: pointer;
  border: 2px solid color-mix(in srgb, var(--jh-accent) 70%, transparent);
  background: linear-gradient(120deg, color-mix(in srgb, var(--jh-accent) 30%, #120c1c), #150f22 70%);
  position: relative; text-align: left; color: inherit; font: inherit;
}
.jh-cont:hover { border-color: var(--jh-accent); }
.jh-cont img, .jh-cont .jh-noimg { width: 112px; height: 150px; object-fit: cover; border-radius: 11px; background: #0d0915; }
.jh-cont-info { display: flex; flex-direction: column; min-width: 0; gap: 6px; padding: 2px 0; }
.jh-cont-name { font-size: 1.1em; font-weight: 700; letter-spacing: .02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-cont-chat { color: var(--jh-dim); font-size: .85em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-cont-meta { display: flex; align-items: center; gap: 6px; color: var(--jh-dim); font-size: .85em; }
.jh-cont-btn {
  margin-top: auto; align-self: flex-end; padding: 9px 18px; border-radius: 12px; font-weight: 700;
  background: color-mix(in srgb, var(--jh-accent) 55%, #2a1748); color: #fff; letter-spacing: .03em;
}
.jh-cont-more { flex: 0 0 120px; display: grid; place-items: center; border-radius: 16px; border: 2px dashed var(--jh-border); color: var(--jh-dim); cursor: pointer; background: none; font: inherit; }
.jh-empty { color: var(--jh-dim); padding: 18px 4px; }

/* Tabs / segmented */
.jh-seg {
  display: inline-flex; gap: 4px; padding: 5px; border-radius: 18px;
  border: 1px solid var(--jh-border); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.04));
  max-width: 100%; overflow-x: auto; scrollbar-width: none;
}
.jh-seg::-webkit-scrollbar { display: none; }
.jh-seg button {
  display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;
  padding: 9px 15px; border-radius: 14px; border: 1px solid transparent; background: none;
  color: var(--jh-dim); font: inherit; font-weight: 600; cursor: pointer;
}
.jh-seg button.on {
  color: #fff; background: color-mix(in srgb, var(--jh-accent) 55%, transparent);
  border-color: color-mix(in srgb, var(--jh-accent) 80%, white 10%);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--jh-accent) 35%, transparent);
}
.jh-maintabs { margin: 22px 0 12px; display: flex; }
.jh-maintabs .jh-seg { font-size: 1.05em; }

.jh-controls { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }
.jh-search {
  display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 48px; border-radius: 24px;
  border: 1px solid var(--jh-border); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.04)); color: var(--jh-dim);
}
.jh-search input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--jh-text); font: inherit; font-size: 1.05em; }
.jh-search button { background: none; border: 0; color: var(--jh-dim); font: inherit; cursor: pointer; }
.jh-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.jh-select {
  height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--jh-border);
  background: var(--lumiverse-bg-elevated, #2c2c33); color: var(--jh-text); font: inherit;
}

/* Tag cloud */
.jh-tags { position: relative; display: flex; flex-wrap: wrap; gap: 8px; padding-right: 64px; max-height: 40px; overflow: hidden; }
.jh-tags.open { max-height: none; }
.jh-tag {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 11px;
  border: 1px solid color-mix(in srgb, var(--jh-gold) 45%, transparent); background: transparent;
  color: var(--jh-gold); font: inherit; font-weight: 600; cursor: pointer; white-space: nowrap;
}
.jh-tag.hash { color: color-mix(in srgb, var(--jh-accent) 55%, #ffd2f6); border-color: color-mix(in srgb, var(--jh-accent) 55%, transparent); }
.jh-tag.on { background: color-mix(in srgb, var(--jh-accent) 55%, transparent); border-color: var(--jh-accent); color: #fff; }
.jh-tag-toggle {
  position: absolute; right: 0; top: 0; width: 56px; height: 40px; border-radius: 12px; display: grid; place-items: center;
  background: var(--lumiverse-bg-elevated, #3a3a42); border: 1px solid var(--jh-border); color: var(--jh-text); cursor: pointer;
  transition: transform .15s;
}
.jh-tags.open .jh-tag-toggle svg { transform: rotate(180deg); }

/* Count + pager */
.jh-countbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin: 12px 0 8px; }
.jh-count { padding: 8px 14px; border-radius: 20px; border: 1px solid var(--jh-border); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.04)); font-variant-numeric: tabular-nums; }
.jh-pager { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; margin: 6px 0; }
.jh-pager button { min-width: 38px; height: 40px; padding: 0 8px; border-radius: 12px; border: 0; background: none; color: var(--jh-text); font: inherit; font-size: 1.05em; cursor: pointer; }
.jh-pager button.on { background: var(--lumiverse-fill-hover, rgba(255,255,255,.14)); font-weight: 700; }
.jh-pager button:disabled { opacity: .35; cursor: default; }
.jh-pager span { padding: 0 6px; color: var(--jh-dim); }

/* Bot cards */
.jh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(46%, 220px), 1fr)); gap: 12px; }
@media (min-width: 900px) { .jh-grid { grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); } }
.jh-card {
  display: flex; flex-direction: column; min-width: 0; border-radius: 16px; overflow: hidden; cursor: pointer;
  border: 2px solid color-mix(in srgb, var(--jh-accent) 75%, transparent);
  background: linear-gradient(180deg, color-mix(in srgb, var(--jh-accent) 30%, #1c1029) 0%, #1a0f2b 40%, #140b22 100%);
  color: inherit; font: inherit; text-align: left; padding: 0; transition: transform .12s, border-color .12s;
}
.jh-card:hover { transform: translateY(-2px); border-color: var(--jh-accent); }
.jh-card-title {
  padding: 11px 12px 9px; font-weight: 600; font-size: 1.02em; letter-spacing: .04em;
  color: color-mix(in srgb, var(--jh-accent) 35%, #ffd6f5);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.jh-card-img { position: relative; margin: 0 2px; aspect-ratio: 1 / 1; background: #0d0915; border-radius: 12px; overflow: hidden; }
.jh-card-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
.jh-noimg { display: grid; place-items: center; width: 100%; height: 100%; font-size: 2.2em; font-weight: 800; color: color-mix(in srgb, var(--jh-accent) 60%, white); background: radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--jh-accent) 40%, transparent), #120b1c); }
.jh-badge {
  position: absolute; right: -2px; top: 10px; display: flex; gap: 10px; align-items: center;
  padding: 5px 10px; border-radius: 9px 0 0 9px; font-size: .85em; font-weight: 600; color: #fff;
  background: color-mix(in srgb, var(--jh-accent) 85%, #4a1d8a); box-shadow: 0 2px 8px rgba(0,0,0,.35);
}
.jh-badge span { display: inline-flex; align-items: center; gap: 4px; }
.jh-fav { position: absolute; left: 8px; top: 8px; font-size: 1.1em; filter: drop-shadow(0 1px 2px rgba(0,0,0,.6)); }
.jh-card-body { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px 12px; flex: 1; }
.jh-creator { color: color-mix(in srgb, var(--jh-accent) 45%, #d9c8ff); font-weight: 600; font-size: .9em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-desc { color: var(--jh-dim); font-size: .88em; line-height: 1.38; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; font-style: italic; }
.jh-ctags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: auto; }
.jh-ctags span { padding: 3px 8px; border-radius: 8px; font-size: .75em; border: 1px solid color-mix(in srgb, var(--jh-gold) 35%, transparent); color: var(--jh-gold); white-space: nowrap; }
.jh-skel { border-radius: 16px; height: 330px; background: linear-gradient(90deg, rgba(255,255,255,.04), rgba(255,255,255,.09), rgba(255,255,255,.04)); background-size: 200% 100%; animation: jh-sh 1.2s infinite linear; }
@keyframes jh-sh { to { background-position: -200% 0; } }
.jh-status { color: var(--jh-dim); padding: 14px 2px; }
.jh-status.err { color: var(--lumiverse-danger, #ff8d8d); }

/* Detail modal */
.jh-modal { color: var(--lumiverse-text, #f2eefa); }
.jh-d-hero { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 16px; }
@media (max-width: 620px) { .jh-d-hero { grid-template-columns: 1fr; } }
.jh-d-img { width: 100%; border-radius: 14px; aspect-ratio: 3 / 4; object-fit: cover; background: #0d0915; border: 2px solid color-mix(in srgb, var(--lumiverse-primary, #a066d3) 70%, transparent); }
.jh-d-info { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.jh-d-name { font-size: 1.5em; font-weight: 800; color: color-mix(in srgb, var(--lumiverse-primary, #a066d3) 35%, #ffd6f5); letter-spacing: .02em; }
.jh-d-by { display: inline-flex; align-self: flex-start; padding: 6px 14px; border-radius: 12px; border: 2px solid #c9a23c; color: var(--lumiverse-text-muted, #ccc); background: rgba(0,0,0,.3); }
.jh-d-by b { color: #7fb4ff; margin-left: 4px; }
.jh-d-stats { display: flex; flex-wrap: wrap; gap: 8px; color: var(--lumiverse-text-muted, #bbb); font-size: .9em; }
.jh-d-stats span { padding: 4px 10px; border-radius: 10px; background: var(--lumiverse-fill-subtle, rgba(255,255,255,.05)); }
.jh-d-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.jh-d-tags span { padding: 5px 11px; border-radius: 10px; border: 1px solid rgba(231,185,78,.45); color: #e7b94e; font-weight: 600; font-size: .9em; }
.jh-d-actions { display: flex; flex-direction: column; gap: 9px; margin-top: 6px; }
.jh-btn {
  display: inline-flex; justify-content: center; align-items: center; gap: 8px; padding: 13px 16px; border-radius: 14px;
  border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.06));
  color: var(--lumiverse-text, #fff); font: inherit; font-weight: 700; font-size: 1.02em; cursor: pointer; text-decoration: none;
}
.jh-btn.primary { background: color-mix(in srgb, var(--lumiverse-primary, #a066d3) 60%, #2b1550); border-color: var(--lumiverse-primary, #a066d3); color: #fff; }
.jh-btn:disabled { opacity: .55; cursor: default; }
.jh-d-section { margin-top: 16px; padding: 14px; border-radius: 14px; background: rgba(0,0,0,.22); border: 1px solid var(--lumiverse-border, rgba(255,255,255,.1)); }
.jh-d-section h4 { margin: 0 0 8px; font-size: .78em; letter-spacing: .14em; text-transform: uppercase; color: var(--lumiverse-text-muted, #aaa); }
.jh-d-notes { line-height: 1.5; overflow-wrap: anywhere; white-space: normal; }
.jh-d-notes img { max-width: 100%; height: auto; border-radius: 8px; }
.jh-d-notes.pre { white-space: pre-wrap; }
.jh-d-last { display: flex; flex-direction: column; gap: 4px; }
.jh-d-last em { color: var(--lumiverse-text-muted, #bbb); font-size: .92em; }

/* Toast */
.jh-toast {
  position: fixed; left: 50%; bottom: 28px; z-index: 100000; transform: translate(-50%, 20px); opacity: 0; pointer-events: none;
  max-width: min(92vw, 480px); padding: 12px 16px; border-radius: 14px; font-weight: 600; line-height: 1.35;
  background: #2a1d3d; color: #fff; border: 1px solid var(--lumiverse-primary, #a066d3); box-shadow: 0 10px 30px rgba(0,0,0,.45);
  transition: opacity .2s, transform .2s;
}
.jh-toast.show { opacity: 1; transform: translate(-50%, 0); }
.jh-toast[data-kind=error] { border-color: var(--lumiverse-danger, #ff7a7a); }
.jh-toast[data-kind=success] { border-color: var(--lumiverse-success, #6fdc8c); }

/* Settings tab */
.jh-settings { padding: 14px; display: flex; flex-direction: column; gap: 14px; color: var(--lumiverse-text); }
.jh-settings label { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.jh-settings input[type=text] { width: 100%; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--lumiverse-border); background: var(--lumiverse-fill); color: var(--lumiverse-text); font: inherit; font-size: .85em; }
.jh-settings p { margin: 0; color: var(--lumiverse-text-muted); font-size: .85em; line-height: 1.45; }
`

// ───────────────────────── setup ─────────────────────────

export function setup(ctx) {
  const cleanups = []
  const removeStyle = ctx.dom.addStyle(CSS)
  cleanups.push(removeStyle)

  const defaults = {
    enabled: true, tab: 'mine', localSort: 'recent', source: 'janny',
    jannySort: 'newest', chubSort: 'trending_downloads', sfwOnly: false, minTokens: 0,
    jannyToken: '',
  }
  const prefs = { ...defaults, ...readJSON(PREFS_KEY, {}) }
  const savePrefs = () => writeJSON(PREFS_KEY, prefs)
  let imported = readJSON(IMPORTED_KEY, {})

  const state = {
    sessionHidden: false,
    recent: { items: [], loading: true, error: '' },
    mine: { q: '', tags: new Set(), page: 1, items: [], total: 0, loading: false, error: '', tagList: [], favorites: [] },
    disc: { q: '', tags: new Set(), page: 1, items: [], total: 0, loading: false, error: '' },
  }
  const reqSeq = { mine: 0, disc: 0 }

  // ── REST against Lumiverse (same-origin, session cookie) ──
  async function api(path, { method = 'GET', body, params } = {}) {
    const url = new URL(API + path, location.origin)
    if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    const res = await fetch(url.toString(), {
      method, credentials: 'include',
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    let data = null
    try { data = await res.json() } catch { /* empty */ }
    if (!res.ok) throw new Error((data && (data.error || data.message)) || `${res.status} ${res.statusText}`)
    return data
  }

  // ── Remote search: try the browser first, fall back to the backend proxy ──
  const pending = new Map()
  const unsubBackend = ctx.onBackendMessage((msg) => {
    if (!msg || msg.type !== 'jh_proxy_result') return
    const p = pending.get(msg.reqId)
    if (!p) return
    pending.delete(msg.reqId)
    if (msg.error) p.reject(new Error(msg.error))
    else p.resolve(msg)
  })
  cleanups.push(unsubBackend)

  function viaBackend(url, init) {
    return new Promise((resolve, reject) => {
      const reqId = `r${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      const timer = setTimeout(() => { pending.delete(reqId); reject(new Error('Proxy timed out')) }, 20000)
      pending.set(reqId, {
        resolve: (v) => { clearTimeout(timer); resolve(v) },
        reject: (e) => { clearTimeout(timer); reject(e) },
      })
      ctx.sendToBackend({ type: 'jh_proxy', reqId, url, init })
    })
  }

  async function remoteJson(url, init = {}) {
    try {
      const res = await fetch(url, { ...init, mode: 'cors', credentials: 'omit' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw Object.assign(new Error((data && (data.message || data.error)) || `HTTP ${res.status}`), { http: res.status })
      return data
    } catch (err) {
      if (err && err.http && err.http !== 403) throw err
      // Network/CORS failure or a Cloudflare 403 → try through the server.
      let r
      try { r = await viaBackend(url, init) } catch (e2) {
        if (String(e2.message).startsWith('PERMISSION_DENIED')) {
          throw new Error('Couldn’t reach the site from your browser. Grant this extension the “CORS proxy” permission to route searches through your Lumiverse server.')
        }
        throw err && err.message ? err : e2
      }
      let data = null
      try { data = JSON.parse(r.body) } catch { /* not json */ }
      if (r.status < 200 || r.status >= 300) throw new Error((data && (data.message || data.error)) || `HTTP ${r.status}`)
      return data
    }
  }

  // ── Navigation ──
  function navigate(path, ref, params) {
    try {
      if (ctx.host && ctx.host.surfaces && ref) { ctx.host.surfaces.invoke(ref, params); return }
    } catch { /* fall through */ }
    history.pushState({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  }
  const openChat = (chatId) => navigate(`/chat/${encodeURIComponent(chatId)}`, { kind: 'route', id: '/chat/:chatId' }, { chatId })
  const openProfile = (id) => navigate(`/characters/${encodeURIComponent(id)}`, { kind: 'route', id: '/characters/:id' }, { id })

  async function startNewChat(characterId, name) {
    const chat = await api('/chats', { method: 'POST', body: { character_id: characterId, name: `${name || 'Chat'} · ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}` } })
    openChat(chat.id)
  }

  const avatarUrl = (charId, size = 'lg') => `${API}/characters/${encodeURIComponent(charId)}/avatar?size=${size}`
  const initial = (name) => String(name || '?').trim().charAt(0).toUpperCase() || '?'
  const imgTag = (src, name, cls = '') => src
    ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fb="${esc(initial(name))}">`
    : `<div class="jh-noimg ${cls}">${esc(initial(name))}</div>`
  function onImgError(e) {
    const img = e.target
    if (!img || img.tagName !== 'IMG' || img.dataset.fb === undefined) return
    const div = document.createElement('div')
    div.className = `jh-noimg ${img.className}`
    div.textContent = img.dataset.fb
    img.replaceWith(div)
  }

  // Minimal toast (the frontend context has no toast API)
  let toastEl = null
  let toastTimer = 0
  function toast(kind, msg) {
    if (!toastEl) {
      toastEl = document.createElement('div')
      toastEl.className = 'jh-toast'
      document.body.appendChild(toastEl)
    }
    toastEl.dataset.kind = kind
    toastEl.textContent = msg
    toastEl.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastEl && toastEl.classList.remove('show'), kind === 'error' ? 6000 : 3200)
  }
  cleanups.push(() => { clearTimeout(toastTimer); toastEl?.remove(); toastEl = null })

  // ───────────── root DOM ─────────────
  const root = document.createElement('div')
  root.className = 'jh-root'
  root.setAttribute('data-janny-home', '')
  root.innerHTML = `
    <div class="jh-wrap">
      <header class="jh-top">
        <div class="jh-logo">J</div>
        <div class="jh-title">Home</div>
        <button class="jh-iconbtn" data-act="focus-search" title="Search">${ICONS.search}</button>
        <button class="jh-iconbtn" data-act="classic" title="Show the classic Lumiverse home">${ICONS.swap}</button>
      </header>

      <div class="jh-h"><b>Continue</b><small>recent chats</small></div>
      <div class="jh-row" data-recent></div>

      <div class="jh-maintabs"><div class="jh-seg" data-maintabs>
        <button data-tab="mine">${ICONS.books} My Bots</button>
        <button data-tab="disc">${ICONS.globe} Discover</button>
      </div></div>

      <section data-panel="mine">
        <div class="jh-controls">
          <div class="jh-search">${ICONS.search}<input type="search" data-q="mine" placeholder="Search your bots" autocomplete="off"><button data-act="clear-mine" hidden>Reset</button></div>
          <div class="jh-seg" data-localsorts></div>
          <div class="jh-tags" data-tags="mine"></div>
        </div>
        <div class="jh-countbar"><div class="jh-count" data-count="mine">…</div><div class="jh-pager" data-pager="mine"></div></div>
        <div class="jh-grid" data-grid="mine"></div>
        <div class="jh-status" data-status="mine" hidden></div>
        <div class="jh-pager" data-pager2="mine" style="justify-content:center;margin-top:14px"></div>
      </section>

      <section data-panel="disc" hidden>
        <div class="jh-controls">
          <div class="jh-line">
            <div class="jh-seg" data-sources>
              <button data-src="janny">🧹 JannyAI</button>
              <button data-src="chub">🍲 Chub</button>
            </div>
          </div>
          <div class="jh-search">${ICONS.search}<input type="search" data-q="disc" placeholder="Search characters" autocomplete="off"><button data-act="clear-disc" hidden>Reset</button></div>
          <div class="jh-line">
            <div class="jh-seg" data-rating>
              <button data-sfw="0">${ICONS.eye} All</button>
              <button data-sfw="1">${ICONS.eyeOff} Limited only</button>
            </div>
            <select class="jh-select" data-discsort aria-label="Sort"></select>
            <select class="jh-select" data-mintok aria-label="Minimum tokens">
              ${MIN_TOKENS.map((n) => `<option value="${n}">${n ? `≥ ${fmtNum(n)} tokens` : 'Any length'}</option>`).join('')}
            </select>
          </div>
          <div class="jh-tags" data-tags="disc"></div>
        </div>
        <div class="jh-countbar"><div class="jh-count" data-count="disc">…</div><div class="jh-pager" data-pager="disc"></div></div>
        <div class="jh-grid" data-grid="disc"></div>
        <div class="jh-status" data-status="disc" hidden></div>
        <div class="jh-pager" data-pager2="disc" style="justify-content:center;margin-top:14px"></div>
      </section>
    </div>`

  const $ = (sel) => root.querySelector(sel)
  root.addEventListener('error', onImgError, true)

  // ───────────── Recent chats ─────────────
  async function loadRecent() {
    state.recent.loading = true
    renderRecent()
    try {
      const res = await api('/chats/recent-grouped', { params: { limit: 20, offset: 0, sort: 'recent', direction: 'desc' } })
      state.recent.items = Array.isArray(res?.data) ? res.data : []
      state.recent.error = ''
    } catch (e) {
      state.recent.error = e.message
    }
    state.recent.loading = false
    renderRecent()
  }

  function renderRecent() {
    const el = $('[data-recent]')
    const r = state.recent
    if (r.loading && !r.items.length) { el.innerHTML = '<div class="jh-skel" style="flex:0 0 min(86vw,420px);height:174px"></div><div class="jh-skel" style="flex:0 0 min(86vw,420px);height:174px"></div>'; return }
    if (r.error) { el.innerHTML = `<div class="jh-empty">Couldn’t load recent chats: ${esc(r.error)}</div>`; return }
    if (!r.items.length) { el.innerHTML = '<div class="jh-empty">No chats yet — pick a bot below to start one.</div>'; return }
    el.innerHTML = r.items.map((it, i) => {
      const name = it.is_group ? (it.group_name || 'Group chat') : (it.character_name || 'Unknown')
      const src = it.character_id ? avatarUrl(it.character_id, 'lg') : ''
      return `<button class="jh-cont" data-chat="${esc(it.latest_chat_id)}" data-i="${i}">
        ${imgTag(src, name)}
        <div class="jh-cont-info">
          <div class="jh-cont-name">${it.is_group ? '👥 ' : ''}${esc(name)}</div>
          <div class="jh-cont-chat">${esc(it.latest_chat_name || '')}</div>
          <div class="jh-cont-meta">${ICONS.clock} ${esc(timeAgo(it.updated_at))}</div>
          <div class="jh-cont-meta">${ICONS.chat} ${it.chat_count || 1} chat${(it.chat_count || 1) === 1 ? '' : 's'}</div>
          <div class="jh-cont-btn">Continue</div>
        </div>
      </button>`
    }).join('')
  }

  // ───────────── My Bots ─────────────
  async function loadMineMeta() {
    try {
      const tags = await api('/characters/tags')
      state.mine.tagList = (Array.isArray(tags) ? tags : []).sort((a, b) => b.count - a.count).slice(0, 60)
    } catch { state.mine.tagList = [] }
    try {
      const fav = await api('/settings/favorites')
      state.mine.favorites = Array.isArray(fav?.value) ? fav.value : []
    } catch { state.mine.favorites = [] }
    renderMineTags()
  }

  async function loadMine() {
    const m = state.mine
    const seq = ++reqSeq.mine
    m.loading = true; m.error = ''
    renderGrid('mine')
    const sort = LOCAL_SORTS.find((s) => s.id === prefs.localSort) || LOCAL_SORTS[0]
    const params = {
      limit: PAGE_SIZE, offset: (m.page - 1) * PAGE_SIZE,
      search: m.q || undefined,
      tags: m.tags.size ? [...m.tags].join(',') : undefined,
    }
    // With a text search and the default sort, let the server rank by relevance.
    if (!(m.q && sort.id === 'recent')) { params.sort = sort.sort; params.direction = sort.direction }
    if (sort.id === 'discover') params.seed = Math.floor(Date.now() / 3600000)
    if (sort.filter === 'favorites') {
      params.filter = 'favorites'
      params.favorite_ids = m.favorites.join(',')
    }
    try {
      if (sort.filter === 'favorites' && !m.favorites.length) {
        m.items = []; m.total = 0
      } else {
        const res = await api('/characters/summary', { params })
        if (seq !== reqSeq.mine) return
        m.items = Array.isArray(res?.data) ? res.data : []
        m.total = Number(res?.total || 0)
      }
    } catch (e) {
      if (seq !== reqSeq.mine) return
      m.error = e.message; m.items = []; m.total = 0
    }
    m.loading = false
    renderGrid('mine')
  }

  function renderMineTags() {
    const el = $('[data-tags="mine"]')
    const list = state.mine.tagList
    if (!list.length) { el.innerHTML = ''; el.hidden = true; return }
    el.hidden = false
    const open = el.classList.contains('open')
    el.innerHTML = list.map(({ tag }) => {
      const emoji = TAG_EMOJI[String(tag).toLowerCase()]
      const on = state.mine.tags.has(tag)
      return `<button class="jh-tag ${emoji ? '' : 'hash'} ${on ? 'on' : ''}" data-tag="${esc(tag)}">${emoji ? `${emoji} ${esc(tag)}` : `#${esc(tag)}`}</button>`
    }).join('') + `<button class="jh-tag-toggle" data-act="tags-toggle" aria-label="More tags">${ICONS.chevDown}</button>`
    el.classList.toggle('open', open)
  }

  function renderLocalSorts() {
    $('[data-localsorts]').innerHTML = LOCAL_SORTS.map((s) =>
      `<button data-lsort="${s.id}" class="${prefs.localSort === s.id ? 'on' : ''}">${s.icon} ${s.label}</button>`).join('')
  }

  // ───────────── Discover ─────────────
  function jannyFilter() {
    const f = ['isLowQuality = false']
    if (prefs.sfwOnly) f.push('isNsfw = false')
    if (prefs.minTokens) f.push(`totalToken >= ${Number(prefs.minTokens)}`)
    for (const id of state.disc.tags) f.push(`tagIds = ${Number(id)}`)
    return f.join(' AND ')
  }

  async function searchJanny(d) {
    let sort = JANNY_SORTS.find((s) => s.id === prefs.jannySort) || JANNY_SORTS[0]
    if (sort.id === 'relevance' && !d.q) sort = JANNY_SORTS[0]
    const body = {
      queries: [{
        indexUid: 'janny-characters', q: d.q, filter: jannyFilter(), sort: sort.meili,
        hitsPerPage: PAGE_SIZE, page: d.page,
        attributesToCrop: ['description:60'], cropLength: 60,
      }],
    }
    const data = await remoteJson(JANNY_SEARCH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prefs.jannyToken || JANNY_DEFAULT_TOKEN}` },
      body: JSON.stringify(body),
    })
    const result = data?.results?.[0]
    if (!result) throw new Error('JannyAI returned an unexpected response.')
    return {
      total: Number(result.totalHits || 0),
      items: (result.hits || []).filter((h) => h && h.id).map((h) => ({
        source: 'janny', key: `janny:${h.id}`, id: String(h.id), name: h.name || 'Unnamed',
        img: h.avatar ? JANNY_IMG + h.avatar : '', creator: '',
        desc: stripHtml(h._formatted?.description || h.description || ''),
        fullDesc: h.description || '',
        tags: (h.tagIds || []).map((t) => JANNY_TAGS[t]).filter(Boolean).map(([n, e]) => ({ n, e })),
        tokens: h.totalToken, nsfw: !!h.isNsfw, created: h.createdAt || (h.createdAtStamp ? h.createdAtStamp * 1000 : 0),
        page: `https://jannyai.com/characters/${h.id}_character-${slugify(h.name)}`,
        importUrl: `https://jannyai.com/characters/${h.id}_character-${slugify(h.name)}`,
      })),
    }
  }

  async function searchChub(d) {
    const u = new URL('/search', CHUB_API)
    const sfw = prefs.sfwOnly
    const set = (k, v) => u.searchParams.set(k, String(v))
    set('search', d.q || ''); set('namespace', 'characters'); set('first', PAGE_SIZE); set('page', d.page)
    set('sort', prefs.chubSort || 'default'); set('asc', 'false'); set('nsfw', !sfw); set('nsfl', !sfw)
    set('nsfw_only', 'false'); set('include_forks', 'true'); set('count', 'true')
    if (d.tags.size) set('tags', [...d.tags].join(','))
    if (prefs.minTokens) set('min_tokens', prefs.minTokens)
    const data = await remoteJson(u.toString())
    const payload = data?.data || data || {}
    const nodes = Array.isArray(payload.nodes) ? payload.nodes : []
    return {
      total: Number(payload.count || 0) || (nodes.length < PAGE_SIZE ? (d.page - 1) * PAGE_SIZE + nodes.length : d.page * PAGE_SIZE + 1),
      items: nodes.filter((n) => n && n.fullPath).map((n) => ({
        source: 'chub', key: `chub:${n.fullPath}`, id: n.fullPath, name: n.name || 'Unnamed',
        img: `${CHUB_AVATAR}${n.fullPath}/avatar.webp`, creator: String(n.fullPath).split('/')[0],
        desc: stripHtml(n.tagline || n.description || ''),
        tags: (n.topics || []).slice(0, 12).map((t) => ({ n: t, e: TAG_EMOJI[String(t).toLowerCase()] || '' })),
        tokens: n.nTokens, chats: n.nChats, stars: n.starCount, nsfw: !!n.nsfw_image,
        created: n.createdAt,
        page: `https://chub.ai/characters/${n.fullPath}`,
        importUrl: `https://chub.ai/characters/${n.fullPath}`,
      })),
    }
  }

  async function loadDisc() {
    const d = state.disc
    const seq = ++reqSeq.disc
    d.loading = true; d.error = ''
    renderGrid('disc')
    try {
      const res = prefs.source === 'chub' ? await searchChub(d) : await searchJanny(d)
      if (seq !== reqSeq.disc) return
      d.items = res.items; d.total = res.total
    } catch (e) {
      if (seq !== reqSeq.disc) return
      d.items = []; d.total = 0
      d.error = /api key|invalid_api_key|authorization/i.test(e.message)
        ? 'JannyAI’s public search key seems to have rotated. Paste a fresh one in the Janitor Home drawer tab.'
        : e.message
    }
    d.loading = false
    renderGrid('disc')
  }

  function renderDiscControls() {
    root.querySelectorAll('[data-src]').forEach((b) => b.classList.toggle('on', b.dataset.src === prefs.source))
    root.querySelectorAll('[data-sfw]').forEach((b) => b.classList.toggle('on', (b.dataset.sfw === '1') === !!prefs.sfwOnly))
    const sorts = prefs.source === 'chub' ? CHUB_SORTS : JANNY_SORTS
    const cur = prefs.source === 'chub' ? prefs.chubSort : prefs.jannySort
    $('[data-discsort]').innerHTML = sorts.map((s) => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${s.label}</option>`).join('')
    $('[data-mintok]').value = String(prefs.minTokens || 0)
    const el = $('[data-tags="disc"]')
    const open = el.classList.contains('open')
    const tags = prefs.source === 'chub'
      ? CHUB_TAGS.map((t) => ({ v: t, label: t, e: TAG_EMOJI[t.toLowerCase()] }))
      : JANNY_TAG_ORDER.filter((id) => JANNY_TAGS[id]).map((id) => ({ v: String(id), label: JANNY_TAGS[id][0], e: JANNY_TAGS[id][1] }))
    el.innerHTML = tags.map((t) =>
      `<button class="jh-tag ${t.e ? '' : 'hash'} ${state.disc.tags.has(t.v) ? 'on' : ''}" data-tag="${esc(t.v)}">${t.e ? `${t.e} ` : '#'}${esc(t.label)}</button>`).join('')
      + `<button class="jh-tag-toggle" data-act="tags-toggle" aria-label="More tags">${ICONS.chevDown}</button>`
    el.classList.toggle('open', open)
    $('[data-q="disc"]').placeholder = prefs.source === 'chub' ? 'Search Chub' : 'Search Janitor bots (via JannyAI)'
  }

  // ───────────── Grid rendering ─────────────
  function pagerHtml(page, total) {
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
    if (pages <= 1) return ''
    const nums = new Set([1, pages, page - 1, page, page + 1])
    if (page <= 3) [2, 3, 4, 5].forEach((n) => nums.add(n))
    if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => nums.add(n))
    const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
    let out = `<button data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Previous">‹</button>`
    let last = 0
    for (const n of list) {
      if (n - last > 1) out += '<span>…</span>'
      out += `<button data-page="${n}" class="${n === page ? 'on' : ''}">${n}</button>`
      last = n
    }
    out += `<button data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Next">›</button>`
    return out
  }

  function cardHtml(kind, it, i) {
    if (kind === 'mine') {
      const fav = state.mine.favorites.includes(it.id)
      const tags = (it.tags || []).slice(0, 4)
      return `<button class="jh-card" data-open="${i}">
        <div class="jh-card-title">${esc(it.name)}</div>
        <div class="jh-card-img">${imgTag(avatarUrl(it.id, 'lg'), it.name)}${fav ? '<span class="jh-fav">❤️</span>' : ''}</div>
        <div class="jh-card-body">
          ${it.creator ? `<div class="jh-creator">@${esc(it.creator)}</div>` : ''}
          <div class="jh-desc">${esc(stripHtml(it.preview_description || it.description || '')) || '<span style="opacity:.6">No description</span>'}</div>
          <div class="jh-ctags">${tags.map((t) => `<span>${TAG_EMOJI[String(t).toLowerCase()] || '#'}${TAG_EMOJI[String(t).toLowerCase()] ? ' ' : ''}${esc(t)}</span>`).join('')}</div>
        </div>
      </button>`
    }
    const inLib = imported[it.key]
    const badge = []
    if (it.chats) badge.push(`<span>${ICONS.chat} ${fmtNum(it.chats)}</span>`)
    if (it.tokens) badge.push(`<span>${ICONS.doc} ${fmtNum(it.tokens)}</span>`)
    return `<button class="jh-card" data-open="${i}">
      <div class="jh-card-title">${esc(it.name)}</div>
      <div class="jh-card-img">${imgTag(it.img, it.name)}${badge.length ? `<div class="jh-badge">${badge.join('')}</div>` : ''}${inLib ? '<span class="jh-fav" title="In your library">✅</span>' : ''}</div>
      <div class="jh-card-body">
        ${it.creator ? `<div class="jh-creator">@${esc(it.creator)}</div>` : ''}
        <div class="jh-desc">${esc(it.desc) || '<span style="opacity:.6">No description</span>'}</div>
        <div class="jh-ctags">${it.tags.slice(0, 4).map((t) => `<span>${t.e ? `${t.e} ` : '#'}${esc(t.n)}</span>`).join('')}</div>
      </div>
    </button>`
  }

  function renderGrid(kind) {
    const s = state[kind]
    const grid = $(`[data-grid="${kind}"]`)
    const status = $(`[data-status="${kind}"]`)
    const count = $(`[data-count="${kind}"]`)
    const pager = pagerHtml(s.page, s.total)
    $(`[data-pager="${kind}"]`).innerHTML = pager
    $(`[data-pager2="${kind}"]`).innerHTML = s.items.length ? pager : ''
    count.textContent = s.loading && !s.items.length ? 'Loading…' : `${s.total.toLocaleString()}${kind === 'disc' && s.total >= 1000 ? '+' : ''} character${s.total === 1 ? '' : 's'}`
    if (s.loading) {
      grid.innerHTML = Array.from({ length: 6 }, () => '<div class="jh-skel"></div>').join('')
      status.hidden = true
      return
    }
    if (s.error) {
      grid.innerHTML = ''
      status.hidden = false; status.className = 'jh-status err'; status.textContent = s.error
      return
    }
    if (!s.items.length) {
      grid.innerHTML = ''
      status.hidden = false; status.className = 'jh-status'
      status.textContent = kind === 'mine'
        ? (prefs.localSort === 'favorites' ? 'No favorites yet — heart a character in Lumiverse’s character browser.' : 'No bots match. Try the Discover tab to find some!')
        : 'No characters match that search.'
      return
    }
    status.hidden = true
    grid.innerHTML = s.items.map((it, i) => cardHtml(kind, it, i)).join('')
  }

  // ───────────── Detail modal ─────────────
  function modalShell(title) {
    const modal = ctx.ui.showModal({ title, width: 760, maxHeight: Math.max(480, window.innerHeight - 40) })
    modal.root.classList.add('jh-modal')
    modal.root.addEventListener('error', onImgError, true)
    return modal
  }

  function injectRich(target, html) {
    target.innerHTML = ''
    try { ctx.dom.inject(target, html) } catch { target.textContent = stripHtml(html) }
  }

  async function openLocal(it) {
    const modal = modalShell(it.name)
    const r = modal.root
    r.innerHTML = `
      <div class="jh-d-hero">
        <img class="jh-d-img" src="${esc(avatarUrl(it.id, 'lg'))}" alt="" data-fb="${esc(initial(it.name))}">
        <div class="jh-d-info">
          <div class="jh-d-name">${esc(it.name)}</div>
          ${it.creator ? `<div class="jh-d-by">by: <b>@${esc(it.creator)}</b></div>` : ''}
          <div class="jh-d-stats"><span>Added ${esc(timeAgo(it.created_at))}</span><span>Updated ${esc(timeAgo(it.updated_at))}</span>${it.has_alternate_greetings ? '<span>Alt greetings</span>' : ''}</div>
          <div class="jh-d-tags">${(it.tags || []).map((t) => `<span>${TAG_EMOJI[String(t).toLowerCase()] ? TAG_EMOJI[String(t).toLowerCase()] + ' ' : '#'}${esc(t)}</span>`).join('')}</div>
          <div class="jh-d-actions" data-actions>
            <button class="jh-btn primary" data-a="new">Start a new chat</button>
            <button class="jh-btn" data-a="profile">Character page</button>
          </div>
          <div class="jh-d-last" data-last></div>
        </div>
      </div>
      <div class="jh-d-section" data-notes-wrap hidden><h4>Creator notes</h4><div class="jh-d-notes" data-notes></div></div>
      <div class="jh-d-section" data-desc-wrap hidden><h4>Description</h4><div class="jh-d-notes pre" data-desc></div></div>`
    r.querySelector('[data-a="new"]').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true
      try { await startNewChat(it.id, it.name); modal.dismiss() } catch (err) { toast('error', `Couldn’t start chat: ${err.message}`); e.currentTarget.disabled = false }
    })
    r.querySelector('[data-a="profile"]').addEventListener('click', () => { modal.dismiss(); openProfile(it.id) })

    const [preview, full] = await Promise.allSettled([
      api(`/characters/${encodeURIComponent(it.id)}/homepage-preview`),
      api(`/characters/${encodeURIComponent(it.id)}`),
    ])
    if (!r.isConnected) return
    const last = preview.status === 'fulfilled' ? preview.value?.last_chat : null
    if (last) {
      const btn = document.createElement('button')
      btn.className = 'jh-btn primary'
      btn.textContent = 'Continue latest chat'
      btn.addEventListener('click', () => { modal.dismiss(); openChat(last.id) })
      const actions = r.querySelector('[data-actions]')
      actions.prepend(btn)
      actions.querySelector('[data-a="new"]').classList.remove('primary')
      r.querySelector('[data-last]').innerHTML = `<em>Last chat ${esc(timeAgo(last.updated_at))} — “${esc(last.name)}”</em>${last.last_message_preview ? `<em>${esc(String(last.last_message_preview).slice(0, 180))}…</em>` : ''}`
    }
    if (full.status === 'fulfilled' && full.value) {
      const c = full.value
      if (c.creator_notes && c.creator_notes.trim()) {
        r.querySelector('[data-notes-wrap]').hidden = false
        injectRich(r.querySelector('[data-notes]'), c.creator_notes)
      }
      const desc = stripHtml(c.description || '')
      if (desc) {
        r.querySelector('[data-desc-wrap]').hidden = false
        r.querySelector('[data-desc]').textContent = desc.length > 2500 ? desc.slice(0, 2500) + '…' : desc
      }
    }
  }

  async function importRemote(it) {
    const res = await api('/characters/import-url', { method: 'POST', body: { url: it.importUrl } })
    const ch = res?.character || res
    if (!ch?.id) throw new Error('Import returned no character')
    imported[it.key] = ch.id
    writeJSON(IMPORTED_KEY, imported)
    return ch
  }

  async function openRemote(it) {
    const modal = modalShell(it.name)
    const r = modal.root
    const stats = []
    if (it.chats) stats.push(`💬 ${fmtNum(it.chats)} chats`)
    if (it.stars) stats.push(`⭐ ${fmtNum(it.stars)}`)
    if (it.tokens) stats.push(`📄 ${fmtNum(it.tokens)} tokens`)
    if (it.created) stats.push(`Created ${timeAgo(typeof it.created === 'string' ? Date.parse(String(it.created).replace(' ', 'T')) : it.created)}`)
    r.innerHTML = `
      <div class="jh-d-hero">
        ${it.img ? `<img class="jh-d-img" src="${esc(it.img)}" alt="" referrerpolicy="no-referrer" data-fb="${esc(initial(it.name))}">` : '<div class="jh-d-img jh-noimg">?</div>'}
        <div class="jh-d-info">
          <div class="jh-d-name">${esc(it.name)}</div>
          <div class="jh-d-by">${it.source === 'chub' ? `by: <b>@${esc(it.creator)}</b>` : 'from <b>JanitorAI</b>'}</div>
          <div class="jh-d-stats">${stats.map((s) => `<span>${esc(s)}</span>`).join('')}${it.nsfw ? '<span>🔞 NSFW</span>' : ''}</div>
          <div class="jh-d-tags">${it.tags.map((t) => `<span>${t.e ? `${t.e} ` : '#'}${esc(t.n)}</span>`).join('')}</div>
          <div class="jh-d-actions">
            <button class="jh-btn primary" data-a="import"></button>
            <button class="jh-btn" data-a="chat" hidden>Start a new chat</button>
            <a class="jh-btn" href="${esc(it.page)}" target="_blank" rel="noopener noreferrer">Open on ${it.source === 'chub' ? 'Chub' : 'JannyAI'} ↗</a>
          </div>
        </div>
      </div>
      <div class="jh-d-section"><h4>${it.source === 'chub' ? 'Creator notes' : 'Description'}</h4><div class="jh-d-notes" data-notes>${esc(it.desc) || '…'}</div></div>`

    const importBtn = r.querySelector('[data-a="import"]')
    const chatBtn = r.querySelector('[data-a="chat"]')
    const setImported = (localId) => {
      importBtn.textContent = '✅ In your library — open page'
      importBtn.classList.remove('primary')
      importBtn.disabled = false
      importBtn.dataset.local = localId
      chatBtn.hidden = false
      chatBtn.classList.add('primary')
      chatBtn.dataset.local = localId
    }
    if (imported[it.key]) setImported(imported[it.key])
    else importBtn.textContent = '⬇ Import to Lumiverse'

    importBtn.addEventListener('click', async () => {
      if (importBtn.dataset.local) { modal.dismiss(); openProfile(importBtn.dataset.local); return }
      importBtn.disabled = true
      importBtn.textContent = 'Importing…'
      try {
        const ch = await importRemote(it)
        toast('success', `${ch.name || it.name} imported`)
        setImported(ch.id)
        renderGrid('disc')
        state.mine.page = 1
        loadMine(); loadMineMeta()
      } catch (err) {
        importBtn.disabled = false
        importBtn.textContent = '⬇ Retry import'
        toast('error', `Import failed: ${err.message}`)
        const hint = document.createElement('p')
        hint.style.cssText = 'margin:4px 0 0;color:var(--lumiverse-text-muted);font-size:.85em'
        hint.textContent = it.source === 'janny'
          ? 'JannyAI downloads sometimes get blocked by Cloudflare. Open the page, hit Download, then import the PNG through Lumiverse’s normal character import.'
          : `Error: ${err.message}`
        importBtn.parentElement.appendChild(hint)
      }
    })
    chatBtn.addEventListener('click', async () => {
      chatBtn.disabled = true
      try {
        await startNewChat(chatBtn.dataset.local, it.name)
        modal.dismiss()
      } catch (err) {
        chatBtn.disabled = false
        // The imported copy may have been deleted.
        if (/not found|404/i.test(err.message)) { delete imported[it.key]; writeJSON(IMPORTED_KEY, imported) }
        toast('error', `Couldn’t start chat: ${err.message}`)
      }
    })

    // Richer notes
    const notesEl = r.querySelector('[data-notes]')
    if (it.source === 'janny' && it.fullDesc) {
      injectRich(notesEl, it.fullDesc)
    } else if (it.source === 'chub') {
      try {
        const data = await remoteJson(`${CHUB_API}/api/characters/${it.id.split('/').map(encodeURIComponent).join('/')}?full=true`)
        const node = data?.node || data
        const notes = node?.description || node?.definition?.description || ''
        if (r.isConnected && notes) injectRich(notesEl, miniMarkdown(notes))
      } catch { /* keep tagline */ }
    }
  }

  // ───────────── Events ─────────────
  let qTimer = 0
  root.addEventListener('input', (e) => {
    const t = e.target
    if (!t.matches('[data-q]')) return
    const kind = t.dataset.q
    clearTimeout(qTimer)
    $(`[data-act="clear-${kind}"]`).hidden = !t.value
    qTimer = setTimeout(() => {
      state[kind].q = t.value.trim()
      state[kind].page = 1
      kind === 'mine' ? loadMine() : loadDisc()
    }, 350)
  })

  root.addEventListener('change', (e) => {
    const t = e.target
    if (t.matches('[data-discsort]')) {
      if (prefs.source === 'chub') prefs.chubSort = t.value; else prefs.jannySort = t.value
      savePrefs(); state.disc.page = 1; loadDisc()
    } else if (t.matches('[data-mintok]')) {
      prefs.minTokens = Number(t.value) || 0
      savePrefs(); state.disc.page = 1; loadDisc()
    }
  })

  root.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-chat]')
    if (!t || !root.contains(t)) return
    const panel = t.closest('[data-panel]')?.dataset.panel

    if (t.dataset.chat) { openChat(t.dataset.chat); return }
    if (t.dataset.tab) { setTab(t.dataset.tab); return }
    if (t.dataset.lsort) {
      prefs.localSort = t.dataset.lsort; savePrefs(); renderLocalSorts()
      state.mine.page = 1; loadMine(); return
    }
    if (t.dataset.src) {
      if (prefs.source === t.dataset.src) return
      prefs.source = t.dataset.src; savePrefs()
      state.disc.tags.clear(); state.disc.page = 1
      renderDiscControls(); loadDisc(); return
    }
    if (t.dataset.sfw !== undefined) {
      prefs.sfwOnly = t.dataset.sfw === '1'; savePrefs(); renderDiscControls()
      state.disc.page = 1; loadDisc(); return
    }
    if (t.dataset.tag !== undefined && panel) {
      const set = state[panel].tags
      set.has(t.dataset.tag) ? set.delete(t.dataset.tag) : set.add(t.dataset.tag)
      t.classList.toggle('on')
      state[panel].page = 1
      panel === 'mine' ? loadMine() : loadDisc(); return
    }
    if (t.dataset.page && panel) {
      const p = Number(t.dataset.page)
      if (!p || t.disabled) return
      state[panel].page = p
      panel === 'mine' ? loadMine() : loadDisc()
      root.querySelector(`[data-panel="${panel}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (t.dataset.open !== undefined && panel) {
      const it = state[panel].items[Number(t.dataset.open)]
      if (it) (panel === 'mine' ? openLocal(it) : openRemote(it)).catch((err) => toast('error', err.message))
      return
    }
    switch (t.dataset.act) {
      case 'tags-toggle': t.parentElement.classList.toggle('open'); break
      case 'classic': state.sessionHidden = true; sync(); toast('info', 'Classic home shown — open the Janitor Home drawer tab to switch back.'); break
      case 'focus-search': {
        const inp = $(`[data-q="${prefs.tab}"]`)
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => inp.focus(), 250); break
      }
      case 'clear-mine': case 'clear-disc': {
        const kind = t.dataset.act.slice(6)
        const inp = $(`[data-q="${kind}"]`); inp.value = ''; t.hidden = true
        state[kind].q = ''; state[kind].tags.clear(); state[kind].page = 1
        kind === 'mine' ? (renderMineTags(), loadMine()) : (renderDiscControls(), loadDisc())
        break
      }
    }
  })

  let discLoaded = false
  function setTab(tab) {
    prefs.tab = tab; savePrefs()
    root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab))
    root.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab })
    if (tab === 'disc' && !discLoaded) { discLoaded = true; renderDiscControls(); loadDisc() }
  }

  // ───────────── Mounting over the landing page ─────────────
  let mountedOnce = false
  function findMain() {
    return document.querySelector('[data-app-root] > main') || document.querySelector('[data-app-root] main') || null
  }
  function sync() {
    const onHome = location.pathname === '/' || location.pathname === ''
    const want = prefs.enabled && onHome && !state.sessionHidden
    if (!want) { if (root.isConnected) root.remove(); return }
    const main = findMain()
    if (!main) return
    if (root.parentElement !== main) {
      main.appendChild(root)
      if (!mountedOnce) {
        mountedOnce = true
        renderLocalSorts(); setTab(prefs.tab === 'disc' ? 'disc' : 'mine')
        loadRecent(); loadMineMeta(); loadMine()
      } else {
        loadRecent() // refresh "Continue" each time we come back home
      }
    }
  }

  const interval = setInterval(sync, 400)
  window.addEventListener('popstate', sync)
  cleanups.push(() => { clearInterval(interval); window.removeEventListener('popstate', sync); root.remove() })
  sync()

  // ───────────── Drawer tab (settings + quick toggle) ─────────────
  try {
    const tab = ctx.ui.registerDrawerTab({
      id: 'janny-home',
      title: 'Janitor Home',
      shortName: 'J-Home',
      description: 'JanitorAI-style home screen settings',
      keywords: ['home', 'janitor', 'browse', 'bots', 'discover', 'chub', 'jannyai'],
      iconSvg: ICONS.home,
    })
    const s = document.createElement('div')
    s.className = 'jh-settings'
    s.innerHTML = `
      <label><span><b>Use Janitor Home</b><br><small style="opacity:.7">Replace the Lumiverse home screen</small></span><input type="checkbox" data-s="enabled"></label>
      <button class="jh-btn primary" data-s="gohome">Go to Janitor Home</button>
      <button class="jh-btn" data-s="classic">Show classic home this session</button>
      <div>
        <p style="margin-bottom:6px"><b>JannyAI search key</b> (optional). Leave blank to use the built-in public key. If Discover says the key rotated, paste the new one from jannyai.com here.</p>
        <input type="text" data-s="token" placeholder="Built-in key" autocomplete="off">
      </div>
      <p>Discover searches run from your browser. If a site blocks that, grant the “CORS proxy” permission in Extensions and searches will route through your Lumiverse server instead.</p>
      <button class="jh-btn" data-s="forget">Forget “imported” markers</button>`
    tab.root.appendChild(s)
    const cb = s.querySelector('[data-s="enabled"]')
    const tok = s.querySelector('[data-s="token"]')
    cb.checked = !!prefs.enabled
    tok.value = prefs.jannyToken || ''
    cb.addEventListener('change', () => { prefs.enabled = cb.checked; state.sessionHidden = false; savePrefs(); sync() })
    tok.addEventListener('change', () => { prefs.jannyToken = tok.value.trim(); savePrefs(); if (discLoaded) loadDisc() })
    s.querySelector('[data-s="gohome"]').addEventListener('click', () => {
      prefs.enabled = true; cb.checked = true; state.sessionHidden = false; savePrefs()
      navigate('/', { kind: 'route', id: '/' }, {})
      try { ctx.ui.closeDrawer?.() } catch { /* optional */ }
      setTimeout(sync, 50)
    })
    s.querySelector('[data-s="classic"]').addEventListener('click', () => { state.sessionHidden = true; sync() })
    s.querySelector('[data-s="forget"]').addEventListener('click', () => { imported = {}; writeJSON(IMPORTED_KEY, imported); toast('success', 'Cleared'); if (discLoaded) renderGrid('disc') })
    cleanups.push(() => { try { tab.destroy() } catch { /* already gone */ } })
  } catch (err) {
    console.warn('[Janitor Home] drawer tab unavailable', err)
  }

  return () => {
    for (const fn of cleanups.reverse()) { try { fn() } catch { /* ignore */ } }
    pending.clear()
  }
}
