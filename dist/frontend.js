// Janitor Home — a JanitorAI-style home screen for Lumiverse.
//  • Recent chats as a left-to-right "Continue" row (tap the name for the character card)
//  • Your installed bots in a paged two-column grid with search, sorts and tags
//  • Discover (the 🔍 button): Datacat, JannyAI, Chub and JanitorAI — For you, Browse, Hunt, Saved
//  • A local taste profile that learns from Hunt swipes, saves and imports

const API = '/api/v1'
const PREFS_KEY = 'janny_home:prefs'
const IMPORTED_KEY = 'janny_home:imported'
const SAVED_KEY = 'janny_home:saved'
const TASTE_KEY = 'janny_home:taste'
const DC_TAGS_KEY = 'janny_home:dc_tags'
const TAGSEEN_KEY = 'janny_home:tagseen'
const JA_TAGS_KEY = 'janny_home:ja_tags'
const WALLS_KEY = 'janny_home:janny_walls' // sessionStorage: bots whose JannyAI download hit Cloudflare
const JAR_RECS_KEY = 'janny_home:jar_records' // JanitorAI ID → JAR's record for it, so a retry picks up where JAR left off
const JAR_DEFAULT = 'http://127.0.0.1:4577'
const JAR_HOME = 'https://github.com/alpha-omicron/JAR'
const PAGE_SIZE = 24

const JANNY_SEARCH = 'https://search.jannyai.com/multi-search'
// Public read-only search key served by JannyAI's own web client. It can rotate;
// paste a fresh one in the drawer tab settings if Discover stops working.
const JANNY_DEFAULT_TOKEN = '88a6463b66e04fb07ba87ee3db06af337f492ce511d93df6e2d2968cb2ff2b30'
const JANNY_IMG = 'https://image.jannyai.com/bot-avatars/'
const CHUB_API = 'https://gateway.chub.ai'
const CHUB_AVATAR = 'https://avatars.charhub.io/avatars/'
const DATACAT_SITE = 'https://datacat.run'
const DATACAT_API_ACCESS = 'https://datacat.run/creatortools/api-access'
// JanitorAI's own API. It answers browsers from any site (CORS *), but Cloudflare turns
// away server requests, so these calls always run in the browser, never through the backend.
const JA_SITE = 'https://janitorai.com'
const JA_API = 'https://janitorai.com/hampter'
const JA_IMG = 'https://ella.janitorai.com/bot-avatars/'
const JA_IMG_CDN = 'https://janitorsunite.b-cdn.net/bot-avatars/'
const JA_PAGE = 34 // fixed by the server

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

// ── Tag themes ──
// On JanitorAI, certain event tags re-theme a bot's card (a JanitorAI creator keeps a list of them;
// these follow its descriptions). Every theme is the same handful of colours, so the drawer tab can
// edit these and make new ones; a few also have a touch of their own in the CSS (Christmas lights,
// the 2025 box, the beach). A bot with several themed tags takes the theme highest in the list.
//   e1→e2→e3: border, top left to bottom right · b1→b2: background · tx: title and creator
//   st: the sparkle (and tag colour) · rb: the stats ribbon · deco: corner emoji · font · fx: effect on opening · hint: tint the background with the border colours
const TAG_THEMES = [
  { id: 'snow', name: 'Snow', tags: ['holidays2025'], c: { e1: '#f3f4f8', e2: '#9fb0cc', e3: '#f3f4f8', b1: '#6d7380', b2: '#2e323a', tx: '#f4f1ea', st: '#f4f1ea', rb: '#7d8aa1', deco: '❄️', font: 'serif', fx: 'snow' } },
  { id: 'xmas', name: 'Christmas', tags: ['xmas', 'christmas', 'christmas2024', 'merrychristmas'], c: { e1: '#ff4650', e2: '#e0303a', e3: '#a8121c', b1: '#5c0b13', b2: '#140204', tx: '#ff5c61', st: '#ff4d55', rb: '#d42a34' } },
  { id: 'y2025', name: '2025', tags: ['2025'], c: { e1: '#5cff76', e2: '#3ddc5a', e3: '#1f9c3a', b1: '#0f4a1c', b2: '#031006', tx: '#5dff7a', st: '#3ddc5a', rb: '#28b347' } },
  { id: 'valentine', name: 'Valentine', tags: ['thevalentine'], c: { e1: '#5c0f24', e2: '#8e2149', e3: '#c4487f', b1: '#5a1026', b2: '#22050f', tx: '#ff4d6d', st: '#ff2a3d', rb: '#a3234f' } },
  { id: 'tropical', name: 'Tropical', tags: ['passporttopages'], c: { e1: '#1fc8c0', e2: '#ffffff', e3: '#d9a86a', b1: '#0e6464', b2: '#6e5434', tx: '#3ee6dc', st: '#3ee6dc', rb: '#1a9c96' } },
  { id: 'spring', name: 'Spring Fever', tags: ['springfever'], c: { e1: '#ffffff', e2: '#ffb3d1', e3: '#b9f0b4', b1: '#6e5b52', b2: '#3a302c', tx: '#ffffff', st: '#ff9cc6', rb: '#d9779f', deco: '🌸', hint: true } },
  { id: 'halloween', name: 'Halloween', tags: ['halloween', 'kinktober', 'halloween2024', 'spooktober'], c: { e1: '#ffa040', e2: '#ff8a2a', e3: '#e0661a', b1: '#3d1a06', b2: '#050302', tx: '#ff9a3c', st: '#ff8a2a', rb: '#e8741f', deco: '🎃' } },
]
const THEME_FONTS = { jura: '', serif: "Georgia, 'Times New Roman', serif", mono: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", round: "ui-rounded, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" }
const THEME_FX = { snow: ['Snowfall', ''], petals: ['Falling petals', '🌸'], hearts: ['Falling hearts', '💗'], leaves: ['Falling leaves', '🍂'], stars: ['Falling stars', '✨'] }
const THEME_COLOR_KEYS = ['e1', 'e2', 'e3', 'b1', 'b2', 'tx', 'st', 'rb']
// JanitorAI shows custom # tags in a spread of colours; these are its.
const TAG_HUES = ['#f5a25d', '#ff8b7b', '#6fb0ff', '#8fa3c4', '#ff94cf', '#4fd6c8', '#84e08f', '#c39bff', '#e9e9ef']
const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
// A corner emoji is written into CSS, so only a few characters and nothing that could end the string.
const cleanDeco = (s) => Array.from(String(s || '').replace(/[\\'"<>&;{}()\[\]\n\r\t]/g, '').trim()).slice(0, 8).join('')
function cleanThemeColors(c, base) {
  const src = c && typeof c === 'object' ? c : {}
  const out = {}
  for (const k of THEME_COLOR_KEYS) out[k] = isHex(src[k]) ? src[k].toLowerCase() : base[k]
  out.deco = 'deco' in src ? cleanDeco(src.deco) : base.deco || ''
  out.font = THEME_FONTS[src.font] !== undefined ? src.font : base.font || 'jura'
  out.fx = 'fx' in src ? (THEME_FX[src.fx] ? src.fx : '') : base.fx || ''
  out.hint = 'hint' in src ? !!src.hint : !!base.hint
  return out
}
const THEME_BLANK = { e1: '#b25ad8', e2: '#b25ad8', e3: '#b25ad8', b1: '#3a1450', b2: '#0d0614', tx: '#f2c6ff', st: '#b25ad8', rb: '#9a44c4', deco: '', font: 'jura', fx: '', hint: false }
// A starting point from one colour, for a new theme.
function themeFromColor(hex) {
  const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
  const c = isHex(hex) ? hex.toLowerCase() : THEME_BLANK.e1
  return { ...THEME_BLANK, e1: mix(c, '#ffffff', 0.15), e2: c, e3: mix(c, '#000000', 0.25), b1: mix(c, '#0b0b10', 0.7), b2: '#07070a', tx: mix(c, '#ffffff', 0.35), st: c, rb: mix(c, '#000000', 0.15) }
}
const lightHex = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.62
}
// The CSS custom properties a theme sets; the Janitor look's cards and sheets read them.
function themeDecls(c) {
  const d = [
    `--jt-edge: linear-gradient(135deg, ${c.e1}, ${c.e2}, ${c.e3})`, `--jt-edge-c: ${c.e2}`,
    `--jt-bg: ${c.hint ? `radial-gradient(70% 45% at 0 0, color-mix(in srgb, ${c.e2} 28%, transparent), transparent), radial-gradient(70% 45% at 100% 100%, color-mix(in srgb, ${c.e3} 24%, transparent), transparent), ` : ''}linear-gradient(165deg, ${c.b1}, ${c.b2})`,
    `--jt-title: ${c.tx}`, `--jt-titlebg: rgba(0,0,0,.22)`, `--jt-star: ${c.st}`,
    `--jt-glow: color-mix(in srgb, ${c.e2} 42%, transparent)`,
    `--jt-ribbon: linear-gradient(180deg, color-mix(in srgb, ${c.rb} 88%, white), ${c.rb})`,
    `--jt-fold: color-mix(in srgb, ${c.rb} 40%, black)`, `--jt-ribbon-tx: ${lightHex(c.rb) ? '#16121c' : '#fff'}`,
  ]
  if (c.deco) d.push(`--jt-deco: '${cleanDeco(c.deco)}'`)
  if (THEME_FONTS[c.font]) d.push(`--jt-font: ${THEME_FONTS[c.font]}`)
  return d.join('; ')
}

const LOCAL_SORTS = [
  { id: 'recent', label: 'Recent', sort: 'recent', direction: 'desc', icon: '🕘' },
  { id: 'favorites', label: 'Favorites', sort: 'recent', direction: 'desc', filter: 'favorites', icon: '❤️' },
  { id: 'most_chats', label: 'Most chatted', sort: 'most_chats', direction: 'desc', icon: '🔥' },
  { id: 'created', label: 'Newest', sort: 'created', direction: 'desc', icon: '✨' },
  { id: 'name', label: 'A–Z', sort: 'name', direction: 'asc', icon: '🔤' },
  { id: 'discover', label: 'Shuffle', sort: 'discover', direction: 'desc', icon: '🎲' },
]

const DC_SORTS = [
  { id: 'first_published', label: 'First published' },
  { id: 'fresh', label: 'Freshest' },
  { id: 'score', label: 'Highly rated' },
  { id: 'chat_count', label: 'Chat count' },
  { id: 'messages_per_chat', label: 'Msg/chat' },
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
const JA_SORTS = [
  { id: 'popular', label: 'Popular' },
  { id: 'trending24', label: 'Trending (24h)' },
  { id: 'trending', label: 'Trending (week)' },
  { id: 'hidden_gems', label: 'Hidden gems' },
  { id: 'newcomer', label: 'Newcomers' },
  { id: 'latest', label: 'Latest' },
  { id: 'random', label: 'Random' },
  { id: 'relevance', label: 'Relevance' },
]
// JanitorAI's site asks for these through special_mode, which the server applies instead of the sort.
const JA_SPECIAL = new Set(['trending24', 'trending', 'hidden_gems', 'newcomer'])
const MIN_TOKENS = [0, 500, 1000, 2000, 4000]

const SOURCES = {
  datacat: {
    label: 'Datacat', icon: '🐈', sorts: DC_SORTS, defSort: 'first_published', score: true,
    feeds: [{ id: 'fresh', label: 'Fresh', sort: 'fresh' }, { id: 'popular', label: 'Popular', sort: 'chat_count' }, { id: 'top', label: 'Top rated', sort: 'score' }],
    recSort: 'score',
  },
  janny: {
    label: 'JannyAI', icon: '🧹', sorts: JANNY_SORTS, defSort: 'newest',
    feeds: [{ id: 'fresh', label: 'Fresh', sort: 'newest' }, { id: 'detailed', label: 'Most detailed', sort: 'tokens_desc' }],
    recSort: 'tokens_desc',
  },
  chub: {
    label: 'Chub', icon: '🍲', sorts: CHUB_SORTS, defSort: 'trending_downloads',
    feeds: [{ id: 'fresh', label: 'Fresh', sort: 'created_at' }, { id: 'popular', label: 'Trending', sort: 'trending_downloads' }, { id: 'top', label: 'Top rated', sort: 'star_count' }],
    recSort: 'star_count',
  },
  janitor: {
    label: 'JanitorAI', short: 'Janitor', icon: '🪣', sorts: JA_SORTS, defSort: 'popular',
    feeds: [{ id: 'fresh', label: 'Fresh', sort: 'latest' }, { id: 'popular', label: 'Trending', sort: 'trending24' }, { id: 'top', label: 'Popular', sort: 'popular' }],
    recSort: 'popular',
  },
}
const SOURCE_IDS = Object.keys(SOURCES)
const defFilters = (src) => ({ sort: SOURCES[src].defSort, minScore: 0, include: [], exclude: [], sfw: false, minTokens: 0 })

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// ───────────────────────── helpers ─────────────────────────

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

// CSS and script blocks never carry readable text; cards from Chub often embed whole site themes.
const dropCode = (s) => String(s || '').replace(/<(style|script)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')

function stripHtml(v) {
  const t = document.createElement('template')
  t.innerHTML = dropCode(v).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n')
  cleanTree(t.content)
  return String(t.content.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

// Strips everything a creator-notes page uses to theme itself (styles, hidden blocks,
// scripts, embeds) and keeps the readable structure. ctx.dom.inject sanitizes again.
const DROP_TAGS = 'script,style,link,meta,base,title,head,iframe,frame,frameset,object,embed,form,input,button,textarea,select,option,noscript,template,svg,math,audio,video,source,track,canvas,dialog'
const HIDDEN_STYLE = /display:none|visibility:hidden|opacity:0(?![.\d])|font-size:0(?![.\d])|max-height:0(?![.\d])/
function cleanTree(frag) {
  for (const el of frag.querySelectorAll(DROP_TAGS)) el.remove()
  const comments = []
  const walk = document.createTreeWalker(frag, NodeFilter.SHOW_COMMENT)
  while (walk.nextNode()) comments.push(walk.currentNode)
  for (const c of comments) c.remove()
  for (const el of [...frag.querySelectorAll('*')]) {
    const style = (el.getAttribute('style') || '').toLowerCase().replace(/\s+/g, '')
    if (el.hasAttribute('hidden') || HIDDEN_STYLE.test(style)) { el.remove(); continue }
    const align = /text-align:(center|right)/.exec(style)
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase()
      const keep = (n === 'href' && el.tagName === 'A') || (n === 'src' && el.tagName === 'IMG') || n === 'alt' || n === 'colspan' || n === 'rowspan' || n === 'open' || (n === 'class' && a.value === 'jh-mdh')
      if (!keep) el.removeAttribute(a.name)
    }
    if (align) el.setAttribute('style', `text-align:${align[1]}`)
    if (el.tagName === 'A') {
      const u = absUrl(el.getAttribute('href'))
      if (u) { el.setAttribute('href', u); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer') } else el.removeAttribute('href')
    } else if (el.tagName === 'IMG') {
      const u = absUrl(el.getAttribute('src'))
      if (u) { el.setAttribute('src', u); el.setAttribute('loading', 'lazy'); el.setAttribute('referrerpolicy', 'no-referrer') } else el.remove()
    }
  }
  return frag
}

// Inline markdown that creators mix into their notes. Raw HTML is left alone (markdown allows it).
function mdInline(line) {
  return String(line)
    .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, (_, a, u) => `<img src="${esc(u)}" alt="${esc(a)}">`)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, t, u) => `<a href="${esc(u)}">${t}</a>`)
    .replace(/(\*\*|__)(?=\S)([^\n]*?\S)\1/g, '<b>$2</b>')
    .replace(/(^|[\s(>"'])\*(?=\S)([^*\n]*?\S)\*(?=[\s).,!?:;<"']|$)/g, '$1<i>$2</i>')
    .replace(/~~(?=\S)([^\n]*?\S)~~/g, '<s>$1</s>')
    .replace(/`([^`\n]+)`/g, (_, c) => `<code>${esc(c)}</code>`)
    .replace(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/, '<b class="jh-mdh">$1</b>')
    .replace(/^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/, '<hr>')
}

// Lines that open an HTML block, the way CommonMark (and so Chub) decides it.
const MD_BLOCK_TAGS = 'address|article|aside|blockquote|body|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|head|header|hr|html|legend|li|link|main|menu|nav|ol|p|section|summary|table|tbody|td|tfoot|th|thead|tr|ul'
const HTML_BLOCK_RE = new RegExp(`^\\s{0,3}<\\/?(?:${MD_BLOCK_TAGS})(?=[\\s/>]|$)`, 'i')
const HTML_LONE_RE = /^\s{0,3}(?:<[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>|<\/[a-z][a-z0-9-]*\s*>)\s*$/i
const KEEP_RE = /\u0001(\d+)\u0001/g
const KEEP_LINE = /^\u0001\d+\u0001$/
const UNCLOSED_TAG = /<\/?[a-z][^<>]*$/i

// Creator notes in any mix of plain text, markdown and HTML → one HTML string (not yet sanitized).
// Follows CommonMark's split between HTML blocks and markdown paragraphs, but is forgiving:
// markdown written inside an HTML block still renders, as most card sites show it.
function mdToHtml(src, name) {
  let s = String(src || '').replace(/\r\n?/g, '\n')
  if (name) s = s.replace(/\{\{char\}\}/gi, esc(name))
  const keep = []
  s = s.replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<script\b[\s\S]*?(?:<\/script\s*>|$)/gi, '')
    .replace(/<(style|pre|textarea|svg)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, (m) => `\u0001${keep.push(m) - 1}\u0001`)
  const out = []
  let para = []
  let quote = []
  let list = null
  let inHtml = false
  let inTag = false // inside a tag whose attributes run over several lines
  let prevText = false
  const flushPara = () => { if (para.length) out.push(`<p>${para.map(mdInline).join('<br>\n')}</p>`); para = [] }
  const flushQuote = () => { if (quote.length) out.push(`<blockquote>${quote.map(mdInline).join('<br>\n')}</blockquote>`); quote = [] }
  const flushList = () => { if (list) out.push(`<${list.t}>${list.items.map((x) => `<li>${mdInline(x)}</li>`).join('')}</${list.t}>`); list = null }
  const flush = () => { flushPara(); flushQuote(); flushList() }
  const lines = s.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const tr = raw.trim()
    if (inHtml) {
      if (!tr) { inHtml = false; inTag = false; out.push(''); continue }
      if (inTag) {
        out.push(raw)
        const gt = raw.indexOf('>')
        inTag = gt < 0 || UNCLOSED_TAG.test(raw.slice(gt + 1))
        prevText = false
        continue
      }
      if (tr[0] === '<' || tr[0] === '\u0001') { out.push(raw); inTag = UNCLOSED_TAG.test(raw); prevText = false; continue }
      // Text inside an HTML block: render its markdown; a new unindented line is a new line.
      out.push(`${prevText && !/^\s/.test(raw) ? '<br>' : ''}${mdInline(raw)}`)
      inTag = UNCLOSED_TAG.test(raw)
      prevText = !inTag
      continue
    }
    if (!tr) { flush(); continue }
    if (KEEP_LINE.test(tr)) { flush(); out.push(tr); continue }
    if (/^(?:\u0001\d+\u0001\s*)+</.test(tr)) { flush(); inHtml = true; inTag = UNCLOSED_TAG.test(raw); prevText = false; out.push(raw); continue }
    const fence = /^\s{0,3}(`{3,}|~{3,})/.exec(raw)
    if (fence) {
      flush()
      const body = []
      while (++i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i])
      out.push(`<pre><code>${esc(body.join('\n'))}</code></pre>`)
      continue
    }
    if (HTML_BLOCK_RE.test(raw) || (!para.length && HTML_LONE_RE.test(raw))) {
      flush(); inHtml = true; inTag = UNCLOSED_TAG.test(raw); prevText = false; out.push(raw); continue
    }
    const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(raw)
    if (h) { flush(); out.push(`<h${h[1].length}>${mdInline(h[2])}</h${h[1].length}>`); continue }
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(raw)) { flush(); out.push('<hr>'); continue }
    const q = /^\s{0,3}>\s?(.*)$/.exec(raw)
    if (q) { flushPara(); flushList(); quote.push(q[1]); continue }
    const li = /^\s{0,3}([-*+•]|\d{1,3}[.)])\s+(.*)$/.exec(raw)
    if (li) {
      flushPara(); flushQuote()
      const t = /\d/.test(li[1]) ? 'ol' : 'ul'
      if (list && list.t !== t) flushList()
      if (!list) list = { t, items: [] }
      list.items.push(li[2])
      continue
    }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ` ${tr}`; continue }
    flushQuote(); flushList()
    para.push(tr)
  }
  flush()
  return out.join('\n').replace(KEEP_RE, (_, n) => keep[Number(n)])
}

// Plain view: readable structure only, the creator's styling stripped.
function richNotes(src, name) {
  const t = document.createElement('template')
  t.innerHTML = mdToHtml(src, name)
  cleanTree(t.content)
  const box = document.createElement('div')
  box.appendChild(t.content)
  if (!box.textContent.trim() && !box.querySelector('img')) return ''
  return box.innerHTML.replace(/(<br>\s*){3,}/g, '<br><br>').replace(/^(\s*<br>)+|(<br>\s*)+$/g, '').trim()
}

// Does the creator style their notes (so a styled view would look different from plain)?
const hasStyling = (s) => /<style\b|\sstyle\s*=|\sclass\s*=|<font\b|<center\b|\salign\s*=|<table\b|<link\b|\sbgcolor\s*=|\scolor\s*=/i.test(String(s || ''))

// ── Styled view: the creator's own HTML and CSS, in a sandboxed frame ──
// The frame has no scripts (sandbox without allow-scripts, plus a CSP), cannot navigate
// Lumiverse, and its CSS cannot reach the page around it. Links open in a new tab.
// Checkbox and radio inputs, labels and buttons stay: creators build tabs, toggles and pop-ups
// from them with CSS alone (:checked, popovertarget). With no scripts and no forms they can't send anything.
const FRAME_DROP = 'script,iframe,frame,frameset,object,embed,applet,form,textarea,select,option,optgroup,meta,base,noscript,template,portal,dialog,canvas,title,param'
const FRAME_INPUTS = /^(checkbox|radio)$/i
const URL_ATTRS = /^(href|src|xlink:href|poster|background|srcset|data|lowsrc|dynsrc|cite|action)$/

function frameCss(css, vh) {
  return String(css || '')
    .replace(/expression\s*\(|-moz-binding|javascript\s*:|vbscript\s*:/gi, '/**/')
    // IE's behavior: property, but not scroll-behavior or overscroll-behavior.
    .replace(/(^|[^\w-])behavior\s*:/gi, '$1/**/')
    .replace(/@import\s+(?!url\(\s*['"]?https:|['"]https:)[^;]*;?/gi, '')
    // The frame grows to fit its content, so viewport heights would grow with it: pin them.
    .replace(/(-?\d*\.?\d+)[dsl]?vh\b/gi, (_, n) => `${Math.round(Number(n) * vh) / 100}px`)
}

// Fonts a page names but never loads: on JanitorAI the site supplies them. Generic families and
// fonts that come with the device are skipped; the rest are fetched from Google Fonts.
const DEVICE_FONTS = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|emoji|math|fangsong|inherit|initial|unset|revert|-apple-system|blinkmacsystemfont|arial( black)?|helvetica( neue)?|georgia|times( new roman)?|verdana|tahoma|trebuchet ms|courier( new)?|consolas|menlo|monaco|segoe ui.*|sf (pro|mono|compact).*|new york|cascadia .*|lucida .*|palatino( linotype)?|book antiqua|garamond|impact|comic sans ms|.*emoji|roboto|noto sans|noto serif)$/i
function cssFonts(css, into) {
  const add = (list) => {
    for (const part of String(list).split(',')) {
      const f = part.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
      if (f && f.length <= 50 && /^[A-Za-z0-9][A-Za-z0-9 -]*$/.test(f) && !DEVICE_FONTS.test(f)) into.add(f)
    }
  }
  for (const m of String(css || '').matchAll(/font-family\s*:\s*([^;}]+)/gi)) add(m[1].replace(/!important/i, ''))
  // font: [style weight] size[/line-height] family, family…
  for (const m of String(css || '').matchAll(/(?:^|[;{\s])font\s*:\s*([^;}]+)/gi)) {
    const f = /(?:^|\s)[\d.]+(?:px|em|rem|pt|%|vw|vh|ch|ex)?(?:\s*\/\s*[\d.]+[a-z%]*)?\s+(.+)$/i.exec(m[1].replace(/!important/i, '').trim())
    if (f) add(f[1])
  }
  return into
}

// JanitorAI shows creator notes inside its own page, so cards borrow the site's animations and
// component classes without defining them: a CCTV feed panned and its clock ticked with the
// site's `shine`, a floor plan whose rooms open a camera with its tooltip classes. JanitorAI won't
// serve its stylesheet to the cloud, so these are rebuilt from what cards expect of them (the
// clock in one card reads exactly what JanitorAI shows). Only for notes that came from JanitorAI;
// a card's own definitions come later in the page and win.
const JAI_MARK = /\b_(?:root|popup|modalClose)_[a-z0-9]{5}_\d+\b/
const JAI_SITE_CSS = [
  '@keyframes shine{from{transform:translateX(-100%)}to{transform:translateX(100%)}}',
  '@keyframes custom-light-off{from{opacity:1}to{opacity:0}}',
  '@keyframes dot{0%,60%,100%{opacity:.35;transform:scale(.8)}30%{opacity:1;transform:scale(1)}}',
  '@keyframes plus-shiny-username{from{background-position:0% 50%}to{background-position:200% 50%}}',
  '._root_l8p4e_1{position:relative}',
  '._popup_l8p4e_7{position:absolute;left:50%;bottom:calc(100% + 16px);z-index:20;width:max-content;max-width:100vw;padding:8px 12px;border-radius:8px;background:var(--bg-dark,#1f1f23);border:1px solid var(--border-color,rgba(255,255,255,.15));color:var(--text-primary,#f2f2f2);font-size:13px;line-height:1.4;text-align:left;box-shadow:0 8px 24px rgba(0,0,0,.5);transform:translateX(-50%);visibility:hidden;opacity:0;pointer-events:none;transition:opacity .15s,visibility .15s}',
  '._root_l8p4e_1:hover ._popup_l8p4e_7,._root_l8p4e_1:focus ._popup_l8p4e_7{visibility:visible;opacity:1}',
  '._modalClose_1nhc3_78{color:var(--text-secondary,#b9b9c3);cursor:pointer;transition:background-color .15s,color .15s}',
  '._modalClose_1nhc3_78:hover,._modalClose_1nhc3_78:focus{color:var(--text-primary,#fff);background-color:var(--colour-white-a10,rgba(255,255,255,.1))}',
].join('\n')

function frameBody(src, name, vh, fonts = new Set()) {
  const t = document.createElement('template')
  t.innerHTML = mdToHtml(src, name)
  const frag = t.content
  for (const el of frag.querySelectorAll(FRAME_DROP)) el.remove()
  for (const el of [...frag.querySelectorAll('*')]) {
    const tag = el.localName
    if (tag === 'link' && !(/\bstylesheet\b/i.test(el.getAttribute('rel') || '') && /^https:\/\//i.test(el.getAttribute('href') || ''))) { el.remove(); continue }
    if (tag === 'style') { el.textContent = frameCss(el.textContent, vh); cssFonts(el.textContent, fonts) }
    if (el.hasAttribute('style')) cssFonts(el.getAttribute('style'), fonts)
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase()
      if (n.startsWith('on') || n === 'srcdoc' || n === 'formaction' || n === 'ping' || n === 'http-equiv' || n === 'autoplay' || n === 'autofocus' || n === 'target') { el.removeAttribute(a.name); continue }
      if (n === 'style') { el.setAttribute('style', frameCss(a.value, vh)); continue }
      if (URL_ATTRS.test(n)) {
        const v = a.value.replace(/[\s\u0000-\u001f]+/g, '').toLowerCase()
        if (/^(javascript|vbscript|data:(?!image\/))/.test(v)) el.removeAttribute(a.name)
      }
    }
    if (tag === 'input' && !FRAME_INPUTS.test(el.getAttribute('type') || '')) { el.remove(); continue }
    if (tag === 'a') {
      const h = el.getAttribute('href') || ''
      if (h.startsWith('#')) el.setAttribute('target', '_self')
      else { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer') }
    } else if (tag === 'button') {
      el.setAttribute('type', 'button')
    } else if (tag === 'img') {
      el.setAttribute('referrerpolicy', 'no-referrer'); el.setAttribute('decoding', 'async')
    } else if (tag === 'audio' || tag === 'video') {
      el.setAttribute('controls', ''); el.setAttribute('preload', 'none')
    }
  }
  // A tap focuses a room, so its pop-up opens on any phone (hover alone isn't reliable on iOS).
  for (const el of frag.querySelectorAll('._root_l8p4e_1')) {
    if (el.querySelector('._popup_l8p4e_7') && !el.hasAttribute('tabindex') && el.localName !== 'a') el.setAttribute('tabindex', '0')
  }
  const box = document.createElement('div')
  box.appendChild(frag)
  return box.innerHTML
}

const cssVal = (v, d) => (String(v || '').replace(/[<>{};]/g, '').trim() || d)

const fontLinks = (fonts) => [...fonts].slice(0, 10).map((f) => {
  const fam = encodeURIComponent(f).replace(/%20/g, '+')
  // The regular face, then bold on its own: a font without a bold only fails that one request.
  return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${fam}&display=swap"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${fam}:wght@700&display=swap">`
}).join('')

function frameDoc(body, th, fonts = [], jai = false) {
  const csp = "default-src 'none'; script-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none'; form-action 'none'; base-uri 'none'; img-src https: http: data:; media-src https: data:; font-src https: data:; style-src 'unsafe-inline' https:"
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<base target="_blank">
${fontLinks(fonts)}
<style>
:root{color-scheme:${th.scheme}}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;background:transparent}
body{color:${th.color};font-family:${th.font};font-size:${th.size};line-height:1.5;overflow-wrap:break-word;overflow-x:auto;overflow-y:hidden}
#jh-notes{display:flow-root}
:where(img,video){max-width:100%;height:auto}
:where(a){color:#7fb4ff}
:where(p){margin:0 0 .75em}
:where(h1,h2,h3,h4,h5,h6){margin:.6em 0 .35em;line-height:1.25}
:where(h1){font-size:1.5em}:where(h2){font-size:1.3em}:where(h3){font-size:1.15em}:where(h4,h5,h6){font-size:1em}
:where(hr){border:0;border-top:1px solid ${th.border};margin:12px 0}
:where(table){border-collapse:collapse;max-width:100%}
:where(td,th){border:1px solid ${th.border};padding:4px 8px}
:where(blockquote){margin:8px 0;padding:2px 12px;border-left:3px solid ${th.border}}
:where(pre){white-space:pre-wrap;overflow-x:auto}
:where(summary){cursor:pointer;font-weight:600}
:where(ul,ol){padding-left:1.4em;margin:.3em 0 .75em}
:where(.jh-mdh){display:block;font-size:1.12em;font-weight:700;margin:.5em 0 .2em}
</style>${jai ? `<style>${JAI_SITE_CSS}</style>` : ''}</head><body><div id="jh-notes">${body}</div></body></html>`
}

function snippet(v, max = 300) {
  const s = stripHtml(v)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/\s+/g, ' ').trim()
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s
}

function fmtNum(n) {
  const x = Number(n)
  if (!Number.isFinite(x) || x <= 0) return '0'
  if (x >= 1e6) return (x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'm'
  if (x >= 1e3) return (x / 1e3).toFixed(x >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k'
  return String(Math.round(x))
}

const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }

function toMs(v) {
  if (!v) return 0
  if (typeof v === 'number') return v > 1e12 ? v : v * 1000
  const n = Number(v)
  if (Number.isFinite(n)) return n > 1e12 ? n : n * 1000
  const p = Date.parse(String(v).replace(' ', 'T'))
  return Number.isFinite(p) ? p : 0
}

function timeAgo(v) {
  const ms = toMs(v)
  if (!ms) return ''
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

// JanitorAI sends names and notes with HTML entities left in.
function decodeEntities(v) {
  const s = String(v ?? '')
  if (!s.includes('&')) return s
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32))
    .replace(/&amp;/g, '&')
}

// JanitorAI tag names carry their emoji up front ("👨 Male"): split them apart.
function jaTagParts(raw) {
  const s = decodeEntities(raw).trim()
  const m = /^([^\p{L}\p{N}]+?)\s*([\p{L}\p{N}].*)$/u.exec(s)
  const n = (m ? m[2] : s).trim()
  const e = m ? m[1].replace(/[\s#]+/g, '') : ''
  return { n, e: e || TAG_EMOJI[n.toLowerCase()] || '' }
}

function jaAvatar(name, width) {
  const a = String(name || '').trim()
  if (!a) return ''
  const u = /^https?:\/\//i.test(a) ? absUrl(a) : JA_IMG + a.split('/').map(encodeURIComponent).join('/')
  if (!u) return ''
  return width ? `${u}${u.includes('?') ? '&' : '?'}width=${width}` : u
}

// The sign-in bookmark. It runs on janitorai.com (the only page that can read its login) and
// encrypts the session with this user's key from the Lumiverse server. If Janitor Home opened
// that tab, the login goes straight back to it and the tab closes. Otherwise (JanitorAI opened
// in a browser, while Lumiverse lives in an app) it shows a code to copy and paste into
// Janitor Home, or can open Lumiverse in that browser. Either way the page then forgets the
// login (without logging out, which would end it for Janitor Home too), so the two never take
// turns refreshing one session. Kept compact, with no line comments and every semicolon,
// because it's squeezed onto one line.
async function jhSigninBookmark(K,L){
const d=document,h=location.hostname;
const W=d.createElement('div');
W.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#231d30;color:#f2eefa;border:1px solid #a066d3;border-radius:999px;padding:8px 16px;font:600 14px system-ui,sans-serif;white-space:nowrap';
W.textContent='Janitor Home: reading your JanitorAI login…';
W.setAttribute('data-jh-working','');
(d.body||d.documentElement).appendChild(W);
const A=(t)=>{W.remove();alert('Janitor Home: '+t);};
try{
if(!/(^|\.)janitorai\.com$/.test(h))return A('open janitorai.com, log in, then run this bookmark there.');
const re=/^(sb-[a-z0-9]+-auth-token)(?:\.(\d+))?=/;
let c=d.cookie.split(/;\s*/).filter((x)=>re.test(x)),ls='',raw='';
const nm=c.length?c[0].match(re)[1]:'';
c=c.filter((x)=>x.match(re)[1]===nm).sort((a,b)=>(a.match(re)[2]||0)-(b.match(re)[2]||0));
raw=c.join('; ');
if(!raw)for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-[a-z0-9]+-auth-token$/.test(k)){ls=k;raw=localStorage.getItem(k);}}
if(!raw)return A('you are not logged in on this page yet. Log in to JanitorAI, then run the bookmark again.');
const b=(t)=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),(x)=>x.charCodeAt(0));
const u=(a)=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const S=crypto.subtle,iv=crypto.getRandomValues(new Uint8Array(12));
const k=await S.importKey('raw',b(K),'AES-GCM',false,['encrypt']);
const m='v1.'+u(iv)+'.'+u(new Uint8Array(await S.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({t:Date.now(),raw})))));
const forget=()=>{for(const x of c){const n=x.split('=')[0];for(const D of['',';domain='+h,';domain=janitorai.com'])d.cookie=n+'=;Max-Age=0;path=/'+D;}if(ls)localStorage.removeItem(ls);};
const el=(tag,css,text,parent)=>{const e=d.createElement(tag);e.style.cssText=css;if(text)e.textContent=text;parent.appendChild(e);return e;};
const panel=()=>{
forget();
const bt='display:block;width:100%;margin:12px 0 0;padding:12px;border:0;border-radius:12px;font:600 16px system-ui,sans-serif;cursor:pointer;color:#fff;';
const bg=el('div','position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;background:rgba(8,6,14,.92);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;font:15px/1.45 system-ui,sans-serif;color:#f2eefa;text-align:left',0,d.body);
bg.setAttribute('data-jh-signin','');
const box=el('div','max-width:400px;width:100%;background:#231d30;border:1px solid #4b3d66;border-radius:16px;padding:18px;box-sizing:border-box',0,bg);
el('b','display:block;font-size:18px;margin-bottom:6px','Janitor Home sign-in',box);
el('div','opacity:.85','Copy this code, go back to Janitor Home, paste it in the JanitorAI box and tap Save. The code works for 15 minutes. This tab has forgotten its JanitorAI login, so the two never clash.',box);
const cp=el('button',bt+'background:#a066d3','Copy sign-in code',box);
const ta=el('textarea','display:none;width:100%;height:90px;margin-top:10px;font:12px monospace;box-sizing:border-box;color:#111;background:#fff',0,box);
ta.value=m;ta.readOnly=true;
cp.onclick=async()=>{try{await navigator.clipboard.writeText(m);cp.textContent='Copied ✓';}catch(e){ta.style.display='block';ta.focus();ta.select();let y=false;try{y=d.execCommand('copy');}catch(e){}cp.textContent=y?'Copied ✓':'Copy the code below';}};
el('button',bt+'background:#3a3150','Open Lumiverse in this browser instead',box).onclick=()=>{location.href=L+'/\x23jh-ja='+m;};
el('button',bt+'background:transparent;color:#cbbfe0;border:1px solid #4b3d66','Close',box).onclick=()=>bg.remove();
};
const o=window.opener;
if(!o)return panel();
const N=u(crypto.getRandomValues(new Uint8Array(9)));
let ok=0;
addEventListener('message',(e)=>{if(!ok&&e.source===o&&e.data&&e.data.jhJaAck===N){ok=1;forget();close();setTimeout(()=>A('done. You can close this tab.'),600);}});
try{o.postMessage({jhJa:m,n:N},'*');}catch(e){}
setTimeout(()=>{if(!ok)panel();},2000);
}catch(e){A('something went wrong ('+((e&&e.message)||e)+'). Send a screenshot of this.');}
finally{W.remove();}
}
// The PC helper, exactly as pc-helper/Janitor Home helper.cmd in the repo (the tests check they match).
const HELPER_CMD = "0</* :\r\n@echo off\r\ntitle Janitor Home PC helper\r\nwhere node >nul 2>nul\r\nif errorlevel 1 goto nonode\r\nnode \"%~f0\" %*\r\necho.\r\npause\r\nexit /b\r\n:nonode\r\necho Node.js is not installed. Get it from https://nodejs.org - JAR's start.bat installs it too.\r\necho.\r\npause\r\nexit /b 1\r\n*/0;\r\n// Janitor Home PC helper.\r\n//\r\n// Double-click this file on the PC that runs Lumiverse (Windows), or run\r\n// \"node 'Janitor Home helper.cmd'\" anywhere, and leave it running. It does two things\r\n// for Janitor Home, which asks it at http://127.0.0.1:4646:\r\n//\r\n// 1. Signing in. When you tap \"Sign in on my PC\", it opens JanitorAI in a fresh browser\r\n//    window of its own. You log in there (captcha and all), it picks up the login,\r\n//    closes the window and wipes that window's data, then hands the login to Janitor\r\n//    Home. The login then lives only in Janitor Home, so nothing takes turns refreshing it.\r\n// 2. Searching. JanitorAI's firewall only answers a real browser on janitorai.com now,\r\n//    so it keeps one JanitorAI window open, minimised, and runs Janitor Home's\r\n//    searches inside it, the way JanitorAI's own page does. That window is never\r\n//    signed in: Janitor Home's login goes along with each search and isn't kept.\r\n//\r\n// It talks to nothing else, and only Janitor Home's server (with the X-Janitor-Home\r\n// header, at this PC's own address) can ask.\r\n//\r\n// The first lines above are a small Windows batch file: they run this same file\r\n// with Node.js. To Node they are just \"0 < 0\" and a comment.\r\n//\r\n// Options: --port 4646, --browser \"path to chrome.exe or msedge.exe\".\r\n\r\nconst http = require('http')\r\nconst fs = require('fs')\r\nconst os = require('os')\r\nconst path = require('path')\r\nconst { spawn } = require('child_process')\r\n\r\nconst VERSION = 2\r\nconst argv = process.argv.slice(2)\r\nconst opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined }\r\nconst PORT = Number(opt('--port') || process.env.JH_HELPER_PORT || 4646)\r\nconst START_URL = process.env.JH_HELPER_URL || 'https://janitorai.com/'\r\nconst SITE = process.env.JH_HELPER_SITE || 'janitorai.com' // the address to take the login from\r\nconst EXTRA = (process.env.JH_HELPER_ARGS || '').split(' ').filter(Boolean)\r\nconst sleep = (ms) => new Promise((r) => setTimeout(r, ms))\r\nconst say = (msg) => console.log(msg)\r\n\r\nlet state = 'idle' // idle | opening | waiting | ready | done | closed | error\r\nlet problem = ''\r\nlet raw = ''\r\nlet win = null\r\nlet readyTimer = null\r\nlet handTimer = null\r\nconst pending = new Set() // windows still closing, folders still being deleted\r\nconst track = (p) => { pending.add(p); p.finally(() => pending.delete(p)); return p }\r\nconst settle = () => Promise.race([Promise.all([...pending]), sleep(15000)])\r\n\r\n// ---------- finding a browser ----------\r\n\r\nfunction onPath(names) {\r\n  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)\r\n  for (const n of names) for (const d of dirs) { const p = path.join(d, n); if (fs.existsSync(p)) return p }\r\n  return ''\r\n}\r\n\r\nfunction playwrightChromium() {\r\n  const home = os.homedir()\r\n  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH,\r\n    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright'),\r\n    path.join(home, 'Library', 'Caches', 'ms-playwright'),\r\n    path.join(home, '.cache', 'ms-playwright')].filter(Boolean)\r\n  const inner = ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux64/chrome', 'chrome-linux/chrome',\r\n    'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']\r\n  for (const root of roots) {\r\n    let dirs = []\r\n    try { dirs = fs.readdirSync(root).filter((d) => /^chromium-\\d+$/.test(d)).sort().reverse() } catch { continue }\r\n    for (const d of dirs) for (const i of inner) { const p = path.join(root, d, i); if (fs.existsSync(p)) return p }\r\n  }\r\n  return ''\r\n}\r\n\r\nfunction findBrowser() {\r\n  const given = opt('--browser') || process.env.JH_HELPER_BROWSER\r\n  if (given) return fs.existsSync(given) ? given : ''\r\n  const env = process.env\r\n  const pf = env.ProgramFiles || env.PROGRAMFILES, pf86 = env['ProgramFiles(x86)'], local = env.LOCALAPPDATA\r\n  const candidates = process.platform === 'win32' ? [\r\n    pf && path.join(pf, 'Google/Chrome/Application/chrome.exe'),\r\n    pf86 && path.join(pf86, 'Google/Chrome/Application/chrome.exe'),\r\n    local && path.join(local, 'Google/Chrome/Application/chrome.exe'),\r\n    pf86 && path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'),\r\n    pf && path.join(pf, 'Microsoft/Edge/Application/msedge.exe'),\r\n    pf && path.join(pf, 'BraveSoftware/Brave-Browser/Application/brave.exe'),\r\n    local && path.join(local, 'BraveSoftware/Brave-Browser/Application/brave.exe'),\r\n  ] : process.platform === 'darwin' ? [\r\n    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',\r\n    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',\r\n    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',\r\n    '/Applications/Chromium.app/Contents/MacOS/Chromium',\r\n  ] : [onPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'])]\r\n  for (const c of candidates) if (c && fs.existsSync(c)) return c\r\n  return playwrightChromium() // JAR installs one\r\n}\r\n\r\n// ---------- talking to the browser (Chrome DevTools Protocol) ----------\r\n\r\nasync function devtoolsAddress(dir, w) {\r\n  const file = path.join(dir, 'DevToolsActivePort')\r\n  for (let i = 0; i < 150 && !w.exited; i++) {\r\n    try {\r\n      const [port, wsPath] = fs.readFileSync(file, 'utf8').split(/\\r?\\n/)\r\n      if (Number(port) && wsPath) return `ws://127.0.0.1:${Number(port)}${wsPath}`\r\n    } catch { /* not written yet */ }\r\n    await sleep(200)\r\n  }\r\n  throw new Error('The browser window did not get ready.')\r\n}\r\n\r\nfunction connect(url) {\r\n  return new Promise((resolve, reject) => {\r\n    const ws = new WebSocket(url)\r\n    const pending = new Map()\r\n    let id = 0\r\n    ws.onopen = () => resolve({\r\n      call(method, params = {}, ms = 8000, sessionId = '') {\r\n        return new Promise((res, rej) => {\r\n          const n = ++id\r\n          const t = setTimeout(() => { pending.delete(n); rej(new Error(`${method} timed out`)) }, ms)\r\n          pending.set(n, { res: (v) => { clearTimeout(t); res(v) }, rej: (e) => { clearTimeout(t); rej(e) } })\r\n          try { ws.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })) } catch (e) { pending.delete(n); clearTimeout(t); rej(e) }\r\n        })\r\n      },\r\n      close() { try { ws.close() } catch { /* already closed */ } },\r\n    })\r\n    ws.onmessage = (ev) => {\r\n      let m\r\n      try { m = JSON.parse(String(ev.data)) } catch { return }\r\n      const p = pending.get(m.id)\r\n      if (!p) return\r\n      pending.delete(m.id)\r\n      if (m.error) p.rej(new Error(m.error.message || 'browser error'))\r\n      else p.res(m.result || {})\r\n    }\r\n    ws.onerror = () => reject(new Error('Could not talk to the browser window.'))\r\n    ws.onclose = () => { for (const p of pending.values()) p.rej(new Error('closed')); pending.clear() }\r\n  })\r\n}\r\n\r\n// JanitorAI keeps its Supabase login in sb-<project>-auth-token, sometimes split into .0, .1...\r\nfunction sessionFrom(cookies) {\r\n  const ours = cookies.filter((c) => {\r\n    const d = String(c.domain || '').replace(/^\\./, '').toLowerCase()\r\n    return (d === SITE || d.endsWith(`.${SITE}`)) && /^sb-[a-z0-9]+-auth-token(\\.\\d+)?$/.test(c.name)\r\n  })\r\n  if (!ours.length) return ''\r\n  const base = ours[0].name.replace(/\\.\\d+$/, '')\r\n  const parts = ours.filter((c) => c.name.replace(/\\.\\d+$/, '') === base)\r\n    .sort((a, b) => Number((a.name.match(/\\.(\\d+)$/) || [0, 0])[1]) - Number((b.name.match(/\\.(\\d+)$/) || [0, 0])[1]))\r\n  let joined = parts.map((c) => c.value).join('')\r\n  try { joined = decodeURIComponent(joined) } catch { /* as is */ }\r\n  let data = null\r\n  try {\r\n    data = joined.startsWith('base64-')\r\n      ? JSON.parse(Buffer.from(joined.slice(7).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))\r\n      : JSON.parse(joined)\r\n  } catch { return '' }\r\n  if (Array.isArray(data)) data = { access_token: data[0], refresh_token: data[1] }\r\n  if (!data || typeof data.access_token !== 'string' || !data.access_token || !data.refresh_token) return ''\r\n  return parts.map((c) => `${c.name}=${c.value}`).join('; ')\r\n}\r\n\r\n// ---------- the login window ----------\r\n\r\nfunction removeDir(dir) {\r\n  return track((async () => {\r\n    for (let i = 0; i < 40; i++) {\r\n      try { fs.rmSync(dir, { recursive: true, force: true }); return } catch { await sleep(250) }\r\n    }\r\n  })())\r\n}\r\n\r\nfunction closeWindow(w) {\r\n  if (!w || w.closing) return Promise.resolve()\r\n  w.closing = true\r\n  if (win === w) win = null\r\n  return track(shutWindow(w))\r\n}\r\n\r\nasync function shutWindow(w) {\r\n  if (w.cdp) {\r\n    try { await w.cdp.call('Browser.close', {}, 3000) } catch { /* fall through */ }\r\n    w.cdp.close()\r\n  }\r\n  for (let i = 0; i < 50 && !w.exited; i++) await sleep(100)\r\n  if (!w.exited) { try { w.proc.kill() } catch { /* gone */ } }\r\n  for (let i = 0; i < 30 && !w.exited; i++) await sleep(100)\r\n  await removeDir(w.dir)\r\n}\r\n\r\nfunction openWindow() {\r\n  if (win) return\r\n  const exe = findBrowser()\r\n  if (!exe) {\r\n    state = 'error'\r\n    problem = 'No Chrome, Edge or Brave was found on the PC. Start the helper with --browser \"path to the browser\".'\r\n    say(problem)\r\n    return\r\n  }\r\n  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'janitor-home-login-'))\r\n  state = 'opening'\r\n  problem = ''\r\n  raw = ''\r\n  const proc = spawn(exe, [`--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',\r\n    '--disable-search-engine-choice-screen', ...EXTRA, '--new-window', START_URL], { stdio: 'ignore' })\r\n  const w = win = { proc, dir, cdp: null, exited: false, closing: false }\r\n  proc.on('error', (e) => {\r\n    w.exited = true\r\n    if (win === w) win = null\r\n    state = 'error'\r\n    problem = `Could not start ${path.basename(exe)}: ${e.message}`\r\n    say(problem)\r\n    removeDir(dir)\r\n  })\r\n  proc.on('exit', () => {\r\n    w.exited = true\r\n    if (w.closing) return\r\n    if (win === w) win = null\r\n    if (state === 'opening' || state === 'waiting') {\r\n      state = 'closed'\r\n      say('The login window was closed before a JanitorAI login showed up. Tap \"Sign in on my PC\" in Janitor Home to open it again.')\r\n    }\r\n    removeDir(dir)\r\n  })\r\n  say(`Opening JanitorAI in ${path.basename(exe)}. Log in to JanitorAI in that window.`)\r\n  ;(async () => {\r\n    try {\r\n      w.cdp = await connect(await devtoolsAddress(dir, w))\r\n      if (w.exited || w.closing) return\r\n      state = 'waiting'\r\n      while (win === w && !w.exited) {\r\n        await sleep(1500)\r\n        let found = ''\r\n        try { found = sessionFrom((await w.cdp.call('Storage.getCookies')).cookies || []) } catch { continue }\r\n        if (!found) continue\r\n        await sleep(1200) // a split login may still be writing its second half\r\n        try { found = sessionFrom((await w.cdp.call('Storage.getCookies')).cookies || []) || found } catch { /* keep the first */ }\r\n        // \"ready\" stops another window opening; the login is handed out once this one is gone.\r\n        state = 'ready'\r\n        say('Got your JanitorAI login. Closing the window and wiping its data...')\r\n        await closeWindow(w)\r\n        if (state !== 'ready') return // stopped meanwhile\r\n        raw = found\r\n        say('Now tap \"Sign in on my PC\" in Janitor Home (drawer tab, under JanitorAI), if you have not already.')\r\n        clearTimeout(readyTimer)\r\n        readyTimer = setTimeout(() => {\r\n          if (state !== 'ready') return\r\n          raw = ''\r\n          state = 'idle'\r\n          say('Janitor Home did not collect the login within 15 minutes, so it was forgotten. Run the helper again when you are ready.')\r\n        }, 15 * 60 * 1000)\r\n        return\r\n      }\r\n    } catch (e) {\r\n      if (w.exited || w.closing) return\r\n      state = 'error'\r\n      problem = String((e && e.message) || e)\r\n      say(`Something went wrong: ${problem}`)\r\n      closeWindow(w)\r\n    }\r\n  })()\r\n}\r\n\r\nfunction finish() {\r\n  raw = ''\r\n  state = 'done'\r\n  clearTimeout(readyTimer)\r\n  clearTimeout(handTimer)\r\n  say('Janitor Home is signed in to JanitorAI. All your devices share that login.')\r\n  say('Leave this window open: Janitor Home searches JanitorAI through it.')\r\n}\r\n\r\n// ---------- the JanitorAI window Janitor Home searches through ----------\r\n\r\nconst JA_ORIGIN = (process.env.JH_HELPER_JA_ORIGIN || 'https://janitorai.com').replace(/\\/+$/, '')\r\nconst BRIDGE_ARGS = (process.env.JH_HELPER_BRIDGE_ARGS || '').split(' ').filter(Boolean)\r\nconst CHECK_WAIT = Number(process.env.JH_HELPER_CHECK_WAIT || 15000) // for Cloudflare to pass by itself\r\n// Kept between runs, so JanitorAI's checks are remembered. Never signed in.\r\nconst PROFILE = process.env.JH_HELPER_PROFILE\r\n  || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.cache'), 'Janitor Home helper', 'JanitorAI window')\r\n// Only JanitorAI's catalogue, read-only: the same list Janitor Home's server keeps.\r\nconst READS = [\r\n  /^\\/hampter\\/characters(?:\\?[^#\\s]{0,4000})?$/,\r\n  /^\\/hampter\\/characters\\/[A-Za-z0-9-]{6,64}$/,\r\n  /^\\/hampter\\/script\\/[A-Za-z0-9-]{8,64}$/,\r\n  /^\\/hampter\\/tags$/,\r\n]\r\nconst CHECK_RE = /Just a moment|__cf_chl|cf-error-details|Attention Required|Verifying you are human|checking your browser/i\r\nconst trouble = (code, message = '') => Object.assign(new Error(message || code), { problem: code })\r\n\r\nlet bridge = null // { proc, cdp, session, target, exited, closing, autoShown, checking }\r\nlet bridgeOpening = null\r\n\r\n// A JanitorAI window left running by a helper that was stopped hard holds the profile: close it.\r\nasync function closeLeftover() {\r\n  try {\r\n    const [port, wsPath] = fs.readFileSync(path.join(PROFILE, 'DevToolsActivePort'), 'utf8').split(/\\r?\\n/)\r\n    if (!Number(port) || !wsPath) return\r\n    const old = await Promise.race([connect(`ws://127.0.0.1:${Number(port)}${wsPath}`), sleep(2000).then(() => null)])\r\n    if (!old) return\r\n    try { await old.call('Browser.close', {}, 3000) } catch { /* going */ }\r\n    old.close()\r\n    await sleep(1000)\r\n  } catch { /* nothing left over */ }\r\n}\r\n\r\nasync function openBridge() {\r\n  const exe = findBrowser()\r\n  if (!exe) throw trouble('error', 'No Chrome, Edge or Brave was found on the PC. Start the helper with --browser \"path to the browser\".')\r\n  fs.mkdirSync(PROFILE, { recursive: true })\r\n  await closeLeftover()\r\n  for (const f of ['SingletonLock', 'SingletonSocket', 'SingletonCookie', 'DevToolsActivePort']) {\r\n    try { fs.rmSync(path.join(PROFILE, f), { force: true }) } catch { /* in use */ }\r\n  }\r\n  const proc = spawn(exe, [`--user-data-dir=${PROFILE}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',\r\n    '--disable-search-engine-choice-screen', '--disable-blink-features=AutomationControlled',\r\n    // Minimised, it must still answer straight away.\r\n    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',\r\n    '--window-size=1100,800', ...BRIDGE_ARGS, '--new-window', `${JA_ORIGIN}/`], { stdio: 'ignore' })\r\n  const b = bridge = { proc, cdp: null, session: '', target: '', exited: false, closing: false, autoShown: true, checking: false }\r\n  proc.on('error', () => { b.exited = true; if (bridge === b) bridge = null })\r\n  proc.on('exit', () => {\r\n    b.exited = true\r\n    if (bridge === b) bridge = null\r\n    if (!b.closing) say('The JanitorAI window was closed. It opens again the next time Janitor Home searches.')\r\n  })\r\n  say(`Opening a JanitorAI window in ${path.basename(exe)} for Janitor Home's searches. It minimises itself: leave it open.`)\r\n  try {\r\n    b.cdp = await connect(await devtoolsAddress(PROFILE, b))\r\n    let page = null\r\n    for (let i = 0; i < 50 && !page && !b.exited; i++) {\r\n      const { targetInfos = [] } = await b.cdp.call('Target.getTargets')\r\n      const pages = targetInfos.filter((t) => t.type === 'page')\r\n      // A browser's own welcome tab may come first: prefer JanitorAI's.\r\n      page = pages.find((t) => String(t.url).startsWith(JA_ORIGIN)) || (i >= 10 ? pages[0] : null)\r\n      if (!page) await sleep(200)\r\n    }\r\n    if (!page) throw new Error('The JanitorAI window did not open.')\r\n    b.target = page.targetId\r\n    b.session = (await b.cdp.call('Target.attachToTarget', { targetId: page.targetId, flatten: true })).sessionId\r\n    return b\r\n  } catch (e) {\r\n    closeBridge(b)\r\n    throw e\r\n  }\r\n}\r\n\r\nfunction closeBridge(b) {\r\n  if (!b || b.closing) return Promise.resolve()\r\n  b.closing = true\r\n  if (bridge === b) bridge = null\r\n  return track((async () => {\r\n    if (b.cdp) {\r\n      try { await b.cdp.call('Browser.close', {}, 3000) } catch { /* fall through */ }\r\n      b.cdp.close()\r\n    }\r\n    for (let i = 0; i < 50 && !b.exited; i++) await sleep(100)\r\n    if (!b.exited) { try { b.proc.kill() } catch { /* gone */ } }\r\n  })())\r\n}\r\n\r\nasync function showBridge(b, windowState) {\r\n  try {\r\n    const { windowId } = await b.cdp.call('Browser.getWindowForTarget', { targetId: b.target })\r\n    await b.cdp.call('Browser.setWindowBounds', { windowId, bounds: { windowState } })\r\n    if (windowState === 'normal') await b.cdp.call('Page.bringToFront', {}, 3000, b.session)\r\n  } catch { /* no window to move (headless), or it's gone */ }\r\n}\r\n\r\nasync function pageState(b) {\r\n  const r = await b.cdp.call('Runtime.evaluate', {\r\n    expression: 'JSON.stringify([document.readyState, location.origin, document.title, document.body ? document.body.innerText.slice(0, 600) : \"\"])',\r\n    returnByValue: true,\r\n  }, 5000, b.session)\r\n  try {\r\n    const [ready, origin, title, text] = JSON.parse(r.result.value)\r\n    return { ready, origin, title: String(title || ''), text: String(text || '') }\r\n  } catch { return { ready: '', origin: '', title: '', text: '' } }\r\n}\r\n\r\n// The window, on janitorai.com and past Cloudflare's check. Throws problem 'starting' or 'check'.\r\nasync function readyBridge() {\r\n  if (!bridge || bridge.exited || bridge.closing) {\r\n    if (!bridgeOpening) bridgeOpening = openBridge().finally(() => { bridgeOpening = null })\r\n    await bridgeOpening\r\n  } else if (bridgeOpening) await bridgeOpening\r\n  const b = bridge\r\n  if (!b || !b.session) throw trouble('starting')\r\n  // A real browser usually passes Cloudflare's check by itself within a few seconds.\r\n  const until = Date.now() + (b.checking ? 0 : CHECK_WAIT)\r\n  for (;;) {\r\n    let st\r\n    try { st = await pageState(b) } catch { st = { ready: 'loading', origin: '', title: '', text: '' } } // between pages\r\n    const checking = CHECK_RE.test(`${st.title} ${st.text}`)\r\n    if (st.origin === JA_ORIGIN && st.ready !== 'loading' && !checking) break\r\n    // Somewhere else (a welcome page, or JanitorAI was clicked away from): back to JanitorAI.\r\n    if (st.ready === 'complete' && st.origin !== JA_ORIGIN && !checking && !b.sentHome) {\r\n      b.sentHome = true\r\n      try { await b.cdp.call('Page.navigate', { url: `${JA_ORIGIN}/` }, 5000, b.session) } catch { /* try again next time */ }\r\n    }\r\n    if (Date.now() >= until) {\r\n      if (!checking) throw trouble('starting')\r\n      if (!b.checking) {\r\n        b.checking = true\r\n        b.autoShown = true\r\n        await showBridge(b, 'normal')\r\n        say('JanitorAI wants to check this PC. Pass the check in the JanitorAI window, then search again in Janitor Home.')\r\n      }\r\n      throw trouble('check')\r\n    }\r\n    await sleep(500)\r\n  }\r\n  b.sentHome = false\r\n  if (b.checking) { b.checking = false; say('JanitorAI\\'s check is done.') }\r\n  if (b.autoShown) { b.autoShown = false; await showBridge(b, 'minimized') }\r\n  return b\r\n}\r\n\r\nasync function bridgeFetch(p, token) {\r\n  const b = await readyBridge()\r\n  const expression = `(async () => {\r\n    const h = { Accept: 'application/json' }\r\n    ${token ? `h.Authorization = 'Bearer ' + ${JSON.stringify(token)}` : ''}\r\n    const r = await fetch(${JSON.stringify(p)}, { headers: h, credentials: 'same-origin' })\r\n    return { status: r.status, body: (await r.text()).slice(0, 4000000) }\r\n  })()`\r\n  let r\r\n  try {\r\n    r = await b.cdp.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, 15000, b.session)\r\n  } catch (e) {\r\n    if (b.exited || b.closing) throw trouble('starting')\r\n    throw e\r\n  }\r\n  if (r.exceptionDetails) {\r\n    // The page was changing (JanitorAI reloading itself, say): it'll be back in a moment.\r\n    if (/context was destroyed|Cannot find context|navigat/i.test(JSON.stringify(r.exceptionDetails))) throw trouble('starting')\r\n    throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text || 'The search failed in the JanitorAI window.')\r\n  }\r\n  const out = (r.result && r.result.value) || {}\r\n  const body = String(out.body || '')\r\n  if (!/^\\s*[[{]/.test(body) && CHECK_RE.test(body.slice(0, 3000))) {\r\n    // Cloudflare wants to check again: reload, so the window runs the check.\r\n    say('JanitorAI asked for its check again. Reloading the JanitorAI window...')\r\n    try { await b.cdp.call('Page.reload', {}, 5000, b.session) } catch { /* it'll show */ }\r\n  } else if (/Access Restricted|blocked by our firewall/i.test(body.slice(0, 3000))) {\r\n    say('JanitorAI\\'s firewall turned this PC away too (\"Access Restricted\"). A VPN on the PC or router can cause that.')\r\n  }\r\n  return { status: Number(out.status || 0), body }\r\n}\r\n\r\nfunction readBody(req, limit) {\r\n  return new Promise((resolve, reject) => {\r\n    let size = 0\r\n    const parts = []\r\n    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too big')); req.destroy() } else parts.push(c) })\r\n    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')))\r\n    req.on('error', reject)\r\n  })\r\n}\r\n\r\n// ---------- the address Janitor Home asks at ----------\r\n\r\nconst server = http.createServer((req, res) => {\r\n  const send = (status, body) => {\r\n    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })\r\n    res.end(JSON.stringify({ app: 'janitor-home-helper', version: VERSION, ...body }))\r\n  }\r\n  // Only this PC's own address, and only with Janitor Home's header: a web page can't add\r\n  // that header without asking first, and this never answers that question.\r\n  const host = String(req.headers.host || '').toLowerCase()\r\n  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`, `[::1]:${PORT}`].includes(host)) return send(403, { error: 'Wrong address.' })\r\n  if (req.headers['x-janitor-home'] !== '1') return send(403, { error: 'Only Janitor Home can use this helper.' })\r\n  const url = String(req.url || '').split('?')[0]\r\n  if (req.method === 'GET' && url === '/status') return send(200, { state, problem })\r\n  if (req.method === 'POST' && url === '/start') {\r\n    if (state !== 'ready' && !win) openWindow()\r\n    return send(200, { state, problem })\r\n  }\r\n  if (req.method === 'GET' && url === '/session') {\r\n    if (state !== 'ready' || !raw) return send(200, { state, problem })\r\n    // Kept until Janitor Home says it has it (POST /done), or two minutes.\r\n    clearTimeout(handTimer)\r\n    handTimer = setTimeout(() => { if (state === 'ready') finish() }, 2 * 60 * 1000)\r\n    return send(200, { state, raw })\r\n  }\r\n  if (req.method === 'POST' && url === '/done') {\r\n    send(200, { state: 'done' })\r\n    if (state === 'ready') finish()\r\n    return\r\n  }\r\n  if (req.method === 'POST' && url === '/ja') {\r\n    readBody(req, 64 * 1024).then(async (text) => {\r\n      let d = null\r\n      try { d = JSON.parse(text) } catch { /* below */ }\r\n      const p = String((d && d.path) || '')\r\n      const token = d && typeof d.token === 'string' ? d.token : ''\r\n      if (!READS.some((re) => re.test(p)) || token.length > 8192) return send(400, { error: 'Not allowed.' })\r\n      // Lumiverse gives up after 30 seconds: answer before then, and let Janitor Home ask again.\r\n      const work = bridgeFetch(p, token)\r\n      work.catch(() => {})\r\n      try {\r\n        send(200, await Promise.race([work, sleep(24000).then(() => { throw trouble('starting') })]))\r\n      } catch (e) {\r\n        if (!e.problem) {\r\n          say(`The JanitorAI window hit a problem: ${(e && e.message) || e}. It reopens on the next search.`)\r\n          closeBridge(bridge)\r\n        }\r\n        send(200, { problem: e.problem || 'error', message: e.problem === 'error' || !e.problem ? String((e && e.message) || e) : '' })\r\n      }\r\n    }, () => send(400, { error: 'Not allowed.' }))\r\n    return\r\n  }\r\n  if (req.method === 'POST' && url === '/cancel') {\r\n    const w = win\r\n    raw = ''\r\n    state = 'idle'\r\n    if (w) closeWindow(w)\r\n    say('Stopped. Tap \"Sign in on my PC\" in Janitor Home to try again.')\r\n    return send(200, { state })\r\n  }\r\n  send(404, { error: 'Not found.' })\r\n})\r\n\r\nif (typeof WebSocket === 'undefined') {\r\n  say(`This helper needs Node.js 22 or newer, and this PC has ${process.version}. Get the current version from https://nodejs.org`)\r\n  process.exit(1)\r\n}\r\nserver.on('error', (e) => {\r\n  say(e && e.code === 'EADDRINUSE'\r\n    ? `Something is already using port ${PORT}. Is the helper already open in another window?`\r\n    : `Could not start: ${(e && e.message) || e}`)\r\n  process.exit(1)\r\n})\r\nserver.listen(PORT, '127.0.0.1', () => {\r\n  say(`Janitor Home PC helper ${VERSION} is running. Leave this window open.`)\r\n  say('- Janitor Home searches JanitorAI through it, in a JanitorAI window that minimises itself.')\r\n  say('- To sign in to JanitorAI, tap \"Sign in on my PC\" in Janitor Home (drawer tab, under JanitorAI). It works from your phone too.')\r\n})\r\nlet quitting = false\r\nconst quit = async () => {\r\n  if (quitting) return\r\n  quitting = true\r\n  if (win) closeWindow(win)\r\n  if (bridge) closeBridge(bridge)\r\n  await settle()\r\n  process.exit(0)\r\n}\r\nprocess.on('SIGINT', quit)\r\nprocess.on('SIGTERM', quit)\r\nprocess.on('SIGHUP', quit) // the console window was closed (Windows)\r\n"
const HELPER_FILE = 'Janitor Home helper.cmd'

function signinBookmarklet(key, origin) {
  const src = `(${String(jhSigninBookmark)})(${JSON.stringify(String(key))},${JSON.stringify(String(origin))})`
  return 'javascript:' + encodeURIComponent('void ' + src.replace(/\n\s*/g, ''))
}

function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback } catch { return fallback }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or unavailable */ }
}

function parseScore(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.trim().replace(/%$/, ''))
    return Number.isFinite(n) ? n : null
  }
  return null
}

function absUrl(raw, base) {
  const s = String(raw || '').trim()
  if (!s) return ''
  try {
    const u = new URL(s, base)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''
  } catch { return '' }
}


// Stable 0..1 per key, so exploration noise doesn't reshuffle on every render.
function hash01(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 10000) / 10000
}

const normTag = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '')
const JANNY_BY_NORM = Object.fromEntries(Object.entries(JANNY_TAGS).map(([id, [n]]) => [normTag(n), { v: id, n }]))
// Tags almost every bot carries: they still count, but much less.
const GENERIC_TAGS = new Set(['nsfw', 'sfw', 'female', 'male', 'oc', 'fictional', 'anypov', 'roleplay', 'english', 'original', 'human', 'limitless', 'character', 'malepov', 'femalepov', 'smut', 'nonbinary'])
const damp = (k) => (GENERIC_TAGS.has(k) ? 0.4 : 1)

// ── Words from descriptions, for "more like the bots you chat with" ──
const STOPWORDS = new Set(`a about above after again against all almost also always am an and any anyone anything are around as at away back be became because become becomes been before being below between both but by came can cannot could did do does doing done down during each either else enough even ever every everyone everything few for from further get gets getting give given gives go goes going gone got had has have having he her here hers herself him himself his how however i if in into is it its itself just know known least less let like likes made make makes making many may me might mine more most much must my myself never new no nor not nothing now of off often on once one only or other others our ours out over own per perhaps quite rather really said same say says see seem seems she should since so some someone something sometimes still such take takes than that the their theirs them themselves then there these they thing things this those though through thus to together too toward towards under until up upon us usually very via was way ways we well were what whatever when where whether which while who whom whose why will with within without would yet you your yours yourself
user users char chars character characters bot bots roleplay rp story stories scenario scenarios personality description name names age aged years year old gender sex pronouns height weight appearance body hair eyes eye skin wears wearing outfit clothing clothes speech trait traits background backstory relationship relationships occupation job species race sexuality orientation dislike dislikes love loves loved hate hates goal goals quirk quirks behavior behaviour skill skills ability abilities world setting info information note notes please enjoy card cards token tokens greeting greetings alternate first message messages chat chats pov anypov nsfw sfw content warning warnings lorebook created creator credit credits art artist image images img http https www com png jpg jpeg webp gif link links lot lots kind sort bit little big small large tall short long good bad great best better high low left right next last day days night time times life live lives lived living people person man woman men women girl girls boy boys guy guys someone somewhere around hand hands face head eyes look looks looking tell told talk talks talking feel feels feeling want wants wanted need needs`.split(/\s+/))

function stemWord(w) {
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 5 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2)
  if (w.length > 4 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1)
  return w
}

// Lowercase content words, light-stemmed, minus macros, markup, links and the bot's own name.
function textTerms(text, skipName) {
  const skip = new Set(String(skipName || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean))
  const out = []
  const s = dropCode(text).replace(/\{\{[^}]*\}\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/https?:\/\/\S+/g, ' ').toLowerCase()
  for (const raw of s.split(/[^a-z']+/)) {
    const w = raw.replace(/'s$|'/g, '')
    if (w.length < 3 || w.length > 20 || STOPWORDS.has(w) || skip.has(w)) continue
    const st = stemWord(w)
    if (!STOPWORDS.has(st) && !skip.has(st)) out.push(st)
  }
  return out
}

const ICONS = {
  search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h12v9H9l-4 3v-3H4z"/><path d="M16 9h4v8h-1v3l-4-3h-5v-2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  books: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  chevDown: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>',
  swap: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
  filter: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2l1.8 5.6L19.5 9l-5.7 1.6L12 16l-1.8-5.4L4.5 9l5.7-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
}

// ───────────────────────── styles ─────────────────────────

const CSS = `
.jh-root {
  --jh-accent: var(--lumiverse-primary, #a066d3);
  --jh-gold: #e7b94e;
  --jh-panel: color-mix(in srgb, var(--lumiverse-bg, #26262c) 94%, transparent);
  --jh-text: var(--lumiverse-text, #f2eefa);
  --jh-dim: var(--lumiverse-text-muted, #b6adc4);
  --jh-border: var(--lumiverse-border, rgba(255,255,255,.12));
  --jh-fill: var(--lumiverse-fill-subtle, rgba(255,255,255,.04));
  position: absolute; inset: 0; z-index: 30; overflow-y: auto; overflow-x: hidden;
  /* A flat, fully opaque layer: nothing under us (Lumiverse's home, wallpapers) shows through. */
  background: var(--jh-bg, var(--jh-solid, #1d1d22)); color: var(--jh-text);
  -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
  font-size: calc(15px * var(--lumiverse-font-scale, 1));
}
.jh-root *, .jh-modal *, .jh-sheet-wrap * { box-sizing: border-box; }
/* Lumiverse's own landing page stays mounted under us: hide it so nothing ghosts through. */
.jh-host > :not(.jh-root) { visibility: hidden !important; }
.jh-root [hidden], .jh-modal [hidden], .jh-sheet-wrap [hidden] { display: none !important; }
.jh-wrap { max-width: 1180px; margin: 0 auto; padding: 0 14px 90px; }
.jh-top {
  position: sticky; top: 0; z-index: 6; display: flex; align-items: center; gap: 10px;
  padding: 12px calc(14px + var(--jh-safe-r, 0px)) 12px calc(14px + var(--jh-safe-l, 0px)); margin: 0 -14px 6px;
  background: color-mix(in srgb, var(--jh-bg, var(--jh-solid, #1d1d22)) 93%, #000);
  border-bottom: 1px solid var(--jh-border);
}
.jh-title { font-weight: 800; font-size: 1.15em; letter-spacing: .02em; flex: 1; min-width: 0; }
.jh-iconbtn {
  width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none;
  border: 1px solid var(--jh-border); background: var(--jh-fill);
  color: var(--jh-text); cursor: pointer; padding: 0;
}
.jh-iconbtn:hover { border-color: var(--jh-accent); }
.jh-iconbtn.accent { background: color-mix(in srgb, var(--jh-accent) 30%, transparent); border-color: color-mix(in srgb, var(--jh-accent) 70%, transparent); }

.jh-h { display: flex; align-items: baseline; gap: 10px; margin: 18px 2px 10px; }
.jh-h b { font-size: 1.25em; font-family: Georgia, 'Times New Roman', serif; }
.jh-h small { color: var(--jh-dim); font-size: .8em; text-transform: uppercase; letter-spacing: .14em; }
.jh-h .jh-h-act { margin-left: auto; }

/* Continue row */
.jh-row {
  display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory;
  margin: 0 -14px; padding: 2px 14px 12px; scrollbar-width: thin;
}
.jh-cont {
  flex: 0 0 min(86vw, 420px); scroll-snap-align: start; display: grid;
  grid-template-columns: 112px 1fr; gap: 12px; padding: 10px; border-radius: 16px; cursor: pointer;
  border: 2px solid color-mix(in srgb, var(--jh-accent) 70%, transparent);
  background: linear-gradient(120deg, color-mix(in srgb, var(--jh-accent) 30%, #120c1c), #150f22 70%);
  position: relative; text-align: left; color: inherit; font: inherit; outline-offset: 2px;
}
.jh-cont:hover { border-color: var(--jh-accent); }
.jh-cont img, .jh-cont .jh-noimg { width: 112px; height: 150px; object-fit: cover; border-radius: 11px; background: #0d0915; }
.jh-cont-info { display: flex; flex-direction: column; min-width: 0; gap: 6px; padding: 2px 0; }
.jh-cont-name {
  align-self: flex-start; max-width: 100%; font-size: 1.1em; font-weight: 700; letter-spacing: .02em;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-radius: 6px;
  text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--jh-accent) 55%, transparent);
  text-underline-offset: 4px; text-decoration-thickness: 2px;
}
.jh-cont-name[data-char]:hover { color: color-mix(in srgb, var(--jh-accent) 35%, #ffd6f5); }
.jh-cont-name:not([data-char]) { text-decoration: none; }
.jh-cont-chat { color: var(--jh-dim); font-size: .85em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-cont-meta { display: flex; align-items: center; gap: 6px; color: var(--jh-dim); font-size: .85em; }
.jh-cont-btn {
  margin-top: auto; align-self: flex-end; padding: 9px 18px; border-radius: 12px; font-weight: 700;
  background: color-mix(in srgb, var(--jh-accent) 55%, #2a1748); color: #fff; letter-spacing: .03em;
}
.jh-empty { color: var(--jh-dim); padding: 18px 4px; }

/* Segmented */
.jh-seg {
  display: inline-flex; gap: 4px; padding: 5px; border-radius: 18px;
  border: 1px solid var(--jh-border); background: var(--jh-fill);
  max-width: 100%; overflow-x: auto; scrollbar-width: none;
}
.jh-seg::-webkit-scrollbar { display: none; }
.jh-seg button {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap;
  padding: 9px 15px; border-radius: 14px; border: 1px solid transparent; background: none;
  color: var(--jh-dim); font: inherit; font-weight: 600; cursor: pointer;
}
.jh-seg button.on {
  color: #fff; background: color-mix(in srgb, var(--jh-accent) 55%, transparent);
  border-color: color-mix(in srgb, var(--jh-accent) 80%, white 10%);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--jh-accent) 35%, transparent);
}
.jh-countl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.jh-reshuffle { padding: 8px 14px; border-radius: 20px; font: inherit; font-weight: 600; cursor: pointer; color: var(--jh-text); border: 1px solid color-mix(in srgb, var(--jh-accent) 70%, transparent); background: color-mix(in srgb, var(--jh-accent) 22%, transparent); }
.jh-reshuffle:hover { background: color-mix(in srgb, var(--jh-accent) 34%, transparent); }
.jh-reshuffle.spin { animation: jh-shuffle .45s ease; }
@keyframes jh-shuffle { 0% { transform: rotate(0) scale(1); } 40% { transform: rotate(-8deg) scale(.94); } 100% { transform: rotate(0) scale(1); } }
.jh-seg.full { display: flex; width: 100%; }
.jh-seg.full button { flex: 1; padding-left: 8px; padding-right: 8px; }

/* My Bots bar: label + installed-bot search */
.jh-mybar { display: flex; align-items: center; gap: 10px; margin: 22px 0 12px; }
.jh-mybar-label {
  display: inline-flex; align-items: center; gap: 8px; flex: none; padding: 12px 16px; border-radius: 16px; font-weight: 700;
  color: #fff; background: color-mix(in srgb, var(--jh-accent) 55%, transparent);
  border: 1px solid color-mix(in srgb, var(--jh-accent) 80%, white 10%);
}
.jh-mybar .jh-search { flex: 1; min-width: 0; }

.jh-controls { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }
.jh-search {
  display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 48px; border-radius: 24px; cursor: text;
  border: 1px solid var(--jh-border); background: var(--jh-fill); color: var(--jh-dim);
}
.jh-search:focus-within { border-color: var(--jh-accent); }
.jh-search input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--jh-text); font: inherit; font-size: 1.02em; }
.jh-search input::-webkit-search-cancel-button { display: none; }
.jh-search button { background: none; border: 0; color: var(--jh-dim); font: inherit; cursor: pointer; padding: 6px; }
.jh-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

/* Tag cloud (My Bots) */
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
}
.jh-tags.open .jh-tag-toggle svg { transform: rotate(180deg); }

/* Count + pager */
.jh-countbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin: 12px 0 8px; }
.jh-count { padding: 8px 14px; border-radius: 20px; border: 1px solid var(--jh-border); background: var(--jh-fill); font-variant-numeric: tabular-nums; }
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
.jh-cardwrap { position: relative; display: flex; min-width: 0; }
.jh-cardwrap > .jh-card { flex: 1; }
.jh-cardwrap .jh-card-title { padding-right: 44px; }
.jh-heart {
  position: absolute; top: 3px; right: 4px; width: 36px; height: 36px; display: grid; place-items: center;
  padding: 0; border: 0; border-radius: 50%; background: transparent; cursor: pointer; transition: transform .12s;
  color: color-mix(in srgb, var(--jh-accent) 35%, #ffd6f5); -webkit-tap-highlight-color: transparent;
}
.jh-cardwrap:hover .jh-heart { transform: translateY(-2px); }
.jh-heart svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linejoin: round; filter: drop-shadow(0 1px 2px rgba(0,0,0,.45)); }
.jh-heart:hover svg { transform: scale(1.1); }
.jh-heart.on { color: #ff5c8a; }
.jh-heart.on svg { fill: currentColor; }
.jh-heart.pop svg { animation: jh-pop .32s ease; }
.jh-heart:focus-visible { outline: 2px solid var(--jh-accent); outline-offset: -2px; }
@keyframes jh-pop { 45% { transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) { .jh-heart.pop svg { animation: none; } }
.jh-card-title {
  padding: 11px 12px 9px; font-weight: 600; font-size: 1.02em; letter-spacing: .04em;
  color: color-mix(in srgb, var(--jh-accent) 35%, #ffd6f5);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.jh-card-img { position: relative; margin: 0 2px; aspect-ratio: 1 / 1; background: #0d0915; border-radius: 12px; overflow: hidden; }
.jh-card-img img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
.jh-noimg { display: grid; place-items: center; width: 100%; height: 100%; font-size: 2.2em; font-weight: 800; color: color-mix(in srgb, var(--jh-accent) 60%, white); background: radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--jh-accent) 40%, transparent), #120b1c); }
.jh-badge {
  position: absolute; right: -2px; bottom: 10px; display: flex; gap: 10px; align-items: center;
  padding: 5px 10px; border-radius: 9px 0 0 9px; font-size: .82em; font-weight: 600; color: #fff;
  background: color-mix(in srgb, var(--jh-accent) 85%, #4a1d8a); box-shadow: 0 2px 8px rgba(0,0,0,.35);
}
.jh-badge span { display: inline-flex; align-items: center; gap: 4px; }
.jh-tl { position: absolute; left: 6px; top: 8px; right: 70px; display: flex; align-items: center; gap: 5px; min-width: 0; }
.jh-srcb {
  flex: none; padding: 3px 8px; border-radius: 8px; font-size: .74em; font-weight: 700; color: #fff;
  background: rgba(12,9,20,.78); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); white-space: nowrap;
}
.jh-marks.in { position: static; }
.jh-marks { position: absolute; left: 8px; top: 8px; font-size: 1.05em; filter: drop-shadow(0 1px 2px rgba(0,0,0,.6)); display: flex; gap: 4px; }
.jh-card-body { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px 12px; flex: 1; }
.jh-creator { color: color-mix(in srgb, var(--jh-accent) 45%, #d9c8ff); font-weight: 600; font-size: .9em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-desc { color: var(--jh-dim); font-size: .88em; line-height: 1.38; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; font-style: italic; }
.jh-ctags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: auto; }
.jh-ctags span { padding: 3px 8px; border-radius: 8px; font-size: .75em; border: 1px solid color-mix(in srgb, var(--jh-gold) 35%, transparent); color: var(--jh-gold); white-space: nowrap; }
.jh-skel { border-radius: 16px; height: 330px; background: linear-gradient(90deg, rgba(255,255,255,.04), rgba(255,255,255,.09), rgba(255,255,255,.04)); background-size: 200% 100%; animation: jh-sh 1.2s infinite linear; }
@keyframes jh-sh { to { background-position: -200% 0; } }
.jh-status { color: var(--jh-dim); padding: 14px 2px; }
.jh-status.err { color: var(--lumiverse-danger, #ff8d8d); }

/* Finish-score pill */
.jh-score {
  position: absolute; top: 8px; right: 8px; z-index: 1; display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 20px; background: rgba(12,9,20,.74); color: #fff; font-weight: 700; font-size: .8em;
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); font-variant-numeric: tabular-nums;
}
.jh-score i { width: 8px; height: 8px; border-radius: 50%; background: #5b9dff; }
.jh-score.low i { background: #ff6b7d; }
.jh-score.top i { background: var(--jh-gold, #e7b94e); box-shadow: 0 0 6px var(--jh-gold, #e7b94e); }

/* Discover page */
.jh-dhead { display: flex; flex-direction: column; gap: 10px; margin: 8px 0 12px; }
.jh-dhead .jh-seg.full { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
.jh-dhead .jh-seg.full button { min-width: 0; padding-left: 6px; padding-right: 6px; }
.jh-dhead .jh-seg.src button { padding-top: 8px; padding-bottom: 8px; gap: 6px; }
.jh-srcl { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* Phones: four sources across, icon over the name, lined up with the four tabs below. */
@media (max-width: 560px) {
  .jh-dhead .jh-seg.src button { flex-direction: column; gap: 3px; padding: 7px 3px; font-size: .8em; line-height: 1.15; }
  .jh-dhead .jh-seg.src .jh-srci { font-size: 1.5em; line-height: 1; }
}
.jh-list-status { padding: 16px 2px; color: var(--jh-dim); text-align: center; }
.jh-list-status.err { color: var(--lumiverse-danger, #ff8d8d); }
.jh-list-status .jh-btn { margin-top: 10px; }
.jh-sentinel { height: 1px; }
.jh-browsebar { display: flex; gap: 8px; align-items: center; margin-bottom: 16px; }
.jh-browsebar .jh-search { flex: 1; min-width: 0; }
.jh-filterbtn {
  display: inline-flex; align-items: center; gap: 7px; height: 48px; padding: 0 16px; border-radius: 16px; flex: none;
  border: 1px solid var(--jh-border); background: var(--jh-fill); color: var(--jh-text); font: inherit; font-weight: 600; cursor: pointer;
}
.jh-filterbtn b { min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px; display: inline-grid; place-items: center; font-size: .8em; background: var(--jh-accent); color: #fff; }
.jh-filterbtn b:empty { display: none; }
.jh-achips { display: flex; flex-wrap: wrap; gap: 6px; margin: -4px 0 16px; }
/* Tag suggestions under the Browse search, Janitor-style */
.jh-suggest { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: -6px -14px 14px; padding: 0 14px 2px; }
.jh-suggest::-webkit-scrollbar { display: none; }
.jh-suggest:empty { display: none; }
.jh-suggest > small { flex: none; align-self: center; color: var(--jh-dim); font-size: .8em; margin-right: 2px; }
.jh-sug {
  flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 7px 12px; border-radius: 12px; font: inherit; font-size: .88em; cursor: pointer; white-space: nowrap;
  border: 1px dashed color-mix(in srgb, var(--jh-gold) 60%, transparent); background: color-mix(in srgb, var(--jh-gold) 8%, transparent); color: var(--jh-gold);
}
.jh-sug small { opacity: .65; color: var(--jh-dim); }
.jh-achips:empty { display: none; }
.jh-achip {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px 6px 12px; border-radius: 12px; font: inherit; font-size: .88em; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--jh-accent) 60%, transparent); background: color-mix(in srgb, var(--jh-accent) 16%, transparent); color: var(--jh-text);
}
.jh-achip.exc { border-color: rgba(255,122,122,.6); background: rgba(255,90,90,.1); }
.jh-achip span { opacity: .7; font-size: 1.1em; line-height: 1; }
/* Browse: Reset in the search box, the tag row, the count and the sort dropdown */
.jh-search .jh-reset { flex: none; padding: 6px 2px 6px 6px; color: color-mix(in srgb, var(--jh-accent) 60%, #fff); font-weight: 700; }
.jh-btags { margin: 0 0 14px; max-height: 36px; row-gap: 10px; }
.jh-btags.open { max-height: none; }
.jh-btags .jh-tag { padding: 0 12px; height: 34px; font-size: .92em; }
.jh-btags .jh-tag-toggle { height: 34px; }
:root .jh-btags .jh-tag.inc { color: #2a1c00; background: linear-gradient(180deg, #f6d27a, #e0a93a); border-color: #f6d27a; box-shadow: 0 0 10px rgba(231,185,78,.45); }
:root .jh-btags .jh-tag.hash.inc { color: #111; background: var(--tc, var(--jh-accent)); border-color: var(--tc, var(--jh-accent)); box-shadow: 0 0 10px color-mix(in srgb, var(--tc, var(--jh-accent)) 50%, transparent); }
:root .jh-btags .jh-tag.exc { color: #ff9a9a; border-color: rgba(255,110,110,.7); background: rgba(255,80,80,.12); text-decoration: line-through; text-decoration-thickness: 1.5px; }
.jh-tsep { flex: none; align-self: center; width: 1px; height: 24px; margin: 0 2px; background: var(--jh-border); }
.jh-bbar { margin: 0 0 12px; }
.jh-bbar .jh-count:not([hidden]) { display: inline-block; }
.jh-sortsel { position: relative; display: inline-flex; align-items: center; margin-left: auto; }
.jh-sortsel select {
  appearance: none; -webkit-appearance: none; height: 40px; padding: 0 38px 0 14px; border-radius: 12px; cursor: pointer;
  border: 1px solid var(--jh-border); background: var(--jh-fill); color: var(--jh-text); font: inherit; font-weight: 600;
}
.jh-sortsel select:focus-visible { outline: 2px solid var(--jh-accent); outline-offset: 1px; }
.jh-sortsel svg { position: absolute; right: 10px; width: 18px; height: 18px; pointer-events: none; color: var(--jh-dim); }
.jh-sortsel option { background: #1c1924; color: #eee; }

/* Rail: bots you may enjoy */
.jh-rail-head { display: flex; align-items: center; gap: 10px; margin: 10px 2px 6px; }
.jh-rail-head b { font-size: 1.15em; font-family: Georgia, 'Times New Roman', serif; display: inline-flex; align-items: center; gap: 7px; }
.jh-rail-head b svg { color: var(--jh-gold); }
.jh-rail-head button { margin-left: auto; }
.jh-tuned { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 2px 10px; color: var(--jh-dim); font-size: .85em; }
.jh-tuned span { padding: 3px 9px; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--jh-gold) 40%, transparent); color: var(--jh-gold); }
.jh-tuned.chats { margin-top: -4px; }
.jh-tuned.chats i { font-style: normal; line-height: 1.45; }
.jh-tuned.chats b { color: var(--jh-text); font-weight: 600; }
.jh-tuned button { background: none; border: 0; color: var(--jh-dim); text-decoration: underline; font: inherit; cursor: pointer; padding: 3px; }
.jh-rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x proximity; margin: 0 -14px; padding: 2px 14px 14px; scrollbar-width: thin; }
.jh-rcard {
  flex: 0 0 min(42vw, 176px); scroll-snap-align: start; display: flex; flex-direction: column; gap: 6px; padding: 0;
  background: none; border: 0; color: inherit; font: inherit; text-align: left; cursor: pointer;
}
.jh-rcard-img {
  position: relative; aspect-ratio: 3 / 4; border-radius: 16px; overflow: hidden; background: #0d0915;
  border: 2px solid color-mix(in srgb, var(--jh-accent) 60%, transparent);
}
.jh-rcard:hover .jh-rcard-img { border-color: var(--jh-accent); }
.jh-rcard-img img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
.jh-rcard-cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 30px 10px 9px; background: linear-gradient(transparent, rgba(8,5,14,.92)); }
.jh-rcard-cap b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: .95em; line-height: 1.25; }
.jh-rcard-cap span { display: block; margin-top: 2px; color: rgba(255,255,255,.7); font-size: .8em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-rcard-why { font-size: .78em; color: var(--jh-gold); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 4px; }
.jh-rail .jh-skel { flex: 0 0 min(42vw, 176px); height: auto; aspect-ratio: 3 / 4; }
.jh-hint {
  display: flex; gap: 12px; align-items: center; padding: 14px; margin: 6px 0 14px; border-radius: 16px;
  border: 1px dashed color-mix(in srgb, var(--jh-accent) 55%, transparent); color: var(--jh-dim); background: var(--jh-fill);
}
.jh-hint b { color: var(--jh-text); }
.jh-divider { height: 1px; background: var(--jh-border); margin: 6px 0 16px; }

/* Datacat setup */
.jh-setup { padding: 16px; margin: 4px 0 16px; border-radius: 18px; border: 1px solid color-mix(in srgb, var(--jh-gold) 50%, transparent); background: color-mix(in srgb, var(--jh-gold) 7%, transparent); line-height: 1.5; }
.jh-setup h3 { margin: 0 0 6px; font-size: 1.1em; }
.jh-setup p { margin: 6px 0; color: var(--jh-dim); }
.jh-setup ol { margin: 8px 0; padding-left: 22px; }
.jh-setup a { color: var(--jh-gold); }
.jh-setup code { padding: 1px 6px; border-radius: 6px; background: rgba(0,0,0,.3); font-size: .9em; }
.jh-setup .jh-line { margin-top: 10px; }
.jh-setup input { flex: 1; min-width: 180px; height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--jh-border); background: var(--jh-fill); color: var(--jh-text); font: inherit; }
.jh-setup .err { color: var(--lumiverse-danger, #ff8d8d); font-size: .9em; }
.jh-setup.inline { text-align: left; margin: 8px 0; }
.jh-savedsrc { margin: -2px 0 12px; }

/* Hunt */
.jh-huntbar { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; color: var(--jh-dim); font-size: .9em; }
.jh-huntbar span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jh-huntbar .jh-filterbtn { height: 40px; }
.jh-hunt { display: flex; flex-direction: column; align-items: center; gap: 14px; }
.jh-hstage { position: relative; width: 100%; max-width: 520px; height: clamp(340px, calc(var(--jh-h, 100vh) - 372px), 660px); }
.jh-hcard {
  position: absolute; inset: 0; display: flex; flex-direction: column; border-radius: 22px; overflow: hidden;
  background: #160f22; border: 2px solid color-mix(in srgb, var(--jh-accent) 55%, transparent);
  box-shadow: 0 12px 32px rgba(0,0,0,.4); touch-action: pan-y; user-select: none; -webkit-user-select: none;
  transition: transform .26s ease, opacity .26s ease; will-change: transform;
}
.jh-hcard.next { transform: scale(.95) translateY(12px); opacity: .55; pointer-events: none; }
.jh-hcard.dragging { transition: none; cursor: grabbing; }
.jh-hcard-img { position: relative; flex: 0 0 58%; background: #0d0915; overflow: hidden; }
.jh-hcard-img img, .jh-hcard-img .jh-noimg { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; pointer-events: none; -webkit-user-drag: none; }
.jh-hcard-img::after { content: ''; position: absolute; inset: 45% 0 0; background: linear-gradient(transparent, rgba(10,6,18,.95)); pointer-events: none; }
.jh-hcard-title { position: absolute; left: 18px; right: 18px; bottom: 12px; z-index: 1; }
.jh-hcard-title b { display: block; font-size: 1.45em; line-height: 1.15; text-shadow: 0 2px 8px rgba(0,0,0,.6); }
.jh-hcard-title span { display: block; margin-top: 3px; color: rgba(255,255,255,.75); }
.jh-hcard-score { position: absolute; top: 14px; right: 14px; z-index: 2; }
.jh-hcard-score .jh-score { position: static; font-size: .95em; padding: 6px 12px; }
.jh-hcard-about { flex: 1; overflow-y: auto; padding: 12px 18px 16px; overscroll-behavior: contain; }
.jh-hcard-about h5 { margin: 10px 0 6px; font-size: .95em; }
.jh-hcard-about p { margin: 0; color: var(--jh-dim); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.jh-hcard-why { display: inline-flex; align-items: center; gap: 5px; color: var(--jh-gold); font-size: .85em; margin-bottom: 6px; }
.jh-stamp {
  position: absolute; top: 26px; z-index: 3; padding: 6px 14px; border: 3px solid; border-radius: 10px;
  font-weight: 900; letter-spacing: .12em; font-size: 1.35em; opacity: 0; pointer-events: none; background: rgba(0,0,0,.25);
}
.jh-stamp.like { left: 18px; color: #6fdc8c; transform: rotate(-12deg); }
.jh-stamp.nope { right: 18px; color: #ff7a7a; transform: rotate(12deg); }
.jh-hactions { display: flex; gap: 16px; align-items: center; justify-content: center; }
.jh-hbtn {
  width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; padding: 0;
  border: 1px solid var(--jh-border); background: color-mix(in srgb, var(--lumiverse-bg, #26262c) 70%, black 10%); color: var(--jh-text);
  box-shadow: 0 6px 16px rgba(0,0,0,.3); transition: transform .1s;
}
.jh-hbtn:active { transform: scale(.92); }
.jh-hbtn.sm { width: 48px; height: 48px; }
.jh-hbtn.skip { color: #ff7a7a; }
.jh-hbtn.like { color: #6fdc8c; }
.jh-hbtn:disabled { opacity: .35; cursor: default; }
.jh-hcount { color: var(--jh-dim); font-size: .9em; font-variant-numeric: tabular-nums; }

/* Buttons + detail modal */
.jh-modal { color: var(--lumiverse-text, #f2eefa); }
.jh-d-hero { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 16px; }
@media (max-width: 620px) { .jh-d-hero { grid-template-columns: 1fr; } .jh-d-img { aspect-ratio: auto; height: min(46vh, 440px); } }
.jh-d-imgwrap { position: relative; }
.jh-d-img { width: 100%; border-radius: 14px; aspect-ratio: 3 / 4; object-fit: cover; object-position: top; background: #0d0915; border: 2px solid color-mix(in srgb, var(--lumiverse-primary, #a066d3) 70%, transparent); }
.jh-d-info { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.jh-d-name { font-size: 1.5em; font-weight: 800; color: color-mix(in srgb, var(--lumiverse-primary, #a066d3) 35%, #ffd6f5); letter-spacing: .02em; }
.jh-d-by { display: inline-flex; align-self: flex-start; padding: 6px 14px; border-radius: 12px; border: 2px solid #c9a23c; color: var(--lumiverse-text-muted, #ccc); background: rgba(0,0,0,.3); }
.jh-d-by b, .jh-d-by a { color: #7fb4ff; margin-left: 4px; }
.jh-d-by a { text-decoration: none; } .jh-d-by a:not(.jh-d-byname) { font-size: .92em; }
.jh-d-by a.jh-d-byname { font-weight: 700; }
.jh-d-byrow { display: flex; align-items: center; gap: 10px; min-width: 0; }
.jh-d-heart, .jh-d-facts, .jh-d-pill { display: none; }
.jh-d-by small { margin-left: 6px; align-self: center; font-size: .82em; opacity: .85; }
.jh-d-stats { display: flex; flex-wrap: wrap; gap: 8px; color: var(--lumiverse-text-muted, #bbb); font-size: .9em; }
.jh-d-stats span { padding: 4px 10px; border-radius: 10px; background: var(--lumiverse-fill-subtle, rgba(255,255,255,.05)); }
.jh-d-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.jh-d-tags span { padding: 5px 11px; border-radius: 10px; border: 1px solid rgba(231,185,78,.45); color: #e7b94e; font-weight: 600; font-size: .9em; }
.jh-d-actions { display: flex; flex-direction: column; gap: 9px; margin-top: 6px; }
.jh-d-row { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.jh-btn {
  display: inline-flex; justify-content: center; align-items: center; gap: 8px; padding: 13px 16px; border-radius: 14px;
  border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.06));
  color: var(--lumiverse-text, #fff); font: inherit; font-weight: 700; font-size: 1.02em; cursor: pointer; text-decoration: none; text-align: center;
}
.jh-btn.primary { background: color-mix(in srgb, var(--lumiverse-primary, #a066d3) 60%, #2b1550); border-color: var(--lumiverse-primary, #a066d3); color: #fff; }
.jh-btn.gold { background: rgba(231,185,78,.16); border-color: rgba(231,185,78,.6); color: #f3d58c; }
.jh-btn.small { padding: 9px 14px; font-size: .92em; }
.jh-btn:disabled { opacity: .55; cursor: default; }
.jh-d-hint { margin: 2px 0 0; color: var(--lumiverse-text-muted, #bbb); font-size: .86em; line-height: 1.45; }
.jh-d-hint a, .jh-d-hint .jh-linkbtn { color: var(--lumiverse-primary, #8ab4ff); text-decoration: underline; }
.jh-d-hint .jh-linkbtn { background: none; border: 0; padding: 0; margin: 0; font: inherit; cursor: pointer; }
.jh-d-section { margin-top: 16px; padding: 14px; border-radius: 14px; background: rgba(0,0,0,.22); border: 1px solid var(--lumiverse-border, rgba(255,255,255,.1)); }
.jh-d-section h4 { margin: 0 0 8px; font-size: .78em; letter-spacing: .14em; text-transform: uppercase; color: var(--lumiverse-text-muted, #aaa); }
.jh-d-notes { line-height: 1.5; overflow-wrap: anywhere; white-space: normal; }
.jh-d-notes img { max-width: 100%; height: auto; border-radius: 8px; }
.jh-d-notes .jh-mdh { display: block; font-size: 1.08em; margin: 6px 0 2px; }
.jh-d-notes hr { border: 0; border-top: 1px solid var(--lumiverse-border, rgba(255,255,255,.14)); margin: 12px 0; }
.jh-d-notes table { border-collapse: collapse; max-width: 100%; display: block; overflow-x: auto; }
.jh-d-notes td, .jh-d-notes th { border: 1px solid var(--lumiverse-border, rgba(255,255,255,.14)); padding: 4px 8px; }
.jh-d-notes a { color: #7fb4ff; }
.jh-d-notes details { margin: 8px 0; } .jh-d-notes summary { cursor: pointer; font-weight: 600; }
.jh-d-notes.pre { white-space: pre-wrap; }
.jh-d-notes p { margin: 0 0 .7em; } .jh-d-notes p:last-child { margin-bottom: 0; }
.jh-d-notes h1, .jh-d-notes h2, .jh-d-notes h3, .jh-d-notes h4, .jh-d-notes h5, .jh-d-notes h6 { font-size: 1.08em; margin: .7em 0 .3em; letter-spacing: 0; text-transform: none; color: inherit; }
.jh-d-notes ul, .jh-d-notes ol { margin: .3em 0 .7em; padding-left: 1.4em; }
.jh-d-notes blockquote { margin: 8px 0; padding: 2px 12px; border-left: 3px solid var(--lumiverse-border, rgba(255,255,255,.2)); }
.jh-d-notes pre { white-space: pre-wrap; } .jh-d-notes code { font-size: .92em; }
.jh-d-notes.framed { margin: 0 -4px; }
/* On a phone, styled notes get the sheet's full width, as they'd get most of the screen on JanitorAI. */
.jh-modal { container: jh-modal / inline-size; }
@container jh-modal (max-width: 560px) {
  .jh-d-section.notes-framed { margin-left: calc(-1 * var(--jh-mpad-l, 0px)); margin-right: calc(-1 * var(--jh-mpad-r, 0px)); padding-left: 0; padding-right: 0; border-left: 0; border-right: 0; border-radius: 0; }
  .jh-d-section.notes-framed h4 { padding: 0 max(14px, var(--jh-mpad-l, 0px)); }
  .jh-d-section.notes-framed .jh-d-notes.framed { margin: 0; }
}
.jh-notes-frame { display: block; width: 100%; height: 60px; border: 0; background: transparent; }
.jh-d-section h4 { display: flex; align-items: center; gap: 8px; min-height: 24px; }
.jh-notemode { margin-left: auto; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--lumiverse-border, rgba(255,255,255,.16)); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.06)); color: var(--lumiverse-text, #eee); font: inherit; font-size: 1em; letter-spacing: .04em; text-transform: none; cursor: pointer; }
.jh-notemode:hover { background: var(--lumiverse-fill, rgba(255,255,255,.12)); }
.jh-d-last { display: flex; flex-direction: column; gap: 4px; }
.jh-d-last em { color: var(--lumiverse-text-muted, #bbb); font-size: .92em; }

/* Filters sheet */
.jh-sheet-wrap { position: fixed; inset: 0; z-index: 99990; display: flex; align-items: flex-end; justify-content: center; font-size: calc(15px * var(--lumiverse-font-scale, 1)); }
.jh-sheet-back { position: absolute; inset: 0; background: rgba(0,0,0,.55); animation: jh-fade .2s ease; }
.jh-sheet {
  position: relative; width: min(100%, 640px); max-height: 88vh; display: flex; flex-direction: column;
  background: var(--lumiverse-bg, #1d1b24); color: var(--lumiverse-text, #f2eefa);
  border: 1px solid var(--lumiverse-border, rgba(255,255,255,.12)); border-bottom: 0; border-radius: 22px 22px 0 0;
  animation: jh-up .24s ease; box-shadow: 0 -10px 40px rgba(0,0,0,.4);
}
@media (min-width: 700px) { .jh-sheet-wrap { align-items: center; } .jh-sheet { border-radius: 22px; border-bottom: 1px solid var(--lumiverse-border, rgba(255,255,255,.12)); } }
@keyframes jh-up { from { transform: translateY(40px); opacity: 0; } }
@keyframes jh-fade { from { opacity: 0; } }
.jh-sheet-head { display: flex; align-items: center; gap: 10px; padding: 16px 18px; border-bottom: 1px solid var(--lumiverse-border, rgba(255,255,255,.12)); }
.jh-sheet-head b { font-size: 1.2em; }
.jh-sheet-head small { color: var(--lumiverse-text-muted, #aaa); flex: 1; }
.jh-sheet-body { overflow-y: auto; padding: 4px 18px 18px; flex: 1; overscroll-behavior: contain; }
.jh-sheet-foot { display: grid; grid-template-columns: 1fr 1.7fr; gap: 10px; padding: 12px 18px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--lumiverse-border, rgba(255,255,255,.12)); }
.jh-fsec { margin-top: 18px; }
.jh-fsec h5 { display: flex; justify-content: space-between; margin: 0 0 10px; font-size: .78em; letter-spacing: .14em; text-transform: uppercase; color: var(--lumiverse-text-muted, #aaa); }
.jh-fsec h5 em { font-style: normal; color: #e7b94e; letter-spacing: .06em; }
.jh-fsec p { margin: -4px 0 10px; color: var(--lumiverse-text-muted, #aaa); font-size: .86em; }
.jh-range { width: 100%; accent-color: var(--lumiverse-primary, #a066d3); height: 28px; }
.jh-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.jh-fsub { flex-basis: 100%; margin: 10px 0 0; font-size: .76em; letter-spacing: .1em; text-transform: uppercase; color: var(--lumiverse-text-muted, #aaa); }
.jh-chip {
  padding: 8px 14px; border-radius: 12px; border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); background: none;
  color: inherit; font: inherit; cursor: pointer; white-space: nowrap;
}
.jh-chip small { opacity: .6; margin-left: 4px; }
.jh-chip.on { background: color-mix(in srgb, var(--lumiverse-primary, #a066d3) 35%, transparent); border-color: var(--lumiverse-primary, #a066d3); }
.jh-chip.inc { border-color: rgba(231,185,78,.7); color: #f3d58c; background: rgba(231,185,78,.14); }
.jh-chip.inc::before { content: '+ '; }
.jh-chip.exc { border-color: rgba(255,122,122,.7); color: #ff9a9a; background: rgba(255,90,90,.12); text-decoration: line-through; }
.jh-chip.exc::before { content: '− '; }
.jh-sheet input[type=search], .jh-sheet input[type=text] {
  width: 100%; height: 44px; padding: 0 14px; margin-bottom: 10px; border-radius: 12px;
  border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); background: var(--lumiverse-fill-subtle, rgba(255,255,255,.05)); color: inherit; font: inherit;
}
.jh-toggle { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); cursor: pointer; }
.jh-toggle input { width: 20px; height: 20px; accent-color: var(--lumiverse-primary, #a066d3); }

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
.jh-settings input[type=text], .jh-settings input[type=password], .jh-settings input[type=email] { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--lumiverse-border); background: var(--lumiverse-fill); color: var(--lumiverse-text); font: inherit; font-size: .85em; }
.jh-settings p { margin: 0; color: var(--lumiverse-text-muted); font-size: .85em; line-height: 1.45; }
.jh-settings a { color: var(--lumiverse-primary, #a066d3); }
.jh-settings h4 { margin: 6px 0 -4px; font-size: .78em; letter-spacing: .14em; text-transform: uppercase; color: var(--lumiverse-text-muted); }
.jh-settings .jh-sline { display: flex; gap: 8px; align-items: center; margin: 6px 0; }
.jh-settings .jh-sline input { flex: 1; min-width: 0; }
.jh-settings [hidden] { display: none !important; }
.jh-settings .jh-jabtns { flex-wrap: wrap; }
.jh-settings .jh-jahelp { margin: 2px 0 6px; color: var(--lumiverse-text); }
.jh-settings .jh-jasub { color: var(--lumiverse-text); margin-top: 4px; }
.jh-settings .jh-janote { margin: 2px 0 6px; padding: 8px 10px; border-radius: 10px; background: rgba(160,102,211,.14); color: var(--lumiverse-text); }
.jh-settings .jh-bmbox { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 8px; }
.jh-settings .jh-bmbox textarea { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--lumiverse-border); background: var(--lumiverse-fill); color: var(--lumiverse-text); font: .75em/1.35 ui-monospace, SFMono-Regular, Menlo, monospace; resize: vertical; word-break: break-all; }
.jh-settings .jh-bmlink { display: inline-block; padding: 2px 10px; border-radius: 999px; border: 1px dashed currentColor; text-decoration: none; font-weight: 600; }
.jh-settings details { margin-top: 6px; color: var(--lumiverse-text-muted); font-size: .85em; line-height: 1.45; }
.jh-settings summary { cursor: pointer; color: var(--lumiverse-text); }
.jh-settings ol { margin: 6px 0; padding-left: 20px; }
.jh-settings code { font-size: .92em; }
/* ───── Janitor look (the default; drawer tab → Look) ─────
   JanitorAI's shapes on your own theme colours: Jura display type, glowing card borders,
   art edge to edge, the stats ribbon folding round the card's edge, raised pill buttons. */
:root[data-jh-look="jai"] { --jh-display: 'Jura', 'Trebuchet MS', system-ui, sans-serif; }
:root[data-jh-look="jai"] .jh-root, :root[data-jh-look="jai"] .jh-modal, :root[data-jh-look="jai"] .jh-sheet-wrap {
  --jh-acc: var(--jh-accent, var(--lumiverse-primary, #a066d3));
  --jh-edge: color-mix(in srgb, var(--jh-acc) 85%, #ff5fd2);
  --jh-pink: color-mix(in srgb, var(--jh-acc) 32%, #ffc8f3);
  --jh-glow: color-mix(in srgb, var(--jh-acc) 42%, transparent);
  --jh-star: color-mix(in srgb, var(--jh-acc) 55%, #e6b3ff);
}
:root[data-jh-look="jai"] .jh-root { background-image: radial-gradient(120% 55% at 50% -12%, color-mix(in srgb, var(--jh-accent) 13%, transparent), transparent 65%); }
:root[data-jh-look="jai"] .jh-title, :root[data-jh-look="jai"] .jh-h b, :root[data-jh-look="jai"] .jh-rail-head b,
:root[data-jh-look="jai"] .jh-card-title, :root[data-jh-look="jai"] .jh-count, :root[data-jh-look="jai"] .jh-pager button,
:root[data-jh-look="jai"] .jh-d-name, :root[data-jh-look="jai"] .jh-hcard-title b, :root[data-jh-look="jai"] .jh-cont-name,
:root[data-jh-look="jai"] .jh-badge, :root[data-jh-look="jai"] .jh-sheet-head b {
  font-family: var(--jh-display); font-weight: 700;
}
:root[data-jh-look="jai"] .jh-title { letter-spacing: .06em; }
:root[data-jh-look="jai"] .jh-h b, :root[data-jh-look="jai"] .jh-rail-head b { letter-spacing: .04em; color: var(--jh-pink); }

/* Bot cards */
:root[data-jh-look="jai"] .jh-card {
  position: relative; overflow: visible; border-radius: 12px; border: 2px solid transparent;
  box-shadow: 0 0 0 1px rgba(0,0,0,.35), 0 0 14px var(--jt-glow, var(--jh-glow));
  /* The border is a second background, so a theme can give it a gradient. */
  background: var(--jt-bg, linear-gradient(180deg, color-mix(in srgb, var(--jh-acc) 20%, #1b1030) 0%, color-mix(in srgb, var(--jh-acc) 24%, #1a0f30) 55%, #120a22 100%)) padding-box,
    var(--jt-edge, linear-gradient(var(--jh-edge), var(--jh-edge))) border-box;
}
:root[data-jh-look="jai"] .jh-card:hover { border-color: transparent; box-shadow: 0 0 0 1px rgba(0,0,0,.35), 0 0 24px var(--jt-glow, color-mix(in srgb, var(--jh-acc) 62%, transparent)); }
:root[data-jh-look="jai"] .jh-card-title {
  padding: 10px 12px 9px; border-radius: 10px 10px 0 0; font-weight: 600; letter-spacing: .07em; color: var(--jt-title, var(--jh-pink));
  background: var(--jt-titlebg, color-mix(in srgb, var(--jh-acc) 16%, #170d26));
}
:root[data-jh-look="jai"] .jh-card-img { margin: 0; border-radius: 0; overflow: visible; }
:root[data-jh-look="jai"] .jh-badge {
  top: 8%; bottom: auto; right: -9px; z-index: 2; gap: 10px; padding: 5px 11px 5px 10px; border-radius: 5px 2px 2px 5px;
  font-size: .86em; letter-spacing: .03em; color: var(--jt-ribbon-tx, #fff);
  background: var(--jt-ribbon, linear-gradient(180deg, color-mix(in srgb, var(--jh-acc) 72%, #9466ff), color-mix(in srgb, var(--jh-acc) 62%, #5a2bc4)));
  box-shadow: -2px 3px 8px rgba(0,0,0,.45);
}
:root[data-jh-look="jai"] .jh-badge::after { /* the ribbon's end, folded back behind the card */
  content: ''; position: absolute; right: 0; top: 100%;
  border-top: 7px solid var(--jt-fold, color-mix(in srgb, var(--jh-acc) 40%, #160833)); border-right: 9px solid transparent;
}
:root[data-jh-look="jai"] .jh-score { top: auto; bottom: 8px; right: auto; left: 8px; }
:root[data-jh-look="jai"] .jh-tl { right: 12px; }
:root[data-jh-look="jai"] .jh-card-body { align-items: center; text-align: center; border-radius: 0 0 10px 10px; }
:root[data-jh-look="jai"] .jh-creator { max-width: 100%; font-weight: 700; color: var(--jt-title, color-mix(in srgb, var(--jh-acc) 55%, #b9a2ff)); }
:root[data-jh-look="jai"] .jh-desc { font-style: normal; font-weight: 500; color: color-mix(in srgb, var(--jh-text) 86%, transparent); }
:root[data-jh-look="jai"] .jh-ctags { justify-content: center; }
:root[data-jh-look="jai"] .jh-ctags span { background: color-mix(in srgb, var(--jh-gold) 7%, transparent); }
:root[data-jh-look="jai"] .jh-heart { top: 2px; }
/* The line with a sparkle at its end above a card's tags */
.jh-cdiv { display: none; }
:root[data-jh-look="jai"] .jh-cdiv {
  display: block; position: relative; flex: none; align-self: stretch; height: 1px; margin: auto 14px 0 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--jt-star, var(--jh-star)) 65%, transparent) 30%);
}
:root[data-jh-look="jai"] .jh-cdiv::after {
  content: '✦'; position: absolute; right: -13px; top: 50%; transform: translateY(-52%); font-size: 14px; line-height: 1;
  color: var(--jt-star, var(--jh-star)); text-shadow: 0 0 6px var(--jt-star, var(--jh-star));
}
:root[data-jh-look="jai"] .jh-cdiv + .jh-ctags { margin-top: 0; }

/* Tag themes: colours from the list in the drawer tab (a stylesheet built from it sets the --jt-
   properties per theme); these are the parts that aren't colours. */
:root[data-jh-look="jai"] .jh-card[data-jt] .jh-card-title { font-family: var(--jt-font, var(--jh-display)); }
:root[data-jh-look="jai"] .jh-card[data-jt] .jh-creator { font-family: var(--jt-font); }
:root[data-jh-look="jai"] .jh-card[data-jt]::after {
  content: var(--jt-deco, none); position: absolute; right: -7px; bottom: -7px; z-index: 3; font-size: 22px; line-height: 1;
  pointer-events: none; filter: drop-shadow(0 1px 3px rgba(0,0,0,.6));
}
/* Christmas: a string of lights for the line */
:root[data-jh-look="jai"] .jh-card[data-jt="xmas"] .jh-cdiv {
  height: 12px; margin-right: 0;
  background: radial-gradient(circle at 6px 8px, #ff4040 0 3px, transparent 3.6px) 0 0 / 48px 12px repeat-x,
    radial-gradient(circle at 18px 8px, #3ddc5a 0 3px, transparent 3.6px) 0 0 / 48px 12px repeat-x,
    radial-gradient(circle at 30px 8px, #ffd23f 0 3px, transparent 3.6px) 0 0 / 48px 12px repeat-x,
    radial-gradient(circle at 42px 8px, #4aa8ff 0 3px, transparent 3.6px) 0 0 / 48px 12px repeat-x,
    linear-gradient(#2f5a32, #2f5a32) 0 4px / 100% 1px no-repeat;
  filter: drop-shadow(0 0 3px rgba(255,214,120,.6));
  animation: jh-twinkle 2.6s ease-in-out infinite;
}
:root[data-jh-look="jai"] .jh-card[data-jt="xmas"] .jh-cdiv::after { display: none; }
@keyframes jh-twinkle { 50% { filter: drop-shadow(0 0 1px rgba(255,214,120,.25)) brightness(.78); } }
/* 2025: a pixel box in the corner */
:root[data-jh-look="jai"] .jh-card[data-jt="y2025"]::after {
  content: '2025'; padding: 4px 5px 3px; font: 400 11px/1 'Silkscreen', ui-monospace, monospace; letter-spacing: .06em;
  color: var(--jt-title); background: #04170a; border: 2px solid var(--jt-star); border-radius: 0;
  box-shadow: 0 0 0 2px #04170a, 0 0 10px var(--jt-glow); filter: none;
}
/* Tropical: a palm and a shell, faint, on the beach */
:root[data-jh-look="jai"] .jh-card[data-jt="tropical"] .jh-card-body { position: relative; }
:root[data-jh-look="jai"] .jh-card[data-jt="tropical"] .jh-card-body::before,
:root[data-jh-look="jai"] .jh-card[data-jt="tropical"] .jh-card-body::after { position: absolute; line-height: 1; opacity: .2; pointer-events: none; }
:root[data-jh-look="jai"] .jh-card[data-jt="tropical"] .jh-card-body::before { content: '🌴'; left: 4px; bottom: 26px; font-size: 42px; }
:root[data-jh-look="jai"] .jh-card[data-jt="tropical"] .jh-card-body::after { content: '🐚'; right: 10px; bottom: 30px; font-size: 24px; transform: rotate(-14deg); }
/* The Hunt's big card and the bot sheet take the theme's border and title */
:root[data-jh-look="jai"] .jh-hcard[data-jt] { border-color: var(--jt-edge-c); box-shadow: 0 12px 32px rgba(0,0,0,.4), 0 0 18px var(--jt-glow); }
:root[data-jh-look="jai"] .jh-hcard[data-jt] .jh-hcard-title b { color: var(--jt-title); font-family: var(--jt-font, var(--jh-display)); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] { --jh-edge: var(--jt-edge-c); --jh-pink: var(--jt-title); --jh-glow: var(--jt-glow); --jh-star: var(--jt-star); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] .jh-d-name { font-family: var(--jt-font, var(--jh-display)); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] {
  padding: 16px 14px 14px; border-radius: 16px; border: 2px solid transparent;
  background: var(--jt-bg) padding-box, var(--jt-edge) border-box; box-shadow: 0 0 18px var(--jt-glow);
}
/* The notes keep their own darker panel, and on a phone reach the panel's edges rather than the screen's. */
:root[data-jh-look="jai"] .jh-dsheet[data-jt] > .jh-d-section { --jh-mpad-l: 14px; --jh-mpad-r: 14px; background: rgba(0,0,0,.34); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] .jh-d-facts > div { background: rgba(0,0,0,.3); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] .jh-d-pill { background: var(--jt-ribbon); color: var(--jt-ribbon-tx); }
:root[data-jh-look="jai"] .jh-dsheet[data-jt] .jh-d-pill::after { border-top-color: var(--jt-fold); }
/* Falling snow (or petals…) when a themed bot's sheet opens */
.jh-fx { position: fixed; inset: 0; z-index: 20; pointer-events: none; overflow: hidden; }
.jh-fx i { position: absolute; top: -40px; left: var(--x); font-style: normal; font-size: var(--s); line-height: 1; opacity: var(--o); animation: jh-fall var(--d) linear var(--w) infinite; will-change: transform; }
.jh-fx.snow i { width: var(--s); height: var(--s); border-radius: 50%; background: #fff; box-shadow: 0 0 6px rgba(255,255,255,.75); }
@keyframes jh-fall { to { transform: translate3d(var(--dx), calc(100vh + 80px), 0) rotate(var(--r)); } }
:root:not([data-jh-look="jai"]) .jh-fx { display: none; }
@media (prefers-reduced-motion: reduce) {
  .jh-fx { display: none; }
  :root[data-jh-look="jai"] .jh-card[data-jt="xmas"] .jh-cdiv { animation: none; }
}
/* Tag colours: custom # tags in JanitorAI's spread of colours, themed tags in their theme's */
:root[data-jh-look="jai"] .jh-ctags span.jh-tc, :root[data-jh-look="jai"] .jh-d-tags span.jh-tc, :root[data-jh-look="jai"] .jh-tag.jh-tc,
:root[data-jh-look="jai"] .jh-chip.jh-tc:not(.inc):not(.exc) {
  color: var(--tc); border-color: color-mix(in srgb, var(--tc) 55%, transparent); background: color-mix(in srgb, var(--tc) 9%, transparent); box-shadow: none;
}

/* Other cards and pictures */
:root[data-jh-look="jai"] .jh-cont, :root[data-jh-look="jai"] .jh-rcard-img, :root[data-jh-look="jai"] .jh-hcard {
  border-color: var(--jh-edge); box-shadow: 0 0 14px var(--jh-glow);
}
:root[data-jh-look="jai"] .jh-hcard { box-shadow: 0 12px 32px rgba(0,0,0,.4), 0 0 18px var(--jh-glow); }
:root[data-jh-look="jai"] .jh-cont-name { letter-spacing: .05em; }
:root[data-jh-look="jai"] .jh-d-img { border-radius: 12px; border: 0; box-shadow: 0 6px 18px rgba(0,0,0,.38); }
:root[data-jh-look="jai"] .jh-d-name { letter-spacing: .05em; color: var(--jh-pink); }

/* The bot sheet, laid out like a JanitorAI character page: title, portrait with its counts,
   creator and heart, the creator's notes, details in boxes, tags, then the buttons, with the
   main one kept in reach at the bottom however long the notes are. */
:root[data-jh-look="jai"] .jh-dsheet { display: flex; flex-direction: column; gap: 14px; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-hero, :root[data-jh-look="jai"] .jh-dsheet .jh-d-info,
:root[data-jh-look="jai"] .jh-dsheet [data-hero], :root[data-jh-look="jai"] .jh-dsheet .jh-d-actions { display: contents; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-name { order: 1; font-size: 1.6em; line-height: 1.2; overflow-wrap: anywhere; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-imgwrap, :root[data-jh-look="jai"] .jh-dsheet .jh-d-hero > .jh-d-img { order: 2; align-self: center; width: min(100%, 440px, 46vh); }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-byrow { order: 3; justify-content: space-between; }
:root[data-jh-look="jai"] .jh-dsheet > .jh-d-section { order: 4; margin-top: 0; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-stats { display: none; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-facts { order: 5; display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 8px; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-tags { order: 6; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-actions > * { order: 7; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-last { order: 8; }
:root[data-jh-look="jai"] .jh-dsheet > [data-desc-wrap] { order: 9; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-actions > .jh-btn.primary { position: sticky; bottom: 10px; z-index: 4; background-color: var(--lumiverse-bg, #17131d); }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-row { grid-template-columns: 1fr; }
:root[data-jh-look="jai"] .jh-dsheet .jh-d-row [data-a="save"] { display: none; }
:root[data-jh-look="jai"] .jh-d-img { aspect-ratio: 4 / 5; }
:root[data-jh-look="jai"] .jh-d-pill {
  display: inline-flex; position: absolute; top: 22px; right: -10px; gap: 10px; align-items: center; padding: 6px 12px 6px 11px; border-radius: 5px 2px 2px 5px;
  font-family: var(--jh-display); font-weight: 700; font-size: .86em; letter-spacing: .03em; color: #fff;
  background: linear-gradient(180deg, color-mix(in srgb, var(--jh-acc) 72%, #9466ff), color-mix(in srgb, var(--jh-acc) 62%, #5a2bc4));
  box-shadow: 0 2px 8px rgba(0,0,0,.45);
}
:root[data-jh-look="jai"] .jh-d-pill span { display: inline-flex; align-items: center; gap: 4px; }
:root[data-jh-look="jai"] .jh-d-pill::after { /* the ribbon's end, folded back behind the picture */
  content: ''; position: absolute; right: 0; top: 100%;
  border-top: 8px solid color-mix(in srgb, var(--jh-acc) 40%, #160833); border-right: 10px solid transparent;
}
:root[data-jh-look="jai"] .jh-dsheet .jh-d-by { align-self: center; min-width: 0; overflow-wrap: anywhere; }
:root[data-jh-look="jai"] .jh-d-by {
  padding: 10px 18px; border-radius: 16px; border: 3px solid transparent; font-size: 1.05em; color: #d9d3c7;
  background: linear-gradient(180deg, #2e2619 0%, #17120b 55%, #0c0a07 100%) padding-box,
    linear-gradient(135deg, #fff1b8 0%, #ecc35a 22%, #a7731f 48%, #f6d77e 72%, #9a6719 100%) border-box;
  box-shadow: 0 0 14px rgba(231,185,78,.3), inset 0 1px 0 rgba(255,236,170,.2);
}
:root[data-jh-look="jai"] .jh-d-by b, :root[data-jh-look="jai"] .jh-d-by a { color: #ad8cff; font-weight: 800; }
:root[data-jh-look="jai"] .jh-d-heart { display: grid; position: static; flex: none; width: 44px; height: 44px; margin-left: auto; }
:root[data-jh-look="jai"] .jh-d-heart svg { width: 28px; height: 28px; }
:root[data-jh-look="jai"] .jh-d-facts > div {
  display: flex; flex-direction: column; gap: 2px; padding: 9px 10px; border-radius: 10px; text-align: center;
  border: 1px solid color-mix(in srgb, var(--jh-acc) 38%, transparent); background: rgba(0,0,0,.25);
}
:root[data-jh-look="jai"] .jh-d-facts b { font-family: var(--jh-display); font-weight: 700; letter-spacing: .04em; color: var(--jh-pink); font-size: .92em; }
:root[data-jh-look="jai"] .jh-d-facts span { color: var(--lumiverse-text-muted, #bbb); font-size: .88em; }

/* Raised pills, like JanitorAI's toggles */
:root[data-jh-look="jai"] .jh-seg { background: rgba(0,0,0,.2); border-color: rgba(255,255,255,.1); box-shadow: inset 0 1px 3px rgba(0,0,0,.35); }
:root[data-jh-look="jai"] .jh-seg button { border-radius: 12px; }
:root[data-jh-look="jai"] .jh-seg button.on, :root[data-jh-look="jai"] .jh-mybar-label, :root[data-jh-look="jai"] .jh-btn.primary,
:root[data-jh-look="jai"] .jh-cont-btn, :root[data-jh-look="jai"] .jh-tag.on {
  color: #fff; border-color: color-mix(in srgb, var(--jh-acc) 55%, white 35%);
  background: linear-gradient(180deg, color-mix(in srgb, var(--jh-acc) 74%, white 8%), color-mix(in srgb, var(--jh-acc) 56%, #2a1440));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.28), 0 3px 12px color-mix(in srgb, var(--jh-acc) 40%, transparent);
  text-shadow: 0 1px 2px rgba(0,0,0,.35);
}
:root[data-jh-look="jai"] .jh-count { font-weight: 600; letter-spacing: .04em; }
:root[data-jh-look="jai"] .jh-pager button { font-weight: 600; }
/* JanitorAI's search page: a rounded box with Reset, a square sliders button, gold site tags */
:root[data-jh-look="jai"] [data-dpanel="browse"] .jh-search { border-radius: 14px; background: rgba(0,0,0,.22); border-color: rgba(255,255,255,.12); }
:root[data-jh-look="jai"] [data-dpanel="browse"] .jh-filterbtn { width: 48px; padding: 0; justify-content: center; border-radius: 14px; position: relative; background: rgba(0,0,0,.22); border-color: rgba(255,255,255,.12); }
:root[data-jh-look="jai"] [data-dpanel="browse"] .jh-filterbtn span { display: none; }
:root[data-jh-look="jai"] [data-dpanel="browse"] .jh-filterbtn b { position: absolute; top: -6px; right: -6px; }
:root[data-jh-look="jai"] .jh-tag-toggle { border-radius: 10px; background: rgba(255,255,255,.08); border-color: rgba(255,255,255,.1); }
:root[data-jh-look="jai"] .jh-btags .jh-tag:not(.hash):not(.inc):not(.exc) { box-shadow: inset 0 0 10px rgba(231,185,78,.12), 0 0 8px rgba(231,185,78,.1); }
:root[data-jh-look="jai"] .jh-sortsel select { border-radius: 10px; background: rgba(0,0,0,.22); border-color: rgba(255,255,255,.16); font-family: var(--jh-display); letter-spacing: .03em; }
:root[data-jh-look="jai"] .jh-bbar .jh-count { background: rgba(0,0,0,.22); }
:root[data-jh-look="jai"] .jh-tag, :root[data-jh-look="jai"] .jh-d-tags span {
  box-shadow: inset 0 0 10px rgba(231,185,78,.14), 0 0 8px rgba(231,185,78,.12);
}
:root[data-jh-look="jai"] .jh-tag.hash { box-shadow: none; }

/* JanitorAI's own colours instead of the theme's (drawer tab → Look) */
:root[data-jh-colors="jai"] .jh-root, :root[data-jh-colors="jai"] .jh-modal, :root[data-jh-colors="jai"] .jh-sheet-wrap {
  --lumiverse-primary: #b25ad8; --jh-accent: #b25ad8; --jh-gold: #e7b94e;
  --jh-text: #f2f3f5; --jh-dim: #b5bac1; --jh-border: rgba(255,255,255,.12); --jh-fill: rgba(255,255,255,.04);
}
:root[data-jh-colors="jai"] .jh-root { --jh-bg: #313338; }
:root[data-jh-colors="jai"] .jh-toast { border-color: #b25ad8; }
.jh-settings select { padding: 7px 10px; border-radius: 10px; border: 1px solid var(--lumiverse-border); background: var(--lumiverse-fill); color: var(--lumiverse-text); font: inherit; font-size: .85em; }

/* Tag themes: the list in the drawer tab and the editor */
.jh-tlist { display: flex; flex-direction: column; gap: 6px; margin-bottom: 4px; }
.jh-trow { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto auto; align-items: center; gap: 10px; padding: 6px 8px 6px 6px; border-radius: 12px; border: 1px solid var(--lumiverse-border); background: var(--lumiverse-fill); }
.jh-trow.off { opacity: .5; }
.jh-tsw {
  position: relative; display: grid; place-items: center; width: 34px; height: 42px; border-radius: 8px; border: 2px solid transparent;
  background: var(--jt-bg) padding-box, var(--jt-edge) border-box; box-shadow: 0 0 8px var(--jt-glow);
}
.jh-tsw b { font-family: var(--jt-font, 'Jura', system-ui, sans-serif); font-size: 13px; font-weight: 700; color: var(--jt-title); }
.jh-tsw::after { content: var(--jt-deco, none); position: absolute; right: -6px; bottom: -6px; font-size: 13px; line-height: 1; }
.jh-tinfo { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.jh-tinfo b { font-size: .9em; }
.jh-tinfo small { color: var(--lumiverse-text-muted); font-size: .76em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.jh-tinfo:hover b { text-decoration: underline; }
.jh-tord { display: flex; flex-direction: column; gap: 2px; }
.jh-tord button { width: 30px; height: 20px; padding: 0; border-radius: 6px; border: 1px solid var(--lumiverse-border); background: transparent; color: var(--lumiverse-text); font-size: 10px; line-height: 1; cursor: pointer; }
.jh-tord button:disabled { opacity: .3; cursor: default; }
.jh-trow input[type=checkbox] { width: 18px; height: 18px; margin: 0; }
.jh-teditor {
  display: flex; flex-direction: column; gap: 16px;
  --jh-accent: var(--lumiverse-primary, #a066d3); --jh-gold: #e7b94e; --jh-text: var(--lumiverse-text, #f2eefa);
  --jh-dim: var(--lumiverse-text-muted, #b6adc4); --jh-border: var(--lumiverse-border, rgba(255,255,255,.12)); --jh-fill: var(--lumiverse-fill-subtle, rgba(255,255,255,.04));
}
.jh-tprev { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.jh-tprev .jh-card { width: min(220px, 70vw); cursor: default; }
.jh-tprev .jh-card:hover { transform: none; }
.jh-tprev .jh-card-img { aspect-ratio: 4 / 3; }
.jh-tnote { margin: 0; color: var(--lumiverse-text-muted, #aaa); font-size: .8em; text-align: center; }
.jh-tform { display: flex; flex-direction: column; gap: 12px; }
.jh-tform .jh-tnote { text-align: left; margin-top: -6px; }
.jh-tfield { display: flex; flex-direction: column; gap: 4px; font-size: .85em; color: var(--lumiverse-text-muted, #bbb); }
.jh-tfield input, .jh-tfield select { padding: 8px 10px; border-radius: 10px; border: 1px solid var(--lumiverse-border, rgba(255,255,255,.15)); background: var(--lumiverse-fill, rgba(255,255,255,.05)); color: var(--lumiverse-text, #eee); font: inherit; font-size: 1.05em; }
.jh-tgroup { display: flex; flex-direction: column; gap: 6px; }
.jh-tgroup > b { font-size: .78em; letter-spacing: .12em; text-transform: uppercase; color: var(--lumiverse-text-muted, #bbb); }
.jh-tgroup > div { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
.jh-tcol { display: inline-flex; align-items: center; gap: 7px; font-size: .88em; cursor: pointer; }
.jh-tcol input { width: 38px; height: 32px; padding: 0; border: 1px solid var(--lumiverse-border, rgba(255,255,255,.2)); border-radius: 8px; background: none; cursor: pointer; }
.jh-tcol input::-webkit-color-swatch-wrapper { padding: 3px; }
.jh-tcol input::-webkit-color-swatch { border: 0; border-radius: 5px; }
.jh-tcheck { display: inline-flex; align-items: center; gap: 6px; font-size: .85em; cursor: pointer; }
.jh-textras { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
.jh-tfoot { display: flex; gap: 8px; align-items: center; position: sticky; bottom: 0; padding: 10px 0 2px; background: var(--lumiverse-bg, #17131d); }
.jh-tfoot span { flex: 1; }
.jh-btn.danger { color: #ff9a9a; border-color: rgba(255,122,122,.45); }
`

// ───────────────────────── setup ─────────────────────────

export function setup(ctx) {
  const cleanups = []
  cleanups.push(ctx.dom.addStyle(CSS))
  // The sign-in bookmark may have opened Lumiverse with the JanitorAI login in the address.
  const jaLinkFromHash = (() => {
    const m = /^#jh-ja=([A-Za-z0-9_.-]+)$/.exec(location.hash || '')
    if (m) { try { history.replaceState(history.state, '', `${location.pathname}${location.search}`) } catch { /* keep going */ } }
    return m ? m[1] : ''
  })()

  // ── Preferences (with migration from 1.x) ──
  const stored = readJSON(PREFS_KEY, {})
  const prefs = {
    enabled: true, localSort: 'recent', source: 'datacat', discTab: 'foryou', feed: 'fresh',
    jannyToken: '', datacatClientId: '', filters: {}, notesStyle: 'styled', jarUrl: '', look: 'jai', colors: 'theme',
    ...stored,
  }
  for (const s of SOURCE_IDS) prefs.filters[s] = { ...defFilters(s), ...(prefs.filters[s] || {}) }
  if (!stored.filters) {
    prefs.source = 'datacat'
    if (stored.jannySort) prefs.filters.janny.sort = stored.jannySort
    if (stored.chubSort) prefs.filters.chub.sort = stored.chubSort
    for (const s of ['janny', 'chub']) {
      prefs.filters[s].sfw = !!stored.sfwOnly
      prefs.filters[s].minTokens = Number(stored.minTokens) || 0
    }
  }
  if (!SOURCES[prefs.source]) prefs.source = 'datacat'
  if (!['foryou', 'browse', 'hunt', 'saved'].includes(prefs.discTab)) prefs.discTab = 'foryou'
  delete prefs.tab; delete prefs.jannySort; delete prefs.chubSort; delete prefs.sfwOnly; delete prefs.minTokens
  const savePrefs = () => writeJSON(PREFS_KEY, prefs)
  savePrefs()

  // ── Look: JanitorAI's shapes (default) or the classic one; theme colours or JanitorAI's ──
  const FONT_LINK_ID = 'jh-display-font'
  function applyLook() {
    const de = document.documentElement
    de.dataset.jhLook = prefs.look === 'classic' ? 'classic' : 'jai'
    de.dataset.jhColors = prefs.colors === 'jai' ? 'jai' : 'theme'
    if (de.dataset.jhLook === 'jai' && !document.getElementById(FONT_LINK_ID)) {
      const link = document.createElement('link')
      link.id = FONT_LINK_ID
      link.rel = 'stylesheet'
      link.href = 'https://fonts.googleapis.com/css2?family=Jura:wght@500;600;700&display=swap'
      document.head.appendChild(link)
      // Just the four digits of the 2025 theme's pixel box.
      const pix = document.createElement('link')
      pix.id = `${FONT_LINK_ID}-px`
      pix.rel = 'stylesheet'
      pix.href = 'https://fonts.googleapis.com/css2?family=Silkscreen&text=2025&display=swap'
      document.head.appendChild(pix)
    }
  }
  applyLook()
  cleanups.push(() => {
    delete document.documentElement.dataset.jhLook
    delete document.documentElement.dataset.jhColors
    for (const id of [FONT_LINK_ID, `${FONT_LINK_ID}-px`]) { const link = document.getElementById(id); if (link) link.remove() }
  })

  // ── Tag themes: the list in priority order, built-in ones first time round ──
  function normThemes(list) {
    const out = []
    const seen = new Set()
    for (const t of Array.isArray(list) ? list : []) {
      if (!t || typeof t !== 'object' || seen.has(t.id)) continue
      const b = TAG_THEMES.find((x) => x.id === t.id)
      if (!b && !/^c-[a-z0-9]{4,16}$/.test(String(t.id))) continue
      const tags = []
      for (const x of Array.isArray(t.tags) ? t.tags : b ? b.tags : []) {
        const n = String(x || '').replace(/^#+/, '').trim().slice(0, 40)
        if (n && !tags.some((y) => normTag(y) === normTag(n))) tags.push(n)
      }
      out.push({
        id: t.id, on: t.on !== false, tags: tags.slice(0, 40),
        name: String(t.name || (b && b.name) || 'My theme').trim().slice(0, 40) || 'My theme',
        // A built-in theme only keeps colours once they've been changed.
        ...(t.c || !b ? { c: cleanThemeColors(t.c, b ? b.c : THEME_BLANK) } : {}),
      })
      seen.add(t.id)
    }
    for (const b of TAG_THEMES) if (!seen.has(b.id)) out.push({ id: b.id, on: true, tags: [...b.tags], name: b.name })
    return out
  }
  prefs.tagThemes = normThemes(prefs.tagThemes)
  savePrefs()
  const themeColors = (t) => t.c || cleanThemeColors(null, (TAG_THEMES.find((b) => b.id === t.id) || {}).c || THEME_BLANK)
  let themeByTag = new Map() // normTag → the theme that claims it first
  let removeThemeCss = null
  function applyThemes() {
    themeByTag = new Map()
    for (const t of prefs.tagThemes) if (t.on) for (const n of t.tags) { const k = normTag(n); if (k && !themeByTag.has(k)) themeByTag.set(k, t) }
    // Every theme's colours, on cards, sheets and the drawer tab's swatches alike.
    const css = prefs.tagThemes.map((t) => `[data-jt="${t.id}"] { ${themeDecls(themeColors(t))}; }`).join('\n')
    if (removeThemeCss) removeThemeCss()
    removeThemeCss = ctx.dom.addStyle(css)
  }
  applyThemes()
  cleanups.push(() => { if (removeThemeCss) removeThemeCss() })
  // The theme for a bot with these tags: the highest in the list that any of them belongs to.
  function themeOf(tags) {
    let best = null
    let bestI = Infinity
    for (const x of tags || []) {
      const t = themeByTag.get(normTag(typeof x === 'string' ? x : x && x.n))
      if (!t) continue
      const i = prefs.tagThemes.indexOf(t)
      if (i < bestI) { best = t; bestI = i }
    }
    return best
  }
  const themeAttr = (tags) => { const t = themeOf(tags); return t ? ` data-jt="${t.id}"` : '' }
  // A tag chip's colour: its theme's sparkle, or one of JanitorAI's spread for a custom tag.
  function tagHue(n, custom) {
    const k = normTag(n)
    if (!k) return ''
    const t = themeByTag.get(k)
    if (t) return themeColors(t).st
    if (!custom) return ''
    let h = 0
    for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    return TAG_HUES[h % TAG_HUES.length]
  }
  const hueAttr = (n, custom, cls = '') => { const c = tagHue(n, custom); return c ? ` class="${cls ? `${cls} ` : ''}jh-tc" style="--tc:${c}"` : cls ? ` class="${cls}"` : '' }
  // A card or sheet tag: { n, e } from a site, or a plain name from Lumiverse.
  function chipHtml(t) {
    const n = String(typeof t === 'string' ? t : t.n).replace(/^#+/, '')
    const e = typeof t === 'string' ? TAG_EMOJI[String(t).toLowerCase()] || '' : t.e
    return `<span${hueAttr(n, !e)}>${e ? `${e} ` : '#'}${esc(n)}</span>`
  }

  let imported = readJSON(IMPORTED_KEY, {})
  let saved = readJSON(SAVED_KEY, {})
  const dcTagCache = readJSON(DC_TAGS_KEY, {})

  const state = {
    sessionHidden: false,
    view: 'home',
    recent: { items: [], loading: true, error: '' },
    mine: { q: '', tags: new Set(), page: 1, items: [], total: 0, loading: false, error: '', tagList: [], favorites: [], seed: Math.floor(Date.now() / 3600000) },
    browseQ: '',
    browseCreator: null, // { src, ref, name }
    dcProblem: null, // { message } when Datacat rejected us for setup reasons
    savedSrc: 'all',
  }
  const reqSeq = { mine: 0 }
  const itemIndex = new Map()

  // ───────────── taste profile ─────────────
  const taste = Object.assign({ v: 1, t: {}, c: {}, names: {}, seen: {}, n: 0 }, readJSON(TASTE_KEY, {}))
  let libSeed = {}
  const saveTaste = () => writeJSON(TASTE_KEY, taste)

  const itemTags = (it) => {
    const out = []
    const seen = new Set()
    for (const t of it.tags || []) {
      const n = typeof t === 'string' ? t : t && t.n
      const k = normTag(n)
      if (!k || seen.has(k)) continue
      seen.add(k); out.push({ k, n })
    }
    return out
  }
  const creatorKey = (it) => {
    const c = String(it.creatorRef || it.creator || '').trim().toLowerCase()
    return c ? `${it.source}:${c}` : ''
  }
  const LEARN = { like: 1, save: 1, import: 1.4, skip: -0.45, peek: 0.12, unsave: -0.5 }

  function learn(it, kind) {
    const w = LEARN[kind]
    if (!w || !it) return
    for (const k in taste.t) taste.t[k] *= 0.993
    for (const k in taste.c) taste.c[k] *= 0.993
    const tags = itemTags(it)
    const per = (w * 1.6) / Math.sqrt(Math.max(1, tags.length))
    for (const { k, n } of tags) {
      taste.t[k] = Math.max(-6, Math.min(12, (taste.t[k] || 0) + per * damp(k)))
      taste.names[k] = n
    }
    const ck = creatorKey(it)
    if (ck) taste.c[ck] = Math.max(-4, Math.min(10, (taste.c[ck] || 0) + w * 1.2))
    if (kind === 'like' || kind === 'skip') {
      delete taste.seen[it.key]
      taste.seen[it.key] = kind === 'like' ? 1 : -1
    }
    taste.n++
    pruneTaste()
    saveTaste()
    recs.stale = true
  }

  function pruneTaste() {
    for (const m of [taste.t, taste.c]) for (const k in m) if (Math.abs(m[k]) < 0.02) delete m[k]
    const keys = Object.keys(taste.seen)
    if (keys.length > 5000) for (const k of keys.slice(0, keys.length - 5000)) delete taste.seen[k]
    const names = Object.keys(taste.names)
    if (names.length > 2000) for (const k of names) if (!(k in taste.t) && !(k in libSeed)) delete taste.names[k]
  }

  function setLibrarySeed(list) {
    libSeed = {}
    const max = Math.max(1, ...list.map((x) => Number(x.count) || 0))
    for (const { tag, count } of list) {
      const k = normTag(tag)
      if (!k) continue
      libSeed[k] = (libSeed[k] || 0) + (1.6 * Math.log2(1 + (Number(count) || 0))) / Math.log2(1 + max) * damp(k)
      if (!taste.names[k]) taste.names[k] = tag
    }
  }

  // ── What the bots you actually chat with have in common (tags + description words) ──
  const chatTaste = { ready: false, bots: [], P: {}, seed: {}, terms: [] }
  const bg = { n: 0, df: new Map(), seen: new Set() }
  const termCache = new Map()

  function itemTerms(it) {
    let t = termCache.get(it.key)
    if (t) return t
    const text = [it.name, it.desc, it.fullDesc ? String(it.fullDesc).slice(0, 3000) : '', (it.tags || []).map((x) => x.n).join(' ')].join(' ')
    t = new Set(textTerms(text))
    termCache.set(it.key, t)
    if (termCache.size > 4000) termCache.delete(termCache.keys().next().value)
    // Background word counts across everything browsed, so common words weigh less.
    if (bg.n < 8000 && !bg.seen.has(it.key)) {
      bg.seen.add(it.key); bg.n++
      for (const w of t) bg.df.set(w, (bg.df.get(w) || 0) + 1)
    }
    return t
  }
  const idf = (w) => (bg.n < 40 ? 1 : Math.min(4, Math.log((bg.n + 1) / ((bg.df.get(w) || 0) + 1)) + 1))

  function docVector(text, name) {
    const tf = new Map()
    for (const w of textTerms(text, name)) tf.set(w, (tf.get(w) || 0) + 1)
    let norm = 0
    const v = {}
    for (const [w, c] of tf) { v[w] = 1 + Math.log(c); norm += v[w] * v[w] }
    norm = Math.sqrt(norm) || 1
    for (const w in v) v[w] /= norm
    return v
  }

  async function loadChatTaste() {
    let grouped, top
    try {
      [grouped, top] = await Promise.all([
        api('/chats/recent-grouped', { params: { limit: 60, offset: 0, sort: 'recent', direction: 'desc' } }),
        api('/characters/summary', { params: { limit: 40, offset: 0, sort: 'most_chats', direction: 'desc' } }),
      ])
    } catch { return }
    const groups = (Array.isArray(grouped && grouped.data) ? grouped.data : []).filter((g) => g && !g.is_group && g.character_id)
    const rows = Array.isArray(top && top.data) ? top.data : []
    const weight = new Map()
    const now = Date.now()
    for (const g of groups) {
      const age = Math.max(0, (now - toMs(g.updated_at)) / 86400000)
      weight.set(g.character_id, Math.max(weight.get(g.character_id) || 0, Math.log2(1 + (Number(g.chat_count) || 1)) + 0.8 * Math.exp(-age / 21)))
    }
    // The most-chatted ranking also covers old favourites that weren't opened lately.
    // When the recent list isn't full it holds every chatted bot, so anything else has no chats.
    const full = groups.length >= 60
    let lastChatted = -1
    rows.forEach((r, i) => { if (weight.has(r.id)) lastChatted = i })
    rows.forEach((r, i) => {
      const rank = 1 / (1 + i * 0.1)
      if (weight.has(r.id)) weight.set(r.id, weight.get(r.id) + rank)
      else if (full && i < lastChatted) weight.set(r.id, rank * 1.2)
    })
    const byId = new Map(rows.map((r) => [r.id, r]))
    const ranked = [...weight.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16)
    const missing = ranked.filter(([id]) => !byId.has(id)).slice(0, 6)
    const extra = await Promise.allSettled(missing.map(([id]) => api(`/characters/${encodeURIComponent(id)}`)))
    extra.forEach((x) => { if (x.status === 'fulfilled' && x.value && x.value.id) byId.set(x.value.id, x.value) })

    const bots = []
    const P = {}
    const seed = {}
    for (const [id, w] of ranked) {
      const c = byId.get(id)
      if (!c) continue
      const tags = Array.isArray(c.tags) ? c.tags : []
      const text = `${stripHtml(c.description || c.preview_description || '').slice(0, 6000)} ${stripHtml(c.personality || '').slice(0, 2000)}`
      const vec = docVector(text, c.name)
      for (const term in vec) P[term] = (P[term] || 0) + vec[term] * w
      for (const tg of tags) {
        const k = normTag(tg)
        if (!k) continue
        seed[k] = (seed[k] || 0) + w
        if (!taste.names[k]) taste.names[k] = tg
      }
      bots.push({ id, name: c.name || 'your bot', w, vec })
    }
    if (!bots.length) return
    // Scale words so the strongest ones sit near 1, keep the top few hundred.
    const sorted = Object.entries(P).sort((a, b) => b[1] - a[1]).slice(0, 400)
    const ref = (sorted.slice(0, 5).reduce((a, [, v]) => a + v, 0) / Math.min(5, sorted.length)) || 1
    chatTaste.P = Object.fromEntries(sorted.map(([k, v]) => [k, v / ref]))
    chatTaste.terms = sorted.slice(0, 6).map(([k]) => k)
    const maxSeed = Math.max(1, ...Object.values(seed))
    chatTaste.seed = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, (1.6 * v / maxSeed) * damp(k)]))
    chatTaste.bots = bots
    chatTaste.ready = true
    recs.stale = true
    if (state.view === 'disc' && (prefs.discTab === 'foryou' || prefs.discTab === 'saved')) loadRecs()
  }

  // Words worth searching for: strong in your chats and actually present in the catalogue.
  function chatQueryWords() {
    const known = bg.n >= 40
    const ranked = Object.entries(chatTaste.P)
      .filter(([w]) => !known || (bg.df.get(w) || 0) > 0)
      .map(([w, p]) => [w, p * idf(w)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([w]) => w)
    return ranked.length ? ranked : chatTaste.terms.slice(0, 3)
  }

  function kwScore(it) {
    if (!chatTaste.ready) return 0
    const terms = itemTerms(it)
    if (!terms.size) return 0
    let sum = 0
    for (const w of terms) { const p = chatTaste.P[w]; if (p) sum += p * idf(w) }
    return sum / Math.sqrt(terms.size + 6)
  }

  // Which of your bots a candidate reads most like.
  function closestBot(it) {
    const terms = itemTerms(it)
    let best = null
    for (const b of chatTaste.bots.slice(0, 10)) {
      let sum = 0
      for (const w of terms) if (b.vec[w]) sum += b.vec[w] * idf(w)
      if (sum > 0.35 && (!best || sum > best.sum)) best = { sum, name: b.name }
    }
    return best
  }

  const tagWeight = (k) => (taste.t[k] || 0) + (libSeed[k] || 0) + (chatTaste.seed[k] || 0)

  function tasteScore(it) {
    let s = 0
    const tags = itemTags(it)
    if (tags.length) {
      let sum = 0
      for (const { k } of tags) sum += tagWeight(k)
      s += sum / Math.sqrt(tags.length)
    }
    const ck = creatorKey(it)
    if (ck) s += (taste.c[ck] || 0) * 0.9
    s += kwScore(it) * 0.9
    if (it.score != null) s += ((it.score - 60) / 40) * 0.6
    if (it.stars) s += Math.log10(it.stars + 1) * 0.15
    if (it.chats) s += Math.log10(it.chats + 1) * 0.1
    return s
  }

  function topTags(n, { includeGeneric = false } = {}) {
    const keys = new Set([...Object.keys(taste.t), ...Object.keys(libSeed), ...Object.keys(chatTaste.seed)])
    return [...keys]
      .filter((k) => includeGeneric || !GENERIC_TAGS.has(k))
      .map((k) => ({ k, w: tagWeight(k), n: taste.names[k] || k }))
      .filter((x) => x.w > 0.25)
      .sort((a, b) => b.w - a.w)
      .slice(0, n)
  }

  function reasonFor(it) {
    let best = null
    for (const { k, n } of itemTags(it)) {
      if (GENERIC_TAGS.has(k)) continue
      const w = tagWeight(k)
      if (w > 0.3 && (!best || w > best.w)) best = { w, n: taste.names[k] || n }
    }
    const ck = creatorKey(it)
    if (ck && (taste.c[ck] || 0) > 1.5 && (!best || taste.c[ck] > best.w)) return `More from @${it.creator || it.creatorRef}`
    const kw = kwScore(it) * 0.9
    if (kw > 0.45 && (!best || kw >= best.w * 0.6)) {
      const bot = closestBot(it)
      if (bot) return `Like ${bot.name}`
    }
    return best ? `Because you like ${best.n}` : ''
  }

  const hasTaste = () => chatTaste.ready || topTags(1).length > 0

  // ───────────── saved shelf ─────────────
  function snapshot(it) {
    const keep = ['source', 'key', 'id', 'name', 'img', 'imgHi', 'creator', 'creatorRef', 'desc', 'tags', 'score', 'chats', 'msgs', 'tokens', 'stars', 'nsfw', 'created', 'page', 'importUrl', 'cardPath', 'avatarPath']
    const o = {}
    for (const k of keep) if (it[k] !== undefined && it[k] !== '' && it[k] !== null) o[k] = it[k]
    if (it.fullDesc) o.fullDesc = String(it.fullDesc).slice(0, 6000)
    return o
  }
  const isSaved = (key) => !!saved[key]
  function setSaved(it, on, { teach = true } = {}) {
    if (on === isSaved(it.key)) return
    if (on) saved[it.key] = { ...snapshot(it), savedAt: Date.now() }
    else delete saved[it.key]
    const keys = Object.keys(saved)
    if (keys.length > 1500) {
      keys.sort((a, b) => (saved[a].savedAt || 0) - (saved[b].savedAt || 0))
      for (const k of keys.slice(0, keys.length - 1500)) delete saved[k]
    }
    writeJSON(SAVED_KEY, saved)
    if (teach) learn(it, on ? 'save' : 'unsave')
    refreshMarks(it.key)
    if (state.view === 'disc' && prefs.discTab === 'saved') renderSaved()
  }

  // ───────────── tags seen in results (custom # tags included) ─────────────
  // { [source]: { [normTag]: [name, timesSeen, custom] } } — feeds the Filters sheet and search suggestions.
  const tagSeen = Object.assign({ datacat: {}, janny: {}, chub: {}, janitor: {} }, readJSON(TAGSEEN_KEY, {}))
  const harvested = new Set()
  let tagSaveTimer = 0
  function harvestTags(src, items) {
    const book = tagSeen[src] || (tagSeen[src] = {})
    let changed = false
    for (const it of items || []) {
      if (!it || harvested.has(it.key)) continue
      harvested.add(it.key)
      for (const t of it.tags || []) {
        const k = normTag(t.n)
        if (!k || k.length > 40) continue
        const row = book[k] || (book[k] = [t.n, 0, t.c ? 1 : 0])
        row[1]++
        if (t.c) row[2] = 1
        changed = true
      }
    }
    if (!changed) return
    const keys = Object.keys(book)
    if (keys.length > 600) {
      keys.sort((a, b) => book[b][1] - book[a][1])
      for (const k of keys.slice(500)) delete book[k]
    }
    clearTimeout(tagSaveTimer)
    tagSaveTimer = setTimeout(() => writeJSON(TAGSEEN_KEY, tagSeen), 1500)
  }
  cleanups.push(() => clearTimeout(tagSaveTimer))

  // Tag counts among what's loaded right now (Browse results or the Hunt deck).
  function pageTagCounts(src) {
    const counts = new Map()
    const items = prefs.discTab === 'hunt' ? hunt.pool : lists.browse.items
    for (const it of items) for (const t of it.tags || []) {
      const k = normTag(t.n)
      if (k) counts.set(k, (counts.get(k) || 0) + 1)
    }
    return src === prefs.source ? counts : new Map()
  }

  // A tag name → the filter entry this source understands (null if it can't filter on it).
  function tagEntry(src, n, custom) {
    const k = normTag(n)
    if (!k) return null
    if (src === 'janny') return JANNY_BY_NORM[k] ? { v: JANNY_BY_NORM[k].v, n: JANNY_BY_NORM[k].n } : null
    if (src === 'chub') return { v: n, n }
    if (src === 'janitor') {
      const t = !custom && jaTags.get(k)
      return t ? { v: t.v, n: t.n } : { v: `#${k}`, n, c: true }
    }
    if (!custom && dcTagCache[k]) return { v: dcTagCache[k].v, n: dcTagCache[k].n }
    return { v: `#${k}`, n, c: true }
  }

  // Everything we could suggest for this source: official lists plus tags spotted in results.
  function tagPool(src) {
    const pool = new Map()
    const add = (k, e) => { if (k && !pool.has(k)) pool.set(k, e) }
    const seen = tagSeen[src] || {}
    if (src === 'janny') {
      for (const id of JANNY_TAG_ORDER) if (JANNY_TAGS[id]) add(normTag(JANNY_TAGS[id][0]), { v: String(id), n: JANNY_TAGS[id][0], e: JANNY_TAGS[id][1] })
    } else if (src === 'chub') {
      for (const t of CHUB_TAGS) add(normTag(t), { v: t, n: t, e: TAG_EMOJI[t.toLowerCase()] || '' })
      for (const [k, [n]] of Object.entries(seen)) add(k, { v: n, n, e: TAG_EMOJI[n.toLowerCase()] || '' })
    } else if (src === 'janitor') {
      for (const [k, t] of jaTags) add(k, { v: t.v, n: t.n, e: t.e || '' })
      for (const [k, [n, , c]] of Object.entries(seen)) if (c || !jaTags.has(k)) add(k, { ...tagEntry(src, n, !!c), e: '' })
    } else {
      for (const [k, t] of Object.entries(dcTagCache)) add(k, { v: t.v, n: t.n, e: TAG_EMOJI[t.n.toLowerCase()] || '' })
      for (const [k, [n, , c]] of Object.entries(seen)) if (c || !dcTagCache[k]) add(k, { ...tagEntry(src, n, !!c), e: '' })
    }
    for (const [k, e] of pool) e.count = Math.max(e.count || 0, (seen[k] && seen[k][1]) || 0, dcTagCounts[k] || 0)
    return pool
  }
  const dcTagCounts = {}

  function matchTags(src, q, limit = 10) {
    const qn = normTag(q)
    if (qn.length < 2) return []
    const ql = String(q).trim().toLowerCase()
    const f = prefs.filters[src]
    const chosen = new Set([...f.include, ...f.exclude].map((t) => normTag(t.n)))
    const out = []
    for (const [k, e] of tagPool(src)) {
      if (chosen.has(k)) continue
      let score = 0
      if (k === qn) score = 4
      else if (k.startsWith(qn)) score = 3
      else if (e.n.toLowerCase().split(/[^a-z0-9]+/).some((w) => w && w.startsWith(ql))) score = 2
      else if (k.includes(qn)) score = 1
      if (score) out.push({ ...e, score })
    }
    return out.sort((a, b) => b.score - a.score || (b.count || 0) - (a.count || 0) || a.n.length - b.n.length).slice(0, limit)
  }

  const tagLabel = (t) => `${t.e ? `${t.e} ` : t.c || !TAG_EMOJI[String(t.n).toLowerCase()] ? '#' : `${TAG_EMOJI[String(t.n).toLowerCase()]} `}${esc(t.n)}`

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

  // ── Backend bridge ──
  const pending = new Map()
  cleanups.push(ctx.onBackendMessage((msg) => {
    if (!msg || !['jh_proxy_result', 'jh_dc_result', 'jh_img_result', 'jh_ja_result', 'jh_jar_result', 'jh_jaget_result'].includes(msg.type)) return
    const p = pending.get(msg.reqId)
    if (!p) return
    pending.delete(msg.reqId)
    if (msg.error) p.reject(new Error(msg.error))
    else p.resolve(msg)
  }))

  function toBackend(message, timeoutMs = 25000) {
    return new Promise((resolve, reject) => {
      const reqId = `r${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      const timer = setTimeout(() => { pending.delete(reqId); reject(new Error('The Janitor Home server bridge timed out.')) }, timeoutMs)
      pending.set(reqId, {
        resolve: (v) => { clearTimeout(timer); resolve(v) },
        reject: (e) => { clearTimeout(timer); reject(e) },
      })
      ctx.sendToBackend({ ...message, reqId })
    })
  }

  async function remoteJson(url, init = {}) {
    try {
      const res = await fetch(url, { ...init, mode: 'cors', credentials: 'omit' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw Object.assign(new Error((data && (data.message || data.error)) || `HTTP ${res.status}`), { http: res.status, code: data && data.code })
      return data
    } catch (err) {
      // A JSON error (e.g. Meilisearch's invalid_api_key) is the site's real answer; only
      // network/CORS failures and firewall-style 403 pages are worth retrying through the server.
      if (err && err.http && (err.http !== 403 || err.code)) throw err
      let r
      try { r = await toBackend({ type: 'jh_proxy', url, init }, 20000) } catch (e2) {
        if (String(e2.message).startsWith('PERMISSION_DENIED')) {
          throw new Error('Couldn’t reach the site from your browser. Grant this extension the “CORS proxy” permission to route searches through your Lumiverse server.')
        }
        throw err && err.message ? err : e2
      }
      let data = null
      try { data = JSON.parse(r.body) } catch { /* not json */ }
      if (r.status < 200 || r.status >= 300) {
        const challenged = !data && /cloudflare|just a moment|cf-chl|attention required/i.test(String(r.body || '').slice(0, 4000))
        throw Object.assign(new Error((data && (data.message || data.error)) || `HTTP ${r.status}`), { http: r.status, code: data && data.code, challenged })
      }
      return data
    }
  }

  // ───────────── Datacat client ─────────────
  function dcError(status, data, retryAfter) {
    const code = String(data.error || '')
    const verificationRequired = data.verificationRequired === true || data.securityCheckRequired === true || code === 'CLIENT_VERIFICATION_REQUIRED'
    const clientProblem = !verificationRequired && (
      /CLIENT_API_CLIENT|CLIENT_ID|NOT_APPROVED|UNKNOWN_CLIENT|INVALID_CLIENT|CLIENT_REQUIRED|CLIENT_API_SCOPE|CLIENT_API_TOKEN_SCOPE|CLIENT_MISMATCH/i.test(code)
      || status === 401 || status === 403)
    let message = String(data.message || '').trim()
    if (code === 'PERMISSION_DENIED') message = message || 'Grant Janitor Home the “CORS proxy” permission to use Datacat.'
    else if (verificationRequired) message = 'Datacat wants a quick security check before handing over this card.'
    else if (status === 429 || /RATE_LIMITED/.test(code)) message = `Datacat is rate limiting requests.${retryAfter ? ` Try again in ${Math.ceil(Number(retryAfter))}s.` : ' Give it a moment.'}`
    else if (status === 404) message = message && message !== 'Not found' ? message : 'That isn’t on Datacat anymore.'
    else if (!message) message = code ? `Datacat: ${code}` : `Datacat request failed (${status || 'no response'})`
    return Object.assign(new Error(message), { status, code, verificationRequired, clientProblem, retryAfter: Number(retryAfter) || 0 })
  }

  async function dcCall(path, { method = 'GET', body, responseType } = {}) {
    return toBackend({ type: 'jh_dc', path, method, body, responseType, clientId: prefs.datacatClientId || '' }, 30000)
  }

  async function dcJson(path, opts) {
    const r = await dcCall(path, opts)
    let data = {}
    try { data = JSON.parse(r.body || '{}') || {} } catch { /* not json */ }
    if (r.status >= 200 && r.status < 300 && data.success !== false) return data
    const err = dcError(Number(r.status) || 0, data, r.retryAfter)
    if (err.clientProblem || err.code === 'PERMISSION_DENIED') {
      state.dcProblem = { message: err.message, code: err.code, status: err.status }
      renderSetup()
    }
    throw err
  }

  function dcClientPath(v, id, action) {
    const want = `/characters/${id}${action === 'card' ? '/card' : '/avatar'}`
    const adv = v && v.clientPaths && typeof v.clientPaths[action] === 'string' ? v.clientPaths[action].trim() : ''
    if (adv) {
      try {
        const u = new URL(`/api/client/v1${adv}`, DATACAT_SITE)
        if (u.origin === DATACAT_SITE && u.pathname === `/api/client/v1${want}`) return `${want}${u.search}`
      } catch { /* use default */ }
    }
    return want
  }

  function dcItem(v) {
    if (!v || typeof v !== 'object') return null
    const id = String(v.id || '').trim().toLowerCase()
    if (!UUID_RE.test(id)) return null
    const creator = v.creator && typeof v.creator === 'object' ? v.creator : {}
    const image = v.image && typeof v.image === 'object' ? v.image : {}
    const stats = v.stats && typeof v.stats === 'object' ? v.stats : {}
    const tagName = (t) => String(typeof t === 'string' ? t : (t && (t.name || t.label)) || '').trim()
    const official = (Array.isArray(v.tags) ? v.tags : []).map(tagName).filter(Boolean)
    const custom = (Array.isArray(v.customTags) ? v.customTags : []).map(tagName).filter(Boolean)
    const uniq = new Map()
    for (const n of official) if (!uniq.has(normTag(n))) uniq.set(normTag(n), { n, e: TAG_EMOJI[n.toLowerCase()] || '' })
    for (const n of custom) if (normTag(n) && !uniq.has(normTag(n))) uniq.set(normTag(n), { n, e: '', c: true })
    const status = String(image.status || '').toLowerCase()
    let page = `${DATACAT_SITE}/characters/${id}`
    for (const k of ['url', 'webUrl', 'pageUrl', 'profileUrl', 'permalink']) {
      const u = absUrl(v[k], DATACAT_SITE)
      if (u && u.startsWith(DATACAT_SITE) && u.toLowerCase().includes(id)) { page = u; break }
    }
    return {
      source: 'datacat', key: `datacat:${id}`, id,
      name: String(v.name || '').trim() || 'Untitled character',
      img: !status || status === 'ready' ? absUrl(image.url || v.avatarUrl, DATACAT_SITE) : '',
      creator: String(creator.name || creator.displayName || v.creatorName || '').trim(),
      creatorRef: String(creator.ref || creator.id || v.creatorId || '').trim().toLowerCase(),
      desc: snippet(v.tagline || v.description || v.personality || ''),
      fullDesc: String(v.description || ''),
      tags: [...uniq.values()].slice(0, 24),
      score: parseScore(v.score ?? stats.score ?? stats.rating ?? stats.completeness ?? v.ratingScore ?? v.qualityScore),
      chats: num(stats.chats), msgsPerChat: Number(stats.messagesPerChat) || 0, tokens: num(v.totalTokens),
      nsfw: v.nsfw === true || v.isNsfw === true,
      created: v.publishedAt || v.createdAt || '',
      page,
      cardPath: dcClientPath(v, id, 'card'), avatarPath: dcClientPath(v, id, 'avatar'),
    }
  }

  async function searchDatacat({ q, f, cursor, sort, creator }) {
    const offset = Number(cursor) || 0
    const useSort = sort || f.sort || 'first_published'
    let path
    if (creator) {
      const p = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset), sort: 'creation_date', sortDir: 'desc' })
      path = `/creators/${encodeURIComponent(creator.ref)}/characters?${p}`
    } else {
      const p = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset), sort: useSort })
      if (q) p.set('search', q)
      const inc = (f.include || []).filter((t) => !t.c && Number(t.v) > 0).map((t) => t.v)
      if (inc.length) p.set('tagIds', inc.join(','))
      path = `/characters?${p}`
    }
    let data
    try { data = await dcJson(path) } catch (e) {
      if (!creator && useSort === 'fresh' && (e.status === 400 || e.status === 422)) return searchDatacat({ q, f, cursor, sort: 'first_published' })
      throw e
    }
    if (state.dcProblem) { state.dcProblem = null; renderSetup() }
    const rows = (Array.isArray(data.characters) ? data.characters : []).map(dcItem).filter(Boolean)
    const paging = data.paging && typeof data.paging === 'object' ? data.paging : {}
    const next = Number(paging.nextOffset ?? offset + rows.length)
    const total = Number(paging.totalCount ?? paging.total ?? data.totalCount ?? data.total)
    return { items: rows, hasMore: paging.hasMore === true, cursor: Number.isFinite(next) ? next : offset + rows.length, total: Number.isFinite(total) && total > 0 ? total : null }
  }

  async function dcTags(search, offset = 0) {
    const p = new URLSearchParams({ limit: '80', offset: String(offset), sort: 'count' })
    if (search) p.set('search', search)
    const data = await dcJson(`/tags?${p}`)
    const tags = (Array.isArray(data.tags) ? data.tags : []).map((t) => ({
      v: String(t.id), n: String(t.name || t.label || '').trim(), count: Number(t.count ?? t.usageCount ?? 0) || 0,
    })).filter((t) => t.v && t.n && Number(t.v) > 0)
    for (const t of tags) { dcTagCache[normTag(t.n)] = { v: t.v, n: t.n }; if (t.count) dcTagCounts[normTag(t.n)] = t.count }
    const keys = Object.keys(dcTagCache)
    if (keys.length > 800) for (const k of keys.slice(0, keys.length - 800)) delete dcTagCache[k]
    writeJSON(DC_TAGS_KEY, dcTagCache)
    return { tags, hasMore: !!(data.paging && data.paging.hasMore) }
  }

  // ── Datacat import: card JSON → Lumiverse, then the mirrored avatar ──
  let dcPrepared = null // a security check started ahead of the tap that opens it

  async function dcPrepareVerification() {
    const v = await dcJson('/verifications', { method: 'POST', body: { action: 'character-import' } })
    const url = dcVerifyUrl(v.verificationUriComplete || v.verificationUri)
    if (!v.verificationId || !url) throw new Error('Datacat returned an invalid security-check address.')
    dcPrepared = { v, url, expiresAt: Date.now() + (Number(v.expiresIn) || 300) * 1000 }
    return dcPrepared
  }

  function dcVerifyUrl(raw) {
    try {
      const u = new URL(String(raw || ''))
      return u.origin === DATACAT_SITE && u.pathname === '/client-verify' && !u.username && !u.password ? u.href : ''
    } catch { return '' }
  }

  // Must be called synchronously from a tap so the browser allows the window.
  function dcOpenVerification() {
    const prep = dcPrepared && dcPrepared.expiresAt - Date.now() > 45000 ? dcPrepared : null
    const waiting = `${DATACAT_SITE}/client-verify?waiting=1&client=${encodeURIComponent('Janitor Home')}`
    const popup = window.open(prep ? prep.url : waiting, 'jh-datacat-verify', 'popup=yes,width=560,height=720')
    return { popup, prep }
  }

  async function dcRunVerification(popup, prep) {
    if (!prep) {
      prep = await dcPrepareVerification()
      try { popup.location.replace(prep.url) } catch { /* the user can still finish in the open tab */ }
    }
    dcPrepared = null
    const { v } = prep
    const every = Math.max(2, Number(v.interval) || 3) * 1000
    return new Promise((resolve, reject) => {
      let done = false
      let timer = 0
      let busy = false
      let closedTicks = 0
      let transient = 0
      const finish = (fn, val) => {
        if (done) return
        done = true
        clearTimeout(timer); clearTimeout(hard)
        document.removeEventListener('visibilitychange', wake)
        window.removeEventListener('focus', wake)
        try { if (popup && !popup.closed) popup.close() } catch { /* ignore */ }
        fn(val)
      }
      const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(poll, ms) }
      const wake = () => { if (document.visibilityState !== 'hidden' && !busy) schedule(0) }
      const hard = setTimeout(() => finish(reject, new Error('The Datacat security check expired. Try again.')), Math.max(5000, prep.expiresAt - Date.now()) + 1500)
      async function poll() {
        if (done || busy) return
        busy = true
        try {
          const s = await dcJson(`/verifications/${encodeURIComponent(v.verificationId)}`)
          const st = String((s.verification && s.verification.status) || s.status || '').toLowerCase()
          transient = 0
          if (!st || st === 'pending') {
            if (popup && popup.closed) {
              if (++closedTicks > 3) return finish(reject, Object.assign(new Error('The security check window was closed before it finished.'), { cancelled: true }))
              return schedule(1200)
            }
            closedTicks = 0
            return schedule(every)
          }
          if (st !== 'verified') throw new Error(st === 'exchanged' ? 'That security check was already used. Try again.' : 'That security check is no longer available. Try again.')
          const tok = await dcJson(`/verifications/${encodeURIComponent(v.verificationId)}/token`, { method: 'POST', body: {} })
          if (!tok.leaseAvailable) throw new Error('Datacat didn’t return a usable security-check pass.')
          finish(resolve, true)
        } catch (e) {
          const retry = e.code === 'VERIFICATION_PENDING' || e.status === 429 || e.status >= 500 || /timed out/i.test(e.message)
          if (retry && transient++ < 6) return schedule(Math.min(15000, Math.max(every, (e.retryAfter || 0) * 1000)))
          finish(reject, e)
        } finally { busy = false }
      }
      document.addEventListener('visibilitychange', wake)
      window.addEventListener('focus', wake)
      schedule(every)
    })
  }

  function b64ToBytes(b64) {
    const bin = atob(String(b64 || ''))
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }

  async function dcAvatarFile(path, name) {
    const r = await dcCall(path, { responseType: 'arraybuffer' })
    if (!(r.status >= 200 && r.status < 300)) {
      let data = {}
      try { data = JSON.parse(r.body || '{}') } catch { /* binary */ }
      throw dcError(r.status, data, r.retryAfter)
    }
    const type = String(r.contentType || 'image/webp').split(';')[0].trim().toLowerCase()
    if (!type.startsWith('image/')) throw new Error('Datacat’s image response wasn’t an image.')
    const bytes = r.encoding === 'base64' || typeof r.body === 'string' ? b64ToBytes(r.body) : new Uint8Array(r.body || [])
    if (!bytes.length) throw new Error('Datacat sent an empty image.')
    const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/avif': 'avif' }[type] || 'webp'
    return new File([bytes], `${slugify(name)}.${ext}`, { type })
  }

  async function uploadAvatar(characterId, file) {
    const form = new FormData()
    form.append('avatar', file)
    const res = await fetch(`${API}/characters/${encodeURIComponent(characterId)}/avatar`, { method: 'POST', credentials: 'include', headers: { Accept: 'application/json' }, body: form })
    if (!res.ok) throw new Error(`Lumiverse refused the image (${res.status})`)
  }

  // Datacat cards carry the creator's notes twice. creator_notes has been through Datacat's
  // sanitizer, which drops much of the creator's CSS (flex-direction, gap, position, overflow,
  // animations…), so a styled page falls apart. metadata.raw_description_html is the page as the
  // creator wrote it. Lumiverse keeps only the card's data, so the original has to go into creator_notes.
  const DC_STAMP = /\s*\[retrieved by [^\]\n]*\]\s*$/i
  function dcRawNotes(card) {
    const raw = card && card.metadata && card.metadata.raw_description_html
    if (typeof raw !== 'string' || !raw.trim()) return ''
    const data = card.data && typeof card.data === 'object' ? card.data : card
    const stamp = DC_STAMP.exec(String(data.creator_notes || ''))
    return stamp ? `${raw.trimEnd()}\n${stamp[0].trim()}` : raw
  }

  // Bots that came through Datacat (imported here before 2.3.6, or downloaded from datacat.run and
  // imported into Lumiverse) only have the sanitized notes. The first time one's sheet opens, fetch
  // the creator's original and, if it's the same notes, save it to the bot.
  // JanitorAI first: Datacat archives JanitorAI bots under the same ID, and its API needs no key or
  // security check. Datacat's own card is the fallback, for anyone with a Datacat Client ID.
  const restoreTried = new Set()
  const noteWords = (v) => new Set(decodeEntities(String(v || '').replace(DC_STAMP, '')
    .replace(/<(style|script)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' ')).toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [])
  // Same notes? The sanitized copy lost styling, not words. A creator's later update still passes;
  // notes rewritten since don't.
  function sameNotes(stored, original) {
    const a = noteWords(stored)
    const b = noteWords(original)
    if (!a.size) return false
    let hit = 0
    for (const w of a) if (b.has(w)) hit++
    return hit / a.size >= 0.8
  }
  async function restoreNotes(c) {
    const ext = c && c.extensions && typeof c.extensions === 'object' ? c.extensions : {}
    const dc = ext.datacat && typeof ext.datacat === 'object' ? ext.datacat : null
    const id = dc ? String(dc.datacatCharacterId || dc.characterId || dc.datacat_character_id || dc.character_id || '').trim().toLowerCase() : ''
    const stored = String(c.creator_notes || '')
    if (!id || !UUID_RE.test(id) || dc.rawNotes || !DC_STAMP.test(stored) || restoreTried.has(c.id)) return null
    restoreTried.add(c.id)
    let found = null
    if (String(dc.sourceKind || dc.source_kind || 'janitor').toLowerCase() === 'janitor') {
      try {
        const d = await jaDetail(id)
        const raw = decodeEntities(d.description || '')
        if (raw.trim() && sameNotes(stored, raw)) found = { raw, from: 'JanitorAI' }
      } catch (e) { console.warn('[Janitor Home] JanitorAI has no copy of these notes', e) }
    }
    if (!found && prefs.datacatClientId) {
      const r = await dcCall(`/characters/${id}/card`)
      let card = null
      if (r && r.status >= 200 && r.status < 300) { try { card = JSON.parse(r.body || 'null') } catch { /* not a card */ } }
      const raw = card && card.metadata && card.metadata.raw_description_html
      if (typeof raw === 'string' && raw.trim() && sameNotes(stored, raw)) found = { raw, from: 'Datacat' }
    }
    if (!found) return null
    const stamp = DC_STAMP.exec(stored)
    const notes = `${found.raw.trimEnd()}\n${stamp[0].trim()}`
    await api(`/characters/${encodeURIComponent(c.id)}`, { method: 'PUT', body: { creator_notes: notes, extensions: { ...ext, datacat: { ...dc, rawNotes: true, rawNotesFrom: found.from } } } })
    return { notes, from: found.from }
  }

  async function dcImport(it) {
    const card = await dcJson(it.cardPath || `/characters/${it.id}/card`)
    if (!card || typeof card !== 'object') throw new Error('Datacat returned an empty card.')
    const data = card.data && typeof card.data === 'object' ? card.data : card
    const ext = data.extensions && typeof data.extensions === 'object' ? data.extensions : {}
    const raw = dcRawNotes(card)
    if (raw) data.creator_notes = raw
    data.extensions = { ...ext, datacat: { ...(ext.datacat && typeof ext.datacat === 'object' ? ext.datacat : {}), datacatCharacterId: it.id, importedAt: new Date().toISOString(), importedVia: 'Janitor Home', ...(raw ? { rawNotes: true } : {}) } }
    if (!data.name && !card.name) data.name = it.name
    const res = await api('/characters/import', { method: 'POST', body: card })
    const ch = (res && res.character) || res
    if (!ch || !ch.id) throw new Error('Lumiverse didn’t create a character from that card.')
    let avatarOk = true
    try { await uploadAvatar(ch.id, await dcAvatarFile(it.avatarPath || `/characters/${it.id}/avatar`, it.name)) } catch (e) {
      avatarOk = false
      console.warn('[Janitor Home] Datacat avatar failed', e)
    }
    return { ch, avatarOk }
  }

  // ───────────── JannyAI / Chub ─────────────
  function jannyFilter(f) {
    const parts = ['isLowQuality = false']
    if (f.sfw) parts.push('isNsfw = false')
    if (f.minTokens) parts.push(`totalToken >= ${Number(f.minTokens)}`)
    for (const t of f.include || []) if (Number(t.v)) parts.push(`tagIds = ${Number(t.v)}`)
    for (const t of f.exclude || []) if (Number(t.v)) parts.push(`NOT tagIds = ${Number(t.v)}`)
    return parts.join(' AND ')
  }

  async function searchJanny({ q, f, cursor, sort }) {
    const page = Number(cursor) || 1
    let s = JANNY_SORTS.find((x) => x.id === (sort || f.sort)) || JANNY_SORTS[0]
    if (s.id === 'relevance' && !q) s = JANNY_SORTS[0]
    const body = {
      queries: [{
        indexUid: 'janny-characters', q: q || '', filter: jannyFilter(f), sort: s.meili,
        hitsPerPage: PAGE_SIZE, page, attributesToCrop: ['description:60'], cropLength: 60,
      }],
    }
    let data
    try {
      data = await remoteJson(JANNY_SEARCH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prefs.jannyToken || JANNY_DEFAULT_TOKEN}` },
        body: JSON.stringify(body),
      })
    } catch (e) {
      if (e.http === 401 || e.http === 403 || /api key|invalid_api_key|missing_authorization/i.test(`${e.code || ''} ${e.message}`)) {
        const keyProblem = !e.challenged && (/api_key|authorization/i.test(String(e.code || '')) || /api key/i.test(e.message) || e.http === 401)
        throw Object.assign(new Error(e.challenged
          ? 'JannyAI’s firewall is turning searches away right now (403). Try again later, or use Datacat or Chub meanwhile.'
          : keyProblem
            ? `JannyAI rejected the search key (${e.http || 403}). JannyAI changes its public search key now and then — paste the current one below.`
            : `JannyAI refused the search (${e.http || 403}). Usually that means its public search key changed — paste the current one below.`), { jannyKey: !e.challenged, http: e.http })
      }
      throw e
    }
    const result = data && data.results && data.results[0]
    if (!result) throw new Error('JannyAI returned an unexpected response.')
    const total = Number(result.totalHits || 0)
    const items = (result.hits || []).filter((h) => h && h.id).map(jannyItem)
    return { items, total, hasMore: page * PAGE_SIZE < total, cursor: page + 1 }
  }

  function jannyItem(h) {
    return {
      source: 'janny', key: `janny:${h.id}`, id: String(h.id), name: h.name || 'Unnamed',
      img: h.avatar ? JANNY_IMG + h.avatar : '', creator: '',
      desc: snippet((h._formatted && h._formatted.description) || h.description || ''),
      fullDesc: h.description || '',
      tags: (h.tagIds || []).map((t) => JANNY_TAGS[t]).filter(Boolean).map(([n, e]) => ({ n, e })),
      tokens: h.totalToken, nsfw: !!h.isNsfw, created: h.createdAt || (h.createdAtStamp ? h.createdAtStamp * 1000 : 0),
      page: `https://jannyai.com/characters/${h.id}_character-${slugify(h.name)}`,
      importUrl: `https://jannyai.com/characters/${h.id}_character-${slugify(h.name)}`,
    }
  }

  // Is this JanitorAI character archived on JannyAI? (Both sites use the same IDs.)
  async function jannyFind(id, name) {
    const data = await remoteJson(JANNY_SEARCH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prefs.jannyToken || JANNY_DEFAULT_TOKEN}` },
      body: JSON.stringify({ queries: [{ indexUid: 'janny-characters', q: String(name || ''), hitsPerPage: 40, page: 1 }] }),
    })
    const hits = (data && data.results && data.results[0] && data.results[0].hits) || []
    const hit = hits.find((h) => h && String(h.id) === String(id))
    return hit ? jannyItem(hit) : null
  }

  async function searchChub({ q, f, cursor, sort, creator }) {
    const page = Number(cursor) || 1
    const u = new URL('/search', CHUB_API)
    const set = (k, v) => u.searchParams.set(k, String(v))
    set('search', q || ''); set('namespace', 'characters'); set('first', PAGE_SIZE); set('page', page)
    set('sort', sort || f.sort || 'default'); set('asc', 'false'); set('nsfw', !f.sfw); set('nsfl', !f.sfw)
    set('nsfw_only', 'false'); set('include_forks', 'true'); set('count', 'true')
    const inc = (f.include || []).map((t) => t.v).filter(Boolean)
    const exc = (f.exclude || []).map((t) => t.v).filter(Boolean)
    if (inc.length) set('tags', inc.join(','))
    if (exc.length) set('exclude_tags', exc.join(','))
    if (f.minTokens) set('min_tokens', f.minTokens)
    if (creator) set('username', creator.ref)
    const data = await remoteJson(u.toString())
    const payload = (data && data.data) || data || {}
    const nodes = Array.isArray(payload.nodes) ? payload.nodes : []
    const total = Number(payload.count || 0)
    const chubImg = (u) => { const a = absUrl(u); return /^https:\/\/([a-z0-9-]+\.)*(charhub\.io|chub\.ai|characterhub\.org)\//i.test(a) ? a : '' }
    const items = nodes.filter((n) => n && n.fullPath).map((n) => ({
      source: 'chub', key: `chub:${n.fullPath}`, id: n.fullPath, name: n.name || 'Unnamed',
      img: chubImg(n.avatar_url) || `${CHUB_AVATAR}${n.fullPath}/avatar.webp`,
      imgHi: chubImg(n.max_res_url) || `${CHUB_AVATAR}${n.fullPath}/chara_card_v2.png`,
      creator: String(n.fullPath).split('/')[0], creatorRef: String(n.fullPath).split('/')[0],
      desc: snippet(n.tagline || n.description || ''),
      fullDesc: [n.tagline, stripHtml(n.description || '').slice(0, 4000)].filter(Boolean).join('\n\n'),
      tags: (n.topics || []).slice(0, 16).map((t) => ({ n: t, e: TAG_EMOJI[String(t).toLowerCase()] || '' })),
      tokens: n.nTokens, chats: n.nChats, stars: n.starCount, nsfw: !!n.nsfw_image,
      created: n.createdAt,
      page: `https://chub.ai/characters/${n.fullPath}`,
      importUrl: `https://chub.ai/characters/${n.fullPath}`,
    }))
    return { items, total: total || null, hasMore: total ? page * PAGE_SIZE < total : nodes.length >= PAGE_SIZE, cursor: page + 1 }
  }

  // ───────────── JanitorAI ─────────────
  // Optional login: the server keeps the refresh token and hands us a short-lived access token.
  const jaAuth = { token: '', exp: 0, loggedIn: null, email: '', pending: null }
  function applyJaSession(r) {
    const was = jaAuth.loggedIn
    jaAuth.loggedIn = !!(r && r.loggedIn)
    jaAuth.email = (r && r.email) || ''
    jaAuth.token = (r && r.accessToken) || ''
    jaAuth.exp = Number(r && r.exp) || 0
    jaAuth.retryAt = r && r.transient ? Date.now() + 60000 : 0
    if (r && r.expired && was !== false) toast('info', 'Your JanitorAI login expired. Paste a fresh one in the Janitor Home drawer tab to see past the first page.')
    syncSettingsTab()
  }
  function jaToken(force) {
    if (!force && jaAuth.token && jaAuth.exp - Date.now() > 60000) return Promise.resolve(jaAuth.token)
    if (!force && jaAuth.loggedIn === false) return Promise.resolve('')
    // Sign-in service unreachable a moment ago: browse signed out for a minute before retrying.
    if (!force && jaAuth.loggedIn && !jaAuth.token && Date.now() < (jaAuth.retryAt || 0)) return Promise.resolve('')
    if (jaAuth.pending) return jaAuth.pending
    jaAuth.pending = (async () => {
      try { applyJaSession(await toBackend({ type: 'jh_ja', action: 'token', force: !!force }, 12000)) } catch {
        if (jaAuth.loggedIn == null) jaAuth.loggedIn = false // no server bridge: browse signed out
      } finally { jaAuth.pending = null }
      return jaAuth.token
    })()
    return jaAuth.pending
  }

  const jaPermMsg = (e) => (String(e && e.message).startsWith('PERMISSION') ? 'Grant Janitor Home the “CORS proxy” permission first.' : (e && e.message) || 'Something went wrong.')
  function jaSignedIn(r) {
    applyJaSession(r)
    jaDetails.clear()
    toast('success', `Signed in to JanitorAI${r.email ? ` as ${r.email}` : ''}`)
    if (prefs.source === 'janitor' && state.view === 'disc') refreshDiscover()
    try { localStorage.setItem(JA_PING_KEY, String(Date.now())) } catch { /* other tabs check when shown */ }
  }

  // ── Sign-in bookmark: the hand-off from janitorai.com ──
  const JA_ORIGINS = new Set(['https://janitorai.com', 'https://www.janitorai.com'])
  const JA_LINK_RE = /^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{24,60000}$/
  const JA_PING_KEY = 'janny_home:ja_signed_in'
  const jaLinksDone = new Set()
  async function jaLink(msg) {
    if (!JA_LINK_RE.test(msg) || jaLinksDone.has(msg)) return
    jaLinksDone.add(msg)
    try {
      const r = await toBackend({ type: 'jh_ja', action: 'link', msg }, 30000)
      // An old or reused link (say, reopened from the browser's history) is only worth a note.
      if (!r.loggedIn) { toast(r.stale ? 'info' : 'error', r.problem || 'That JanitorAI sign-in didn’t work.'); return }
      jaSignedIn(r)
    } catch (e) { toast('error', jaPermMsg(e)) }
  }
  const onJaMessage = (e) => {
    const data = e.data
    if (!JA_ORIGINS.has(e.origin) || !data || typeof data.jhJa !== 'string' || !JA_LINK_RE.test(data.jhJa)) return
    try { if (e.source) e.source.postMessage({ jhJaAck: String(data.n || '') }, e.origin) } catch { /* tab already gone */ }
    jaLink(data.jhJa)
  }
  // Another Lumiverse tab (or the app) may have signed in: pick that up.
  let jaCheckedAt = 0
  async function jaRecheck() {
    jaCheckedAt = Date.now()
    const was = jaAuth.loggedIn
    jaAuth.token = ''; jaAuth.exp = 0; jaAuth.loggedIn = null
    await jaToken()
    if (jaAuth.loggedIn && !was) {
      jaDetails.clear()
      if (prefs.source === 'janitor' && state.view === 'disc') refreshDiscover()
    }
  }
  const onJaStorage = (e) => { if (e.key === JA_PING_KEY) jaRecheck() }
  const onJaVisible = () => { if (document.visibilityState === 'visible' && jaAuth.loggedIn === false && Date.now() - jaCheckedAt > 5000) jaRecheck() }
  window.addEventListener('message', onJaMessage)
  window.addEventListener('storage', onJaStorage)
  document.addEventListener('visibilitychange', onJaVisible)
  cleanups.push(() => {
    window.removeEventListener('message', onJaMessage)
    window.removeEventListener('storage', onJaStorage)
    document.removeEventListener('visibilitychange', onJaVisible)
  })

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  // One JanitorAI API call. JanitorAI's firewall now turns most requests away unless they come
  // from a real browser on janitorai.com itself ("Access Restricted"), and its block page has no
  // CORS headers, so here all the browser sees is a failed request. So each read tries, in turn:
  // this browser, the Lumiverse server on the user's PC, then the PC helper's own JanitorAI window
  // (a real browser on janitorai.com). Whichever got through is tried first next time, for 6 hours.
  const JA_ROUTES = ['browser', 'server', 'helper']
  const JA_VIA_KEY = 'janny_home:ja_via'
  let jaVia = (() => {
    const v = readJSON(JA_VIA_KEY, null)
    return v && (v.via === 'server' || v.via === 'helper') && Date.now() - Number(v.at || 0) < 6 * 3600e3 ? v.via : 'browser'
  })()
  const setJaVia = (via) => {
    if (jaVia === via) return
    jaVia = via
    try { via === 'browser' ? localStorage.removeItem(JA_VIA_KEY) : localStorage.setItem(JA_VIA_KEY, JSON.stringify({ via, at: Date.now() })) } catch { /* private mode */ }
  }
  const JA_BLOCK_RE = /Access Restricted|blocked by our firewall|Just a moment|__cf_chl|cf-error-details|Attention Required|Verifying you are human/i
  // A block page rather than JanitorAI's own (JSON) answer. Cloudflare can send one with a 200.
  const jaBlockPage = (r, text) => !/^\s*[[{]/.test(text)
    && (r.status === 403 || r.status === 503 || (r.status === 200 && JA_BLOCK_RE.test(text.slice(0, 3000))))
  const JA_WHERE = { browser: 'this browser', server: 'your Lumiverse server (on your PC)', helper: 'the PC helper’s JanitorAI window' }
  const jaList = (xs) => xs.length === 1 ? xs[0] : xs.length === 2 ? `both ${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`
  const JA_HELPER_HINT = {
    missing: 'JanitorAI now only answers a real browser on its own site. Start the Janitor Home PC helper on the PC that runs Lumiverse and leave it open: Janitor Home will search through it. It’s in the Janitor Home drawer tab, under JanitorAI.',
    old: 'Your PC helper is too old to search JanitorAI. Download it again from the Janitor Home drawer tab (under JanitorAI), close the old one and start the new one.',
    check: 'JanitorAI wants to check the PC helper’s window first. Pass the check in the JanitorAI window on your PC, then try again.',
    starting: 'The PC helper is still opening JanitorAI. Try again in a moment.',
    other: 'Something else on the PC is using the PC helper’s address (port 4646). Close it, then start the helper again.',
  }

  async function jaFetch(path, { anon = false } = {}) {
    const url = `${JA_API}${path}`
    let blockedAt = [] // the routes shown a block page
    let blocked = null // the last block page, to tell what it was
    let helperNote = '' // why the PC helper couldn't help
    let helperProblem = ''
    let browserFailed = false // a failed request here is the block page, unreadable without CORS headers
    const fake = (status, body) => ({ res: { status, ok: status >= 200 && status < 300, headers: { get: () => null } }, text: String(body || '') })
    const viaBrowser = async (token) => {
      let res
      try {
        res = await fetch(url, { mode: 'cors', credentials: 'omit', headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } })
      } catch { return null }
      return { res, text: await res.text().catch(() => '') }
    }
    const viaBackend = async (token, fresh, via) => {
      for (let i = 0; ; i++) {
        let r
        try { r = await toBackend({ type: 'jh_jaget', path: `/hampter${path}`, auth: !!token, fresh: !!fresh, via }, 30000) } catch { return null }
        if (via === 'helper' && r.helper && r.helper !== 'ok') {
          // Opening its window, or passing JanitorAI's check by itself: give it a few seconds.
          if (r.helper === 'starting' && i < 3) { await sleep(2000); continue }
          helperNote = r.helper
          helperProblem = String(r.message || '')
          return null
        }
        if (r.error || !r.status) return null
        return fake(r.status, r.body)
      }
    }
    const call = async (token, fresh) => {
      blockedAt = []; blocked = null; helperNote = ''; helperProblem = ''; browserFailed = false
      const order = [jaVia, ...JA_ROUTES.filter((x) => x !== jaVia)]
      for (const via of order) {
        const out = via === 'browser' ? await viaBrowser(token) : await viaBackend(token, fresh, via)
        if (!out) { if (via === 'browser') browserFailed = true; continue }
        if (jaBlockPage(out.res, out.text)) { blockedAt.push(via); blocked = out; continue }
        if (out.res.ok) setJaVia(via)
        return out
      }
      return null
    }
    // Every way was turned away or unreachable: say who, why, and what to do.
    const giveUp = () => {
      const hint = JA_HELPER_HINT[helperNote] || (helperNote === 'error' && helperProblem ? `The PC helper hit a problem: ${helperProblem}` : '')
      if (!blocked) {
        throw Object.assign(new Error(hint
          ? `Couldn’t reach JanitorAI from this browser or from your Lumiverse server. ${hint}`
          : 'Couldn’t reach JanitorAI from this browser, your Lumiverse server or the PC helper. It may be in its waiting room or checking traffic. Try again in a minute.'), { network: true })
      }
      const head = blocked.text.slice(0, 3000)
      const where = jaList(JA_ROUTES.filter((x) => blockedAt.includes(x) || (x === 'browser' && browserFailed)).map((x) => JA_WHERE[x]))
      const title = ((head.match(/<title[^>]*>([^<]{1,80})</i) || [])[1] || '').trim()
      const helperBlocked = blockedAt.includes('helper')
      const why = /Waiting Room/i.test(head) ? 'JanitorAI is in its waiting room (busy or under maintenance). Try again in a few minutes.'
        : /Access Restricted|blocked by our firewall/i.test(head)
          ? `JanitorAI’s firewall blocked ${where}.${helperBlocked ? ' It blocks VPNs and some networks: if a VPN is on, on the PC or your router, try with it off. Otherwise try again later.' : ''}`
          : /Just a moment|__cf_chl|cf-error-details|Attention Required|Verifying you are human/i.test(head)
            ? `JanitorAI’s Cloudflare check turned away ${where}.${helperBlocked ? ' Try again in a minute.' : ''}`
            : `JanitorAI turned away ${where} (HTTP ${blocked.res.status}${title ? `: “${title}”` : ''}).`
      throw Object.assign(new Error(hint ? `${why} ${hint}` : why), { http: blocked.res.status, signedIn: !!token })
    }
    let token = anon ? '' : await jaToken()
    let out = await call(token)
    if (!out) giveUp()
    let { res, text } = out
    if (res.status === 401 && token) {
      token = await jaToken(true)
      out = await call(token, true)
      if (!out) giveUp()
      ;({ res, text } = out)
    }
    if (res.status === 429) {
      const wait = Math.min(8000, (Number(res.headers.get('retry-after')) || 2) * 1000)
      await sleep(wait)
      out = await call(token)
      if (!out) giveUp()
      ;({ res, text } = out)
    }
    const head = text.slice(0, 3000)
    const waiting = /Waiting Room/i.test(head)
    if (!res.ok) {
      let data = null
      try { data = JSON.parse(text) } catch { /* html */ }
      const title = ((head.match(/<title[^>]*>([^<]{1,80})</i) || [])[1] || '').trim()
      const said = data && [data.message, data.error, data.detail].find((x) => typeof x === 'string' && x.trim())
      const msg = res.status === 401
        ? (token ? 'Your JanitorAI login expired. Paste a fresh one in the Janitor Home drawer tab.' : 'JanitorAI only shows this to signed-in visitors. Add your JanitorAI login in the Janitor Home drawer tab.')
        : res.status === 404 ? 'That isn’t on JanitorAI anymore.'
          : res.status === 429 ? 'JanitorAI is rate limiting. Give it a moment, then try again.'
            : waiting ? 'JanitorAI is in its waiting room (busy or under maintenance). Try again in a few minutes.'
              : said ? `JanitorAI said: “${said.slice(0, 200)}” (HTTP ${res.status})`
                : `JanitorAI error (HTTP ${res.status}${title ? `: “${title}”` : ''})`
      throw Object.assign(new Error(String(msg)), { http: res.status, signedIn: !!token })
    }
    if (!text) return null
    try { return JSON.parse(text) } catch {
      throw new Error(waiting ? 'JanitorAI is in its waiting room (busy or under maintenance). Try again in a few minutes.' : 'JanitorAI sent something unexpected.')
    }
  }

  // Official tags: id ↔ name, from JanitorAI's catalogue plus the tags seen on results.
  const jaTagStore = readJSON(JA_TAGS_KEY, {})
  const jaTags = new Map()
  for (const t of Array.isArray(jaTagStore.list) ? jaTagStore.list : []) if (t && t.v && t.n) jaTags.set(normTag(t.n), t)
  let jaTagsLoad = null
  const jaTagsFresh = () => !!(jaTagStore.at && Date.now() - jaTagStore.at < 7 * 86400e3)
  function ensureJaTags() {
    if (jaTagsFresh() && jaTags.size) return Promise.resolve(jaTags)
    if (jaTagsLoad) return jaTagsLoad
    jaTagsLoad = (async () => {
      try {
        const data = await jaFetch('/tags', { anon: true })
        const list = (Array.isArray(data) ? data : (data && data.data) || [])
          .filter((t) => t && t.name && Number.isFinite(Number(t.id)))
          .map((t) => ({ v: String(t.id), ...jaTagParts(t.name) }))
          .filter((t) => t.n)
        if (list.length) {
          for (const t of list) jaTags.set(normTag(t.n), t)
          jaTagStore.at = Date.now()
          jaTagStore.list = list
          writeJSON(JA_TAGS_KEY, jaTagStore)
        }
      } catch { /* filters fall back to the tags seen on results */ }
      jaTagsLoad = null
      return jaTags
    })()
    return jaTagsLoad
  }

  function jaItem(h) {
    if (!h || typeof h !== 'object') return null
    const id = String(h.id || h.character_id || '').trim()
    if (!/^[A-Za-z0-9-]{6,64}$/.test(id)) return null
    const name = decodeEntities(h.name || h.chat_name || '').trim() || 'Unnamed'
    const uniq = new Map()
    for (const t of Array.isArray(h.tags) ? h.tags : []) {
      const { n, e } = jaTagParts(typeof t === 'string' ? t : t && t.name)
      const k = normTag(n)
      if (!k || uniq.has(k)) continue
      uniq.set(k, { n, e })
      if (t && typeof t === 'object' && Number.isFinite(Number(t.id)) && !jaTags.has(k)) jaTags.set(k, { v: String(t.id), n, e })
    }
    for (const t of Array.isArray(h.custom_tags) ? h.custom_tags : []) {
      const n = decodeEntities(typeof t === 'string' ? t : t && t.name).replace(/^#+/, '').trim()
      const k = normTag(n)
      if (k && !uniq.has(k)) uniq.set(k, { n, e: '', c: true })
    }
    const notes = decodeEntities(h.description || '')
    const stats = h.stats && typeof h.stats === 'object' ? h.stats : {}
    return {
      source: 'janitor', key: `janitor:${id}`, id, name,
      img: jaAvatar(h.avatar, 480),
      creator: decodeEntities(h.creator_name || '').trim(), creatorRef: String(h.creator_id || '').trim(),
      desc: snippet(notes), fullDesc: notes,
      tags: [...uniq.values()].slice(0, 24),
      chats: num(stats.chat), msgs: num(stats.message),
      tokens: num(h.total_tokens || (h.token_counts && h.token_counts.total_tokens)),
      nsfw: !!h.is_nsfw,
      created: h.created_at || h.first_published_at || '',
      page: `${JA_SITE}/characters/${id}_character-${slugify(name)}`,
    }
  }

  // Signed out, JanitorAI stops after page 1. The Hunt then digs through the other sorts.
  const JA_DIG = ['popular', 'trending24', 'trending', 'hidden_gems', 'newcomer', 'latest', 'random']

  // The popular # tags JanitorAI reports with a search, offered in the tag row.
  function harvestTopTags(list) {
    const book = tagSeen.janitor || (tagSeen.janitor = {})
    let n = 0
    for (const t of Array.isArray(list) ? list.slice(0, 40) : []) {
      const name = decodeEntities(typeof t === 'string' ? t : t && t.name).replace(/^#+/, '').trim()
      const k = normTag(name)
      if (!k || k.length > 40) continue
      const row = book[k] || (book[k] = [name, 0, 1])
      row[1] += 3
      row[2] = 1
      n++
    }
    if (n) { clearTimeout(tagSaveTimer); tagSaveTimer = setTimeout(() => writeJSON(TAGSEEN_KEY, tagSeen), 1500) }
  }

  // How much of JanitorAI's newer search to use. 0: as its site asks (special_mode with a sort
  // for Trending, Hidden gems and Newcomers; count_mode; its popular # tags). 1: special_mode
  // alone, nothing extra. 2: the search from before (Trending as a sort of its own, # tags
  // sifted here). If JanitorAI turns one down, the next is tried; what works is kept for a day.
  const JA_WAY_KEY = 'janny_home:ja_special_way'
  const JA_OLD_SORTS = new Set(['trending24', 'trending'])
  const jaWaySaved = readJSON(JA_WAY_KEY, {})
  const jaWayFresh = Date.now() - (Number(jaWaySaved.at) || 0) < 86400e3
  const clampWay = (n) => Math.min(2, Math.max(0, Number(n) || 0))
  // Learnt separately: plain sorts (1: no extras, # tags still sent) and the special lists.
  const jaWay = jaWayFresh ? { plain: clampWay(jaWaySaved.plain), special: clampWay(jaWaySaved.special) } : { plain: 0, special: 0 }

  async function searchJanitor({ q, f, cursor, sort, creator, deep }) {
    const [rot, page] = /^\d+:\d+$/.test(String(cursor || '')) ? String(cursor).split(':').map(Number) : [0, Number(cursor) || 1]
    let base = sort || f.sort || SOURCES.janitor.defSort
    if (!JA_SORTS.some((x) => x.id === base)) base = SOURCES.janitor.defSort
    if (q && !sort && base === SOURCES.janitor.defSort) base = 'relevance'
    if (base === 'relevance' && !q) base = SOURCES.janitor.defSort
    if (creator) base = 'latest'
    const order = [base, ...JA_DIG.filter((x) => x !== base)]
    const s = order[rot]
    if (!s) return { items: [], hasMore: false, cursor: null }
    const special = JA_SPECIAL.has(s)
    const hashTags = (f.include || []).filter((t) => t.c && String(t.n || '').trim())
    const build = (way) => {
      const p = new URLSearchParams({ page: String(page) })
      if (!special) p.set('sort', s)
      else if (way === 0) { p.set('sort', 'popular'); p.set('special_mode', s) }
      else if (way === 1) p.set('special_mode', s)
      else p.set('sort', s)
      p.set('mode', f.sfw ? 'sfw' : 'all')
      if (q) p.set('search', q)
      for (const t of f.include || []) if (!t.c && Number(t.v) > 0) p.append('tag_id[]', String(Number(t.v)))
      for (const t of f.exclude || []) if (!t.c && Number(t.v) > 0) p.append('excluded_tag_id[]', String(Number(t.v)))
      // # tags go by their text
      if (way < 2) for (const t of hashTags) p.append('custom_tags[]', String(t.n).trim())
      if (creator) p.append('user_id[]', creator.ref)
      if (way === 0) {
        p.set('count_mode', 'bounded')
        if (page === 1 && !creator) p.set('include_top_custom_tags', 'true')
      }
      return p
    }
    // Only JanitorAI saying no (400: it doesn't know an option) steps back; a failed connection doesn't.
    const refused = (e) => !!(e && (e.http === 400 || e.http === 422))
    let data
    const kind = special ? 'special' : 'plain'
    let way = !special || JA_OLD_SORTS.has(s) ? jaWay[kind] : Math.min(jaWay.special, 1)
    let firstErr = null
    for (;;) {
      if (special && way === 2 && !JA_OLD_SORTS.has(s)) {
        // Hidden gems and Newcomers only exist as special_mode.
        if (deep && !creator && rot + 1 < order.length) return searchJanitor({ q, f, sort, creator, deep, cursor: `${rot + 1}:1` })
        if (firstErr && !refused(firstErr)) throw firstErr
        const label = (JA_SORTS.find((x) => x.id === s) || {}).label || s
        throw new Error(`JanitorAI wouldn’t give Janitor Home its ${label} list. Try Trending or Popular.`)
      }
      try {
        data = await jaFetch(`/characters?${build(way)}`)
        // A plain search without # tags never tried sending them, so it only learns "no extras".
        const learnt = !special && way === 2 && !hashTags.length ? 1 : way
        if (learnt > jaWay[kind]) { jaWay[kind] = learnt; writeJSON(JA_WAY_KEY, { ...jaWay, at: Date.now() }) }
        break
      } catch (e) {
        if (e.http === 401 && page > 1 && !e.signedIn) {
          if (deep && !creator && rot + 1 < order.length) return searchJanitor({ q, f, sort, creator, deep, cursor: `${rot + 1}:1` })
          return { items: [], hasMore: false, cursor: null, gated: true }
        }
        if (way >= 2 || !refused(e)) throw firstErr || e
        if (!firstErr) firstErr = e
        // A plain sort differs only in the extras and the # tags.
        way = special ? way + 1 : way === 0 && hashTags.length ? 1 : 2
      }
    }
    const rows = Array.isArray(data && data.data) ? data.data : []
    let items = rows.map(jaItem).filter(Boolean)
    if (way === 2 && hashTags.length) {
      // # tags weren't sent: keep the bots that carry them.
      const need = hashTags.map((t) => normTag(t.n))
      items = items.filter((it) => { const have = new Set(it.tags.map((t) => normTag(t.n))); return need.every((k) => have.has(k)) })
    }
    if (data && data.top_custom_tags) harvestTopTags(data.top_custom_tags)
    const total = Number(data && data.total) || 0
    // "gte": JanitorAI stopped counting (at 10,000), so the total is only a floor.
    const atLeast = !!(data && data.total_relation === 'gte')
    const size = Number(data && data.size) || JA_PAGE
    const more = total && !atLeast ? page * size < total : rows.length >= size
    // Sifted here, JanitorAI's count no longer applies.
    const counted = total && !(way === 2 && hashTags.length)
    return { items, total: counted ? total : null, totalPlus: atLeast, hasMore: more, cursor: `${rot}:${page + 1}` }
  }

  // Full character (definition, greetings, lorebook stubs). Shared by the sheet and imports.
  const jaDetails = new Map()
  function jaDetail(id) {
    const hit = jaDetails.get(id)
    if (hit && Date.now() - hit.at < 10 * 60e3) return hit.p
    const p = jaFetch(`/characters/${encodeURIComponent(id)}`).then((d) => {
      if (!d || typeof d !== 'object' || (!d.id && !d.name && !d.chat_name)) throw new Error('JanitorAI sent an empty character.')
      return d
    })
    jaDetails.set(id, { at: Date.now(), p })
    p.catch(() => { if (jaDetails.get(id) && jaDetails.get(id).p === p) jaDetails.delete(id) })
    if (jaDetails.size > 60) jaDetails.delete(jaDetails.keys().next().value)
    return p
  }
  const jaHasDefinition = (d) => !!(d && String(d.personality || '').trim())

  // Public lorebooks arrive as stubs; each one's entries sit behind its own request.
  async function jaLorebook(d) {
    const scripts = Array.isArray(d && d.scripts) ? d.scripts : []
    const entries = []
    let first = null
    for (const sc of scripts) {
      if (!sc || sc.type !== 'lorebook' || !sc.is_public) continue
      let body = typeof sc.script === 'string' ? sc.script : ''
      let settings = sc.settings
      if (!body && sc.is_code_public !== false) {
        const fromPath = typeof sc.api_path === 'string' && /^\/hampter\/script\/[A-Za-z0-9-]{8,64}$/.test(sc.api_path) ? sc.api_path.slice(16) : ''
        const sid = fromPath || (/^[A-Za-z0-9-]{8,64}$/.test(String(sc.id || '')) ? String(sc.id) : '')
        if (sid) {
          try {
            const full = await jaFetch(`/script/${encodeURIComponent(sid)}`, { anon: true })
            if (full && typeof full.script === 'string') body = full.script
            if (!settings && full) settings = full.settings
          } catch { /* one locked lorebook shouldn't sink the import */ }
        }
      }
      let list
      try { list = JSON.parse(body) } catch { continue }
      if (!Array.isArray(list)) continue
      if (!first) first = { sc, settings }
      for (const e of list) {
        if (!e || typeof e !== 'object') continue
        const keys = Array.isArray(e.key) ? e.key.map(String) : e.keysRaw ? String(e.keysRaw).split(/,\s*/).filter(Boolean) : []
        entries.push({
          keys, secondary_keys: [], content: String(e.content || ''), extensions: {},
          enabled: e.enabled !== false,
          insertion_order: typeof e.insertion_order === 'number' ? e.insertion_order : (Number(e.priority) || 100),
          case_sensitive: false, name: String(e.name || ''), priority: typeof e.priority === 'number' ? e.priority : 10,
          id: entries.length, comment: String(e.name || ''), selective: false, constant: e.constant === true, position: 'before_char',
        })
      }
    }
    if (!entries.length) return null
    let depth = 4
    try { const st = typeof first.settings === 'string' ? JSON.parse(first.settings) : first.settings; if (st && typeof st.depth === 'number') depth = st.depth } catch { /* default */ }
    return { name: decodeEntities(first.sc.title || first.sc.name || 'Lorebook'), description: decodeEntities(first.sc.description || ''), scan_depth: depth, token_budget: 0, recursive_scanning: false, extensions: {}, entries }
  }

  // JanitorAI's names are off by one: `personality` is the definition, `description` the creator notes.
  function jaCard(d, lorebook) {
    const greet = []
    const push = (g) => {
      const t = String((typeof g === 'string' ? g : g && (g.first_message || g.message)) || '').trim()
      if (t && /[\p{L}\p{N}]/u.test(t) && !greet.includes(t)) greet.push(t)
    }
    push(d.first_message)
    for (const g of Array.isArray(d.first_messages) ? d.first_messages : []) push(g)
    const tags = [
      ...(Array.isArray(d.tags) ? d.tags : []).map((t) => jaTagParts(typeof t === 'string' ? t : t && t.name).n),
      ...(Array.isArray(d.custom_tags) ? d.custom_tags : []).map((t) => decodeEntities(typeof t === 'string' ? t : t && t.name).replace(/^#+/, '')),
    ].map((t) => String(t || '').trim()).filter(Boolean)
    const creator = decodeEntities(d.creator_name || '').trim()
    return {
      spec: 'chara_card_v2', spec_version: '2.0',
      data: {
        name: decodeEntities(d.chat_name || d.name || '').trim() || 'Unnamed',
        description: String(d.personality || ''),
        personality: '',
        scenario: String(d.scenario || ''),
        first_mes: greet[0] || '',
        mes_example: String(d.example_dialogs || ''),
        creator_notes: decodeEntities(d.description || ''),
        system_prompt: '', post_history_instructions: '',
        alternate_greetings: greet.slice(1),
        tags: [...new Set(tags)],
        creator, character_version: '1.0',
        extensions: { janitorai: { id: String(d.id || ''), creatorId: d.creator_id || null, creatorName: creator || null, importedAt: new Date().toISOString(), importedVia: 'Janitor Home' } },
        ...(lorebook ? { character_book: lorebook } : {}),
      },
    }
  }

  // Avatar bytes: from the browser if the image host allows it, else through the server.
  async function imageFile(urls, name) {
    const toFile = (bytes, type) => {
      const t = String(type || 'image/webp').split(';')[0].trim().toLowerCase()
      if (!t.startsWith('image/') || !bytes || !bytes.length) return null
      const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/avif': 'avif' }[t] || 'webp'
      return new File([bytes], `${slugify(name)}.${ext}`, { type: t })
    }
    const list = [...new Set(urls.filter(Boolean))]
    for (const u of list) {
      try {
        const res = await fetch(u, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
        if (!res.ok) continue
        const f = toFile(new Uint8Array(await res.arrayBuffer()), res.headers.get('content-type'))
        if (f) return f
      } catch { /* blocked by CORS: try the server */ }
    }
    for (const u of list) {
      try {
        const r = await toBackend({ type: 'jh_img', url: u }, 30000)
        if (!(r.status >= 200 && r.status < 300)) continue
        const bytes = r.encoding === 'base64' || typeof r.body === 'string' ? b64ToBytes(r.body) : new Uint8Array(r.body || [])
        const f = toFile(bytes, r.contentType)
        if (f) return f
      } catch { /* next */ }
    }
    throw new Error('Couldn’t download the picture.')
  }

  async function jaImportDetail(d, it, extra = null) {
    const lore = await jaLorebook(d).catch(() => null)
    const card = jaCard(d, lore)
    if (extra) Object.assign(card.data.extensions.janitorai, extra)
    const res = await api('/characters/import', { method: 'POST', body: card })
    const ch = (res && res.character) || res
    if (!ch || !ch.id) throw new Error('Lumiverse didn’t create a character from that card.')
    const av = String(d.raw_avatar || d.avatar || '').trim()
    const urls = av && !/^https?:/i.test(av) ? [jaAvatar(av), `${JA_IMG_CDN}${av.split('/').map(encodeURIComponent).join('/')}`] : [jaAvatar(av)]
    if (d.avatar && d.avatar !== av) urls.push(jaAvatar(d.avatar))
    if (it && it.source === 'janny' && it.img) urls.push(it.img)
    let avatarOk = true
    try { await uploadAvatar(ch.id, await imageFile(urls, card.data.name)) } catch (e) {
      avatarOk = false
      console.warn('[Janitor Home] JanitorAI avatar failed', e)
    }
    return { ch, avatarOk, lore: !!lore }
  }

  // ───────────── JAR, on the user's PC ─────────────
  // JAR (Janitor AI Ripper) is a separate app. Run on the PC that runs Lumiverse, it can read a
  // hidden definition: it opens a short chat with the bot on the user's JanitorAI account, reads
  // the prompt JanitorAI builds, then deletes the chat. The server bridge does the talking.
  const jarRecs = readJSON(JAR_RECS_KEY, {})
  const jarState = { at: 0, ok: null, version: '', problem: '' }
  const jarCall = (op, extra = {}, timeoutMs = 20000) => toBackend({ type: 'jh_jar', op, base: prefs.jarUrl || JAR_DEFAULT, ...extra }, timeoutMs)
  async function jarAvailable(force = false) {
    if (!force && jarState.ok != null && Date.now() - jarState.at < 60e3) return jarState.ok
    try {
      const r = await jarCall('version', {}, 15000)
      Object.assign(jarState, { ok: true, version: r.version || '', problem: '' })
    } catch (e) { Object.assign(jarState, { ok: false, version: '', problem: e.message }) }
    jarState.at = Date.now()
    return jarState.ok
  }
  const JAI_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const jarCan = (it, d) => JAI_UUID.test(String(it.id)) && !(d && d.allow_proxy === false)
  const jarComplete = (c) => !!(c && ['janitor', 'reconstructed'].includes(c.definitionSource) && String(c.description || '').trim())
  const jarNoProxy = () => new Error('The creator turned off proxy use for this bot, so JAR can’t read what it hides.')

  // JanitorAI lorebooks it won't hand out: private ones, and public ones with their text hidden.
  const closedBooks = (d) => (Array.isArray(d && d.scripts) ? d.scripts : [])
    .filter((sc) => sc && (sc.type === 'lorebook' || sc.type === 'advanced') && (sc.is_public === false || sc.is_code_public === false))
    .map((sc) => decodeEntities(String(sc.title || sc.name || '')).trim() || 'Untitled lorebook')
  const booksPhrase = (n) => (n === 1 ? 'the closed lorebook' : `${n} closed lorebooks`)
  const entriesPhrase = (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`
  // The JanitorAI ID behind an installed bot, whichever way it was imported.
  const jaiIdOf = (c) => {
    const ext = (c && c.extensions) || {}
    const dc = ext.datacat && typeof ext.datacat === 'object' ? ext.datacat : null
    const cands = [ext.janitorai && ext.janitorai.id, ext.jannyai && ext.jannyai.id, dc && (dc.sourceKind || 'janitor') === 'janitor' && dc.datacatCharacterId]
    return cands.map((v) => String(v || '')).find((v) => JAI_UUID.test(v)) || ''
  }

  // An installed bot whose notes were written for JanitorAI's page.
  const fromJai = (c) => {
    const ext = (c && c.extensions) || {}
    return !!(jaiIdOf(c) || (ext.datacat && typeof ext.datacat === 'object' && (ext.datacat.sourceKind || 'janitor') === 'janitor'))
  }

  // JAR's record for a bot: the one from an earlier try (a finished read is reused, an
  // unfinished one carries on), or a fresh lookup.
  async function jarRecordFor(id, step) {
    let rec = null
    if (jarRecs[id]) rec = await jarCall('record', { recId: jarRecs[id] }).then((r) => r.record).catch(() => null)
    if (!rec || !rec.id) {
      step('JAR is opening the bot on JanitorAI…')
      rec = (await jarCall('inspect', { charId: id }, 4 * 60e3)).record
      if (rec && rec.id) { jarRecs[id] = rec.id; writeJSON(JAR_RECS_KEY, jarRecs) }
    }
    return rec
  }
  // JAR's chat with the bot: the prompt JanitorAI builds holds the hidden definition and
  // whatever closed lorebook entries the chat brought up.
  async function jarChat(rec, step, what) {
    if (rec.character && rec.character.definitionSource === 'partial') throw jarNoProxy()
    step(what)
    const got = (await jarCall('capture', { recId: rec.id }, 7 * 60e3)).record
    if (got.partial || (got.character && got.character.definitionSource === 'partial')) throw jarNoProxy()
    return { ...rec, ...got, captured: true, meta: got.meta || rec.meta }
  }
  async function jarBooks(rec, n, step) {
    step(`JAR’s AI is rebuilding ${booksPhrase(n)}…`)
    return (await jarCall('lorebook', { recId: rec.id }, 7 * 60e3)).worldInfo
  }

  // The rebuilt entries become their own Lumiverse lorebook, attached to the bot.
  async function attachClosedBooks(localId, name, world, d, jid) {
    const entries = world && world.entries && typeof world.entries === 'object' ? world.entries : {}
    const n = Object.keys(entries).length
    if (!n) throw new Error('JAR’s AI sent back an empty lorebook.')
    const titles = closedBooks(d)
    const made = await api('/world-books/import', {
      method: 'POST',
      body: { name: `${name} — closed lorebooks`, description: `Rebuilt by JAR from the entries JanitorAI showed it${titles.length ? ` (${titles.join(', ')})` : ''}. Keywords are the AI's best guess.`, entries },
    })
    const wb = made && (made.world_book || made.worldBook)
    if (!wb || !wb.id) throw new Error('Lumiverse didn’t create the lorebook.')
    const c = await api(`/characters/${encodeURIComponent(localId)}`)
    const ext = (c && c.extensions) || {}
    const ids = Array.isArray(ext.world_book_ids) ? ext.world_book_ids.filter((x) => typeof x === 'string' && x) : typeof ext.world_book_id === 'string' && ext.world_book_id ? [ext.world_book_id] : []
    const jai = ext.janitorai && typeof ext.janitorai === 'object' ? ext.janitorai : {}
    const next = {
      ...ext,
      world_book_ids: [...ids, wb.id],
      janitorai: { ...jai, id: jai.id || jid, closedBooks: { worldBookId: wb.id, entries: n, books: titles, at: new Date().toISOString() } },
    }
    delete next.world_book_id
    await api(`/characters/${encodeURIComponent(localId)}`, { method: 'PUT', body: { extensions: next } })
    return n
  }
  // Already done for this bot (and the lorebook is still there)?
  async function booksAdded(c) {
    const cb = c && c.extensions && c.extensions.janitorai && c.extensions.janitorai.closedBooks
    if (!cb || !cb.worldBookId) return false
    try { await api(`/world-books/${encodeURIComponent(cb.worldBookId)}`); return true } catch { return false }
  }

  // Import through JAR: a hidden definition, closed lorebooks, or both.
  async function jarImport(it, d, step = () => {}) {
    const needDef = !jaHasDefinition(d)
    const books = closedBooks(d).length
    let rec = await jarRecordFor(it.id, step)
    if ((needDef && !jarComplete(rec.character)) || (books && !rec.captured)) {
      rec = await jarChat(rec, step, needDef ? 'JAR is reading the hidden definition…' : `JAR is reading ${booksPhrase(books)}…`)
    }
    let card = d
    let extra = null
    if (needDef) {
      const c = rec.character
      if (!jarComplete(c)) throw new Error('JAR finished, but it didn’t send back a definition.')
      const base = d || rec.meta || {}
      const greetings = [c.firstMessage, ...(Array.isArray(c.alternateGreetings) ? c.alternateGreetings : [])].filter((g) => typeof g === 'string' && g.trim())
      card = {
        ...base,
        id: it.id,
        name: base.name || c.name || it.name,
        personality: String(c.description || ''),
        scenario: String(c.scenario || base.scenario || ''),
        example_dialogs: String(c.exampleMessages || ''),
        ...(greetings.length ? { first_message: '', first_messages: greetings } : {}),
      }
      extra = { definitionFrom: c.definitionSource === 'janitor' ? 'JanitorAI' : 'JAR' }
    }
    // A lorebook that won't rebuild shouldn't cost the bot itself.
    let world = null
    let bookErr = null
    if (books) { try { world = await jarBooks(rec, books, step) } catch (e) { bookErr = e } }
    step('Importing…')
    const res = await jaImportDetail(card, it, extra)
    if (world) {
      step('Adding the closed lorebooks…')
      try { res.books = await attachClosedBooks(res.ch.id, res.ch.name || decodeEntities(card.chat_name || card.name || it.name), world, d, it.id) } catch (e) { bookErr = e }
    }
    if (bookErr) res.bookErr = bookErr
    return res
  }

  // Closed lorebooks for a bot that's already installed.
  async function jarAddBooks(jid, d, localId, name, step = () => {}) {
    let rec = await jarRecordFor(jid, step)
    const n = closedBooks(d).length
    if (!rec.captured) rec = await jarChat(rec, step, `JAR is reading ${booksPhrase(n)}…`)
    const world = await jarBooks(rec, n, step)
    step('Adding them to the bot…')
    return attachClosedBooks(localId, name, world, d, jid)
  }

  // A button's label, with a running clock once a step takes a while.
  function ticker(btn, first) {
    const t0 = Date.now()
    let label = first
    const tick = () => {
      const sec = Math.round((Date.now() - t0) / 1000)
      btn.textContent = sec >= 5 ? `${label} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : label
    }
    tick()
    const timer = setInterval(tick, 1000)
    return { step: (t) => { label = t; tick() }, stop: () => clearInterval(timer) }
  }

  // "Add closed lorebooks" on a sheet, for an installed bot.
  function booksButton(box, o) {
    const titles = closedBooks(o.d)
    const n = titles.length
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'jh-btn gold'
    btn.dataset.a = 'jar-books'
    const label = `📚 Add ${n === 1 ? 'its closed lorebook' : `its ${n} closed lorebooks`} with JAR`
    btn.textContent = label
    const note = document.createElement('p')
    note.className = 'jh-d-hint'
    note.textContent = `${titles.map((t) => `“${t}”`).join(', ')}. JAR reads them from a short chat with the bot on your JanitorAI account (deleted afterwards), and its AI rebuilds the entries. It can only recover the entries that chat brings up.`
    box.append(btn, note)
    btn.addEventListener('click', async () => {
      btn.disabled = true
      const t = ticker(btn, 'Starting JAR…')
      try {
        const got = await jarAddBooks(o.jid, o.d, o.localId, o.name, t.step)
        t.stop()
        btn.textContent = `📚 Closed lorebooks added (${entriesPhrase(got)})`
        note.textContent = `They’re a lorebook of their own, “${o.name} — closed lorebooks”, attached to the bot.`
        toast('success', `Added ${entriesPhrase(got)} from ${o.name}’s closed lorebooks`)
      } catch (e) {
        t.stop()
        btn.disabled = false
        btn.textContent = '📚 Try the closed lorebooks again'
        note.textContent = e.message
        toast('error', `Closed lorebooks: ${e.message}`)
      }
    })
    return btn
  }
  async function offerBooks(box, c, isLive, jid = jaiIdOf(c)) {
    // JAR first: without it running, JanitorAI isn't asked anything.
    if (!jid || !await jarAvailable() || !isLive() || await booksAdded(c)) return
    const d = await jaDetail(jid).catch(() => null)
    if (!d || !closedBooks(d).length || !jarCan({ id: jid }, d) || !isLive() || box.querySelector('[data-a="jar-books"]')) return
    booksButton(box, { jid, d, localId: c.id, name: c.name || decodeEntities(d.chat_name || d.name || '') })
  }

  // Lumiverse's own "Import from URL" (runs on the server).
  async function urlImport(url) {
    const res = await api('/characters/import-url', { method: 'POST', body: { url } })
    const ch = (res && res.character) || res
    if (!ch || !ch.id) throw new Error('Import returned no character')
    return { ch, avatarOk: true }
  }

  // ── A card file the user downloaded themselves (JannyAI's Download button, past its Cloudflare check) ──
  // PNG with a "chara" (V2) or "ccv3" text chunk, or the card as plain JSON.
  async function readCardFile(file) {
    if (!file || !file.size) throw new Error('That file is empty.')
    if (file.size > 40 * 1024 * 1024) throw new Error('That file is too big to be a character card.')
    const bytes = new Uint8Array(await file.arrayBuffer())
    const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    const notCard = 'That file isn’t a character card. Pick the PNG that JannyAI’s Download button saved.'
    let text = ''
    if (isPng) {
      const latin = new TextDecoder('latin1')
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      const found = {}
      for (let i = 8; i + 12 <= bytes.length;) {
        const len = view.getUint32(i)
        const type = latin.decode(bytes.subarray(i + 4, i + 8))
        const start = i + 8
        const end = start + len
        if (end + 4 > bytes.length) break
        if (type === 'tEXt' || type === 'iTXt') {
          const body = bytes.subarray(start, end)
          const z = body.indexOf(0)
          const key = z > 0 ? latin.decode(body.subarray(0, z)).toLowerCase() : ''
          if (key === 'chara' || key === 'ccv3') {
            if (type === 'tEXt') found[key] = latin.decode(body.subarray(z + 1))
            else if (body[z + 1] === 0) { // uncompressed iTXt: skip the language tag and translated keyword
              const a = body.indexOf(0, z + 3)
              const b = a < 0 ? -1 : body.indexOf(0, a + 1)
              if (b >= 0) found[key] = new TextDecoder().decode(body.subarray(b + 1))
            }
          }
        }
        if (type === 'IEND') break
        i = end + 4
      }
      // "chara" is the V2 copy every importer reads; "ccv3" only when it's the sole one.
      const b64 = (found.chara || found.ccv3 || '').trim()
      if (!b64) throw new Error('That picture has no character card inside. Pick the PNG that JannyAI’s Download button saved.')
      try { text = new TextDecoder().decode(b64ToBytes(b64)) } catch { throw new Error('The card inside that picture is damaged.') }
    } else {
      text = new TextDecoder().decode(bytes)
    }
    let raw
    try { raw = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { throw new Error(isPng ? 'The card inside that picture is damaged.' : notCard) }
    const card = normalizeCard(raw)
    if (!card) throw new Error(notCard)
    return { card, image: isPng ? new File([bytes], file.name || 'card.png', { type: 'image/png' }) : null }
  }

  function normalizeCard(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
    if (isObj(raw.data) && String(raw.data.name || '').trim()) return /^chara_card_v[23]$/.test(String(raw.spec || '')) ? raw : { ...raw, spec: 'chara_card_v2', spec_version: '2.0' }
    // V1: the fields sit at the top level.
    if (String(raw.name || '').trim() && ['description', 'personality', 'first_mes', 'scenario'].some((k) => typeof raw[k] === 'string')) {
      const str = (k) => (typeof raw[k] === 'string' ? raw[k] : '')
      return {
        spec: 'chara_card_v2',
        spec_version: '2.0',
        data: {
          name: raw.name.trim(), description: str('description'), personality: str('personality'), scenario: str('scenario'),
          first_mes: str('first_mes'), mes_example: str('mes_example'), creator_notes: str('creator_notes') || str('creatorcomment'),
          system_prompt: '', post_history_instructions: '', alternate_greetings: [], tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
          creator: str('creator'), character_version: '', extensions: {},
        },
      }
    }
    return null
  }

  // Is this file the bot the sheet is for? IDs when the card carries one, else the name.
  function cardMatches(card, it) {
    const d = card.data || {}
    const ext = d.extensions && typeof d.extensions === 'object' ? d.extensions : {}
    const ids = ['jannyai', 'janitorai', 'janitor'].map((k) => ext[k] && typeof ext[k] === 'object' && ext[k].id).filter(Boolean).map(String)
    if (ids.length && ids.includes(String(it.id))) return true
    const norm = (v) => String(v || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')
    const a = norm(d.name)
    const b = norm(it.name)
    return !!a && !!b && (a === b || a.includes(b) || b.includes(a))
  }

  async function fileImport(picked, it) {
    const { card, image } = picked
    const data = card.data
    const ext = data.extensions && typeof data.extensions === 'object' ? data.extensions : {}
    data.extensions = { ...ext, jannyai: { ...(ext.jannyai && typeof ext.jannyai === 'object' ? ext.jannyai : {}), id: it.id, importedAt: new Date().toISOString(), importedVia: 'Janitor Home' } }
    const res = await api('/characters/import', { method: 'POST', body: card })
    const ch = (res && res.character) || res
    if (!ch || !ch.id) throw new Error('Lumiverse didn’t create a character from that card.')
    let avatarOk = true
    try { await uploadAvatar(ch.id, image || await imageFile([it.imgHi, it.img], data.name)) } catch (e) {
      avatarOk = false
      console.warn('[Janitor Home] picked card avatar failed', e)
    }
    return { ch, avatarOk }
  }

  // Bots whose JannyAI download was walled off, so a reopened sheet (or a reloaded tab) goes straight to "pick the file".
  const jannyWalls = (() => { try { return JSON.parse(sessionStorage.getItem(WALLS_KEY)) || {} } catch { return {} } })()
  function setJannyWall(key, page) {
    if (page) jannyWalls[key] = page
    else delete jannyWalls[key]
    try { sessionStorage.setItem(WALLS_KEY, JSON.stringify(jannyWalls)) } catch { /* private mode */ }
  }

  async function janitorImport(it) {
    const d = await jaDetail(it.id)
    if (jaHasDefinition(d)) return jaImportDetail(d, it)
    // Hidden on JanitorAI: JannyAI may have archived it back when it was public.
    const janny = await jannyFind(it.id, it.name).catch(() => null)
    if (janny) {
      try { return await urlImport(janny.importUrl) } catch {
        throw Object.assign(new Error('The creator hid this definition on JanitorAI. JannyAI has an archived copy, but its Cloudflare wall blocked the download.'), { jannyPage: janny.page })
      }
    }
    throw Object.assign(new Error('The creator hid this character’s definition on JanitorAI, and there’s no archived copy on JannyAI.'), { hidden: true })
  }

  // JannyAI's own download sits behind Cloudflare (the old 403). Its characters are JanitorAI's,
  // under the same IDs, so take the card from JanitorAI first and only fall back to JannyAI.
  async function jannyImport(it) {
    let d = null
    let why = ''
    try { d = await jaDetail(it.id) } catch (e) { why = e.http === 404 ? 'gone' : e.http === 401 ? 'login' : 'unreachable' }
    if (d && jaHasDefinition(d)) return jaImportDetail(d, it)
    if (d) why = 'hidden'
    try { return await urlImport(it.importUrl) } catch (e) {
      const wall = 'JannyAI’s Cloudflare wall blocked its archived copy'
      const msg = why === 'hidden' ? `The creator has since hidden this definition on JanitorAI, and ${wall}.`
        : why === 'gone' ? `It’s been taken down from JanitorAI, and ${wall}.`
          : why === 'login' ? `JanitorAI only shows this one to signed-in visitors, and ${wall}. Adding your JanitorAI login (drawer tab) should fix it.`
            : `${wall} (${e.message}), and JanitorAI couldn’t be reached for a fresh copy.`
      throw Object.assign(new Error(msg), { jannyPage: it.page })
    }
  }

  function searchSource(src, opts) {
    const o = { q: '', cursor: null, sort: '', creator: null, deep: false, ...opts, f: opts.f || prefs.filters[src] }
    if (src === 'datacat') return searchDatacat(o)
    if (src === 'chub') return searchChub(o)
    if (src === 'janitor') return searchJanitor(o)
    return searchJanny(o)
  }

  // What the sites can't filter server-side, done here:
  //  Datacat: score floor, excluded tags, custom (#) tags. JanitorAI: excluded # tags, length.
  function clientFilter(src, f, items) {
    const floor = src === 'datacat' ? Number(f.minScore) || 0 : 0
    const minTok = src === 'janitor' ? Number(f.minTokens) || 0 : 0
    const blocked = src === 'datacat' ? new Set((f.exclude || []).map((t) => normTag(t.n)))
      : src === 'janitor' ? new Set((f.exclude || []).filter((t) => t.c).map((t) => normTag(t.n))) : null
    const needs = src === 'datacat' ? (f.include || []).filter((t) => t.c).map((t) => normTag(t.n)) : []
    return items.filter((it) => {
      if (floor && (it.score == null || it.score < floor)) return false
      if (minTok && (Number(it.tokens) || 0) < minTok) return false
      if (blocked && blocked.size && it.tags.some((t) => blocked.has(normTag(t.n)))) return false
      if (needs.length) {
        const have = new Set(it.tags.map((t) => normTag(t.n)))
        if (!needs.every((k) => have.has(k))) return false
      }
      return true
    })
  }
  const scansClientSide = (src, f) => (src === 'datacat' && (Number(f.minScore) > 0 || (f.exclude || []).length > 0 || (f.include || []).some((t) => t.c)))
    || (src === 'janitor' && (Number(f.minTokens) > 0 || (f.exclude || []).some((t) => t.c)))

  // ───────────── navigation ─────────────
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
  // `hi` is a sharper copy (Chub's full-size card art); it replaces the thumbnail once on screen.
  const imgTag = (src, name, cls = '', hi = '') => src
    ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false" data-fb="${esc(initial(name))}"${hi && hi !== src ? ` data-hi="${esc(hi)}"` : ''}>`
    : `<div class="jh-noimg ${cls}">${esc(initial(name))}</div>`

  function swapHi(img) {
    const hi = img.dataset.hi
    if (!hi) return
    delete img.dataset.hi
    const pre = new Image()
    pre.referrerPolicy = 'no-referrer'
    pre.decoding = 'async'
    pre.onload = () => { if (img.isConnected) img.src = hi }
    pre.src = hi
  }
  const hiIO = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { hiIO.unobserve(e.target); swapHi(e.target) }
    }, { rootMargin: '200px' })
    : null
  function upgradeImgs(scope, now) {
    if (!scope) return
    for (const img of scope.querySelectorAll('img[data-hi]')) {
      if (now || !hiIO) swapHi(img)
      else hiIO.observe(img)
    }
  }
  cleanups.push(() => hiIO && hiIO.disconnect())
  function onImgError(e) {
    const img = e.target
    if (!img || img.tagName !== 'IMG' || img.dataset.fb === undefined) return
    const div = document.createElement('div')
    div.className = `jh-noimg ${img.className}`
    div.textContent = img.dataset.fb
    img.replaceWith(div)
  }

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
  cleanups.push(() => { clearTimeout(toastTimer); if (toastEl) toastEl.remove(); toastEl = null })

  // ───────────── root DOM ─────────────
  const root = document.createElement('div')
  root.className = 'jh-root'
  root.setAttribute('data-janny-home', '')
  root.innerHTML = `
    <div class="jh-wrap">
      <div data-view="home">
        <header class="jh-top">
          <button class="jh-iconbtn" data-act="classic" title="Switch to the classic Lumiverse home" aria-label="Switch to the classic Lumiverse home">${ICONS.swap}</button>
          <div class="jh-title">Home</div>
          <button class="jh-iconbtn" data-act="discover" title="Discover new bots" aria-label="Discover new bots">${ICONS.search}</button>
        </header>

        <div class="jh-h"><b>Continue</b><small>recent chats</small></div>
        <div class="jh-row" data-recent></div>

        <div class="jh-mybar">
          <div class="jh-mybar-label">${ICONS.books} My Bots</div>
          <label class="jh-search">${ICONS.search}<input type="search" data-q="mine" placeholder="Search installed bots" autocomplete="off" enterkeyhint="search"><button type="button" data-act="clear-mine" hidden aria-label="Clear search">✕</button></label>
        </div>

        <section data-panel="mine">
          <div class="jh-controls">
            <div class="jh-seg" data-localsorts></div>
            <div class="jh-tags" data-tags="mine"></div>
          </div>
          <div class="jh-countbar"><div class="jh-countl"><div class="jh-count" data-count="mine">…</div><button class="jh-reshuffle" data-act="reshuffle" title="Shuffle again" hidden>🔀 Reshuffle</button></div><div class="jh-pager" data-pager="mine"></div></div>
          <div class="jh-grid" data-grid="mine"></div>
          <div class="jh-status" data-status="mine" hidden></div>
          <div class="jh-pager" data-pager2="mine" style="justify-content:center;margin-top:14px"></div>
        </section>
      </div>

      <div data-view="disc" hidden>
        <header class="jh-top">
          <button class="jh-iconbtn" data-act="back" title="Back to Home" aria-label="Back to Home">${ICONS.back}</button>
          <div class="jh-title">Discover</div>
          <button class="jh-iconbtn" data-act="disc-refresh" title="Refresh" aria-label="Refresh">${ICONS.refresh}</button>
        </header>
        <div class="jh-dhead">
          <div class="jh-seg src full" data-sources>${SOURCE_IDS.map((s) => `<button data-src="${s}" title="${esc(SOURCES[s].label)}" aria-label="${esc(SOURCES[s].label)}"><span class="jh-srci">${SOURCES[s].icon}</span><span class="jh-srcl">${esc(SOURCES[s].label)}</span></button>`).join('')}</div>
          <div class="jh-seg full" data-dtabs>
            <button data-dtab="foryou">For you</button><button data-dtab="browse">Browse</button><button data-dtab="hunt">Hunt</button><button data-dtab="saved">Saved</button>
          </div>
        </div>
        <div data-setup hidden></div>

        <section data-dpanel="foryou">
          <div data-rail="foryou"></div>
          <div class="jh-seg" data-feeds style="margin-bottom:12px"></div>
          <div class="jh-grid" data-list="feed"></div>
          <div class="jh-list-status" data-lstatus="feed"></div>
          <div class="jh-sentinel" data-sentinel="feed"></div>
        </section>

        <section data-dpanel="browse" hidden>
          <div class="jh-browsebar">
            <label class="jh-search">${ICONS.search}<input type="search" data-q="browse" placeholder="Search" autocomplete="off" enterkeyhint="search"><button type="button" data-act="clear-browse" hidden aria-label="Clear search">✕</button><button type="button" class="jh-reset" data-act="browse-reset" hidden>Reset</button></label>
            <button class="jh-filterbtn" data-act="filters" aria-label="Filters" title="Filters">${ICONS.sliders}<span>Filters</span><b data-fcount></b></button>
          </div>
          <div class="jh-suggest" data-suggest></div>
          <div class="jh-tags jh-btags" data-btags hidden></div>
          <div class="jh-achips" data-achips></div>
          <div class="jh-countbar jh-bbar"><div class="jh-count" data-bcount hidden></div><label class="jh-sortsel"><select data-bsort aria-label="Sort"></select>${ICONS.chevDown}</label></div>
          <div class="jh-grid" data-list="browse"></div>
          <div class="jh-list-status" data-lstatus="browse"></div>
          <div class="jh-sentinel" data-sentinel="browse"></div>
        </section>

        <section data-dpanel="hunt" hidden>
          <div class="jh-huntbar"><span data-hunt-summary></span><button class="jh-filterbtn" data-act="filters">${ICONS.filter}<span>Filters</span><b data-fcount></b></button></div>
          <div class="jh-hunt" data-hunt></div>
        </section>

        <section data-dpanel="saved" hidden>
          <div data-rail="saved"></div>
          <div class="jh-h"><b>Saved</b><small data-saved-count></small></div>
          <div class="jh-chips jh-savedsrc" data-saved-srcs></div>
          <div class="jh-grid" data-saved-grid></div>
          <div class="jh-list-status" data-saved-status></div>
        </section>
      </div>
    </div>`

  const $ = (sel) => root.querySelector(sel)
  const $$ = (sel) => root.querySelectorAll(sel)
  root.addEventListener('error', onImgError, true)
  // Hunt sizes its card from the space Lumiverse actually gives us, not the whole screen.
  const sizeRoot = () => { if (root.clientHeight) root.style.setProperty('--jh-h', `${root.clientHeight}px`) }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(sizeRoot) : null
  if (ro) ro.observe(root)
  cleanups.push(() => ro && ro.disconnect())

  // ───────────── Recent chats ─────────────
  async function loadRecent() {
    state.recent.loading = true
    renderRecent()
    try {
      const res = await api('/chats/recent-grouped', { params: { limit: 20, offset: 0, sort: 'recent', direction: 'desc' } })
      state.recent.items = Array.isArray(res && res.data) ? res.data : []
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
    el.innerHTML = r.items.map((it) => {
      const name = it.is_group ? (it.group_name || 'Group chat') : (it.character_name || 'Unknown')
      const src = it.character_id ? avatarUrl(it.character_id, 'lg') : ''
      const nameAttrs = !it.is_group && it.character_id
        ? ` data-char="${esc(it.character_id)}" data-name="${esc(name)}" role="button" tabindex="0" title="View character card"`
        : ''
      return `<div class="jh-cont" role="button" tabindex="0" data-chat="${esc(it.latest_chat_id)}" aria-label="Continue chat with ${esc(name)}">
        ${imgTag(src, name)}
        <div class="jh-cont-info">
          <span class="jh-cont-name"${nameAttrs}>${it.is_group ? '👥 ' : ''}${esc(name)}</span>
          <div class="jh-cont-chat">${esc(it.latest_chat_name || '')}</div>
          <div class="jh-cont-meta">${ICONS.clock} ${esc(timeAgo(it.updated_at))}</div>
          <div class="jh-cont-meta">${ICONS.chat} ${it.chat_count || 1} chat${(it.chat_count || 1) === 1 ? '' : 's'}</div>
          <div class="jh-cont-btn">Continue</div>
        </div>
      </div>`
    }).join('')
  }

  // ───────────── My Bots ─────────────
  async function loadMineMeta() {
    try {
      const tags = await api('/characters/tags')
      const all = (Array.isArray(tags) ? tags : []).filter((t) => t && t.tag).sort((a, b) => b.count - a.count)
      setLibrarySeed(all)
      state.mine.tagList = all.slice(0, 60)
    } catch { state.mine.tagList = [] }
    try {
      const fav = await api('/settings/favorites')
      state.mine.favorites = Array.isArray(fav && fav.value) ? fav.value.map(String) : []
    } catch { state.mine.favorites = [] }
    paintHearts() // the grid may have drawn before favorites arrived
    renderMineTags()
    recs.stale = true
    if (state.view === 'disc' && (prefs.discTab === 'foryou' || prefs.discTab === 'saved')) loadRecs()
    loadChatTaste()
  }

  async function loadMine() {
    const m = state.mine
    const seq = ++reqSeq.mine
    m.loading = true; m.error = ''
    renderMine()
    const sort = LOCAL_SORTS.find((s) => s.id === prefs.localSort) || LOCAL_SORTS[0]
    const params = {
      limit: PAGE_SIZE, offset: (m.page - 1) * PAGE_SIZE,
      search: m.q || undefined,
      tags: m.tags.size ? [...m.tags].join(',') : undefined,
    }
    // With a text search and the default sort, let the server rank by relevance.
    if (!(m.q && sort.id === 'recent')) { params.sort = sort.sort; params.direction = sort.direction }
    if (sort.id === 'discover') params.seed = m.seed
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
        m.items = Array.isArray(res && res.data) ? res.data : []
        m.total = Number((res && res.total) || 0)
      }
    } catch (e) {
      if (seq !== reqSeq.mine) return
      m.error = e.message; m.items = []; m.total = 0
    }
    m.loading = false
    renderMine()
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
      return `<button${hueAttr(tag, !emoji, `jh-tag ${emoji ? '' : 'hash'} ${on ? 'on' : ''}`)} data-tag="${esc(tag)}">${emoji ? `${emoji} ${esc(tag)}` : `#${esc(String(tag).replace(/^#+/, ''))}`}</button>`
    }).join('') + `<button class="jh-tag-toggle" data-act="tags-toggle" aria-label="More tags">${ICONS.chevDown}</button>`
    el.classList.toggle('open', open)
  }

  function renderLocalSorts() {
    $('[data-localsorts]').innerHTML = LOCAL_SORTS.map((s) =>
      `<button data-lsort="${s.id}" class="${prefs.localSort === s.id ? 'on' : ''}">${s.icon} ${s.label}</button>`).join('')
    $('[data-act="reshuffle"]').hidden = prefs.localSort !== 'discover'
    // Keep the chosen sort in view on narrow screens (the row scrolls sideways).
    const seg = $('[data-localsorts]')
    const on = seg.querySelector('.on')
    if (on && seg.scrollWidth > seg.clientWidth) {
      const left = on.getBoundingClientRect().left - seg.getBoundingClientRect().left + seg.scrollLeft
      if (left < seg.scrollLeft || left + on.offsetWidth > seg.scrollLeft + seg.clientWidth) seg.scrollLeft = Math.max(0, left - (seg.clientWidth - on.offsetWidth) / 2)
    }
  }

  function reshuffle() {
    let seed = Math.floor(Math.random() * 2147483647)
    if (seed === state.mine.seed) seed += 1
    state.mine.seed = seed
    state.mine.page = 1
    const btn = $('[data-act="reshuffle"]')
    if (btn) { btn.classList.remove('spin'); void btn.offsetWidth; btn.classList.add('spin') }
    loadMine()
  }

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

  const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4s-7.4-4.5-9.3-9.1C1.4 8 3.3 4.7 6.6 4.4c2.1-.2 3.9.9 5.4 2.8 1.5-1.9 3.3-3 5.4-2.8 3.3.3 5.2 3.6 3.9 6.9-1.9 4.6-9.3 9.1-9.3 9.1z"/></svg>'
  const heartLabel = (on) => (on ? 'Remove from favorites' : 'Add to favorites')

  function mineCardHtml(it, i) {
    const fav = state.mine.favorites.includes(it.id)
    const tags = (it.tags || []).slice(0, 4)
    // The heart sits beside the card's button, not inside it (a button can't hold another).
    return `<div class="jh-cardwrap"><button class="jh-card" data-open="${i}"${themeAttr(it.tags)}>
      <div class="jh-card-title">${esc(it.name)}</div>
      <div class="jh-card-img">${imgTag(avatarUrl(it.id, 'lg'), it.name)}</div>
      <div class="jh-card-body">
        ${it.creator ? `<div class="jh-creator">@${esc(it.creator)}</div>` : ''}
        <div class="jh-desc">${esc(stripHtml(it.preview_description || it.description || '')) || '<span style="opacity:.6">No description</span>'}</div>
        <i class="jh-cdiv" aria-hidden="true"></i><div class="jh-ctags">${tags.map(chipHtml).join('')}</div>
      </div>
    </button><button class="jh-heart${fav ? ' on' : ''}" data-heart="${esc(it.id)}" aria-pressed="${fav}" aria-label="${heartLabel(fav)}" title="${heartLabel(fav)}">${HEART_SVG}</button></div>`
  }

  // Lumiverse keeps favorites as a list of character IDs in its "favorites" setting. Saving it
  // makes Lumiverse reload the setting, so its own character browser picks the change up live.
  let favChain = Promise.resolve()
  function paintHearts(id) { // one character's hearts, or all of them
    for (const b of root.querySelectorAll('[data-heart]')) {
      if (id && b.dataset.heart !== id) continue
      const on = state.mine.favorites.includes(b.dataset.heart)
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
      b.setAttribute('aria-label', heartLabel(on))
      b.title = heartLabel(on)
    }
  }
  function setFavorite(id, want) {
    const m = state.mine
    const apply = (list, on) => (on ? [...list.filter((f) => f !== id), id] : list.filter((f) => f !== id))
    m.favorites = apply(m.favorites, want)
    paintHearts(id)
    // One save at a time, each on a fresh copy, so quick taps (or a change made in
    // Lumiverse's own browser) aren't lost.
    favChain = favChain.then(async () => {
      let list = m.favorites
      try {
        const fresh = await api('/settings/favorites')
        if (Array.isArray(fresh && fresh.value)) list = fresh.value.map(String)
      } catch { /* no favorites saved yet */ }
      await api('/settings/favorites', { method: 'PUT', body: { value: apply(list, want) } })
    }).catch((err) => {
      m.favorites = apply(m.favorites, !want)
      paintHearts(id)
      toast('error', `Couldn’t update favorites: ${err.message}`)
    })
  }

  function renderMine() {
    const s = state.mine
    const grid = $('[data-grid="mine"]')
    const status = $('[data-status="mine"]')
    const pager = pagerHtml(s.page, s.total)
    $('[data-pager="mine"]').innerHTML = pager
    $('[data-pager2="mine"]').innerHTML = s.items.length ? pager : ''
    $('[data-count="mine"]').textContent = s.loading && !s.items.length ? 'Loading…' : `${s.total.toLocaleString()} character${s.total === 1 ? '' : 's'}`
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
      status.textContent = prefs.localSort === 'favorites'
        ? 'No favorites yet — tap the ♡ on a character to add it.'
        : s.q || s.tags.size ? 'No installed bots match that.' : 'No bots yet — tap 🔍 to discover some!'
      return
    }
    status.hidden = true
    grid.innerHTML = s.items.map((it, i) => mineCardHtml(it, i)).join('')
  }

  // ───────────── remote cards ─────────────
  // A JannyAI key refusal gets a fix-it card instead of a bare error line.
  function jannyKeyHtml(err) {
    return `<div class="jh-setup inline">
      <h3>🧹 JannyAI search is locked</h3>
      <p>${esc(err.message)}</p>
      <p>It’s the 64-character key JannyAI’s own website sends to <code>search.jannyai.com</code>. The other sources keep working meanwhile.</p>
      <div class="jh-line"><input type="text" data-janny-key placeholder="JannyAI search key" value="${esc(prefs.jannyToken || '')}" autocomplete="off" spellcheck="false"><button class="jh-btn primary small" data-act="janny-key">Save</button></div>
      ${prefs.jannyToken ? '<p><button class="jh-btn small" data-act="janny-key-reset">Use the built-in key again</button></p>' : ''}
    </div>`
  }
  const errHtml = (err, act) => (err && err.jannyKey
    ? jannyKeyHtml(err)
    : `<div class="jh-list-status err">${esc(err && err.message)}<br><button class="jh-btn small" data-act="${act}">Try again</button></div>`)

  function scorePill(score) {
    if (score == null || !Number.isFinite(Number(score))) return ''
    const v = Math.round(Number(score))
    const tier = v >= 95 ? 'top' : v >= 60 ? 'mid' : 'low'
    return `<span class="jh-score ${tier}" title="Datacat finish score"><i></i>${v}%</span>`
  }
  const marksHtml = (key) => `${imported[key] ? '<span title="In your library">✅</span>' : ''}${isSaved(key) ? '<span title="Saved">🔖</span>' : ''}`

  function remoteCardHtml(it, opts) {
    itemIndex.set(it.key, it)
    const srcB = opts && opts.src && SOURCES[it.source] ? `<span class="jh-srcb">${SOURCES[it.source].icon} ${esc(SOURCES[it.source].label)}</span>` : ''
    const badge = []
    if (it.chats) badge.push(`<span>${ICONS.chat} ${fmtNum(it.chats)}</span>`)
    if (it.tokens) badge.push(`<span>${ICONS.doc} ${fmtNum(it.tokens)}</span>`)
    return `<button class="jh-card" data-rkey="${esc(it.key)}"${themeAttr(it.tags)}>
      <div class="jh-card-title">${esc(it.name)}</div>
      <div class="jh-card-img">${imgTag(it.img, it.name, '', it.imgHi)}${scorePill(it.score)}${badge.length ? `<div class="jh-badge">${badge.join('')}</div>` : ''}${srcB ? `<span class="jh-tl">${srcB}<span class="jh-marks in">${marksHtml(it.key)}</span></span>` : `<span class="jh-marks">${marksHtml(it.key)}</span>`}</div>
      <div class="jh-card-body">
        ${it.creator ? `<div class="jh-creator">@${esc(it.creator)}</div>` : ''}
        <div class="jh-desc">${esc(it.desc) || '<span style="opacity:.6">No description</span>'}</div>
        <i class="jh-cdiv" aria-hidden="true"></i><div class="jh-ctags">${(it.tags || []).slice(0, 4).map(chipHtml).join('')}</div>
      </div>
    </button>`
  }

  function railCardHtml(it) {
    itemIndex.set(it.key, it)
    const why = reasonFor(it)
    return `<button class="jh-rcard" data-rkey="${esc(it.key)}">
      <div class="jh-rcard-img">${imgTag(it.img, it.name, '', it.imgHi)}${scorePill(it.score)}
        <div class="jh-rcard-cap"><b>${esc(it.name)}</b>${it.creator ? `<span>${esc(it.creator)}</span>` : ''}</div></div>
      ${why ? `<div class="jh-rcard-why">✨ ${esc(why)}</div>` : ''}
    </button>`
  }

  function refreshMarks(key) {
    for (const el of $$('[data-rkey]')) {
      if (el.dataset.rkey !== key) continue
      const m = el.querySelector('.jh-marks')
      if (m) m.innerHTML = marksHtml(key)
    }
  }

  // ───────────── Discover lists (For you feed + Browse) ─────────────
  const lists = {
    feed: { key: '', items: [], keys: new Set(), cursor: null, hasMore: true, loading: false, error: null, seq: 0, total: null, totalPlus: false, rendered: 0, gated: false },
    browse: { key: '', items: [], keys: new Set(), cursor: null, hasMore: true, loading: false, error: null, seq: 0, total: null, totalPlus: false, rendered: 0, gated: false },
  }

  const feedDef = () => {
    const feeds = SOURCES[prefs.source].feeds
    return feeds.find((x) => x.id === prefs.feed) || feeds[0]
  }
  const listSpec = (kind) => {
    const src = prefs.source
    const f = prefs.filters[src]
    if (kind === 'feed') {
      const fd = feedDef()
      const ff = { ...f, include: [], sort: fd.sort }
      return { src, opts: { f: ff, sort: fd.sort }, key: `${src}|${fd.id}|${JSON.stringify(ff)}` }
    }
    const creator = state.browseCreator && state.browseCreator.src === src ? state.browseCreator : null
    return { src, opts: { f, q: state.browseQ, creator }, key: `${src}|${JSON.stringify(f)}|${state.browseQ}|${creator ? creator.ref : ''}` }
  }

  function resetList(kind) {
    const l = lists[kind]
    l.seq++
    Object.assign(l, { key: '', items: [], keys: new Set(), cursor: null, hasMore: true, loading: false, error: null, total: null, totalPlus: false, rendered: 0, gated: false })
    $(`[data-list="${kind}"]`).innerHTML = ''
  }

  function ensureList(kind, force) {
    const spec = listSpec(kind)
    const l = lists[kind]
    if (!force && l.key === spec.key && (l.items.length || l.loading || l.error)) { renderList(kind); return }
    resetList(kind)
    l.key = spec.key
    loadMore(kind)
  }

  async function loadMore(kind) {
    const l = lists[kind]
    if (l.loading || !l.hasMore) return
    const spec = listSpec(kind)
    if (spec.key !== l.key) return
    const seq = l.seq
    l.loading = true; l.error = null
    renderList(kind)
    let added = 0
    let tries = 0
    try {
      const maxTries = scansClientSide(spec.src, spec.opts.f) ? 6 : 3
      while (added < 6 && l.hasMore && tries < maxTries) {
        tries++
        const res = await searchSource(spec.src, { ...spec.opts, cursor: l.cursor })
        if (seq !== l.seq) return
        harvestTags(spec.src, res.items)
        const fresh = clientFilter(spec.src, spec.opts.f, res.items).filter((it) => !l.keys.has(it.key))
        for (const it of fresh) { l.keys.add(it.key); l.items.push(it) }
        added += fresh.length
        l.cursor = res.cursor
        l.hasMore = !!res.hasMore && res.items.length > 0
        if (res.gated) l.gated = true
        if (res.total != null) { l.total = res.total; l.totalPlus = !!res.totalPlus }
      }
    } catch (e) {
      if (seq !== l.seq) return
      l.error = e
    }
    l.loading = false
    renderList(kind)
    requestAnimationFrame(() => maybeMore(kind))
  }

  // "3,621 characters", as JanitorAI's search counts them (a floor when results are sifted here).
  function paintBrowseCount() {
    const el = $('[data-bcount]')
    const l = lists.browse
    const exact = l.total != null && !scansClientSide(prefs.source, prefs.filters[prefs.source])
    const n = exact ? l.total : l.items.length
    el.hidden = (l.loading && !l.items.length) || !!l.error
    const plus = exact ? !!l.totalPlus : l.hasMore
    el.textContent = `${n.toLocaleString()}${plus ? '+' : ''} character${n === 1 && !plus ? '' : 's'}`
  }

  function renderList(kind) {
    const l = lists[kind]
    const grid = $(`[data-list="${kind}"]`)
    const status = $(`[data-lstatus="${kind}"]`)
    if (kind === 'browse') paintBrowseCount()
    if (l.rendered > l.items.length || (l.rendered && !grid.children.length)) { grid.innerHTML = ''; l.rendered = 0 }
    if (l.items.length > l.rendered) {
      grid.insertAdjacentHTML('beforeend', l.items.slice(l.rendered).map((it) => remoteCardHtml(it)).join(''))
      l.rendered = l.items.length
      upgradeImgs(grid)
    }
    status.className = 'jh-list-status'
    if (l.loading && !l.items.length) {
      status.innerHTML = `<div class="jh-grid">${Array.from({ length: 4 }, () => '<div class="jh-skel"></div>').join('')}</div>`
    } else if (l.loading) {
      status.textContent = 'Loading more…'
    } else if (l.error) {
      if (prefs.source === 'datacat' && (l.error.clientProblem || l.error.code === 'PERMISSION_DENIED')) { status.innerHTML = ''; return }
      if (l.error.jannyKey) { status.innerHTML = jannyKeyHtml(l.error); return }
      status.className = 'jh-list-status err'
      status.innerHTML = `${esc(l.error.message)}<br><button class="jh-btn small" data-act="retry-${kind}">Try again</button>`
    } else if (l.gated && !l.hasMore) {
      status.innerHTML = gatedHtml(!l.items.length)
    } else if (!l.items.length) {
      status.textContent = kind === 'browse' ? 'Nothing matches that. Try loosening the filters.' : 'Nothing here yet.'
    } else if (!l.hasMore) {
      status.textContent = l.items.length > 8 ? 'That’s everything.' : ''
    } else {
      status.innerHTML = `<button class="jh-btn small" data-act="more-${kind}">Load more</button>`
    }
  }

  // Signed out, JanitorAI only serves the first page of anything.
  const gatedHtml = (empty) => `<div class="jh-hint">${ICONS.sparkle}<div><b>${empty ? 'Nothing else matches on the first page.' : 'That’s JanitorAI’s first page.'}</b><br>JanitorAI shows signed-out visitors one page per search. Add your JanitorAI login in the <b>Janitor Home</b> drawer tab to keep scrolling.</div></div>`

  function maybeMore(kind) {
    const l = lists[kind]
    if (l.loading || !l.hasMore || l.error || state.view !== 'disc') return
    const wantTab = kind === 'feed' ? 'foryou' : 'browse'
    if (prefs.discTab !== wantTab) return
    const s = $(`[data-sentinel="${kind}"]`)
    if (!s || !root.isConnected) return
    const r = root.getBoundingClientRect()
    const b = s.getBoundingClientRect()
    if (b.top < r.bottom + 900) loadMore(kind)
  }

  const io = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) loadMore(e.target.dataset.sentinel)
    }, { root, rootMargin: '0px 0px 900px 0px' })
    : null
  if (io) { io.observe($('[data-sentinel="feed"]')); io.observe($('[data-sentinel="browse"]')) }
  cleanups.push(() => io && io.disconnect())

  // ───────────── Recommendations ("Bots you may enjoy") ─────────────
  const recs = { src: '', items: [], loading: false, error: null, at: 0, seq: 0, stale: true, kw: 0 }

  const excludedFromRecs = (it) => imported[it.key] || isSaved(it.key) || taste.seen[it.key] === -1 || taste.seen[it.key] === 1

  async function tagFilterFor(src, t) {
    if (src === 'janny') return JANNY_BY_NORM[t.k] || null
    if (src === 'chub') return { v: t.n, n: t.n }
    if (src === 'janitor') {
      if (!jaTags.has(t.k) && !jaTagsFresh()) await ensureJaTags()
      const hit = jaTags.get(t.k)
      return hit ? { v: hit.v, n: hit.n } : null
    }
    if (dcTagCache[t.k]) return dcTagCache[t.k]
    try {
      const { tags } = await dcTags(t.n)
      return tags.find((x) => normTag(x.n) === t.k) || null
    } catch { return null }
  }

  async function loadRecs(force) {
    const src = prefs.source
    if (!force && !recs.stale && recs.src === src && Date.now() - recs.at < 15 * 60e3) { renderRails(); return }
    if (!hasTaste()) { recs.items = []; recs.src = src; recs.error = null; recs.loading = false; renderRails(); return }
    const seq = ++recs.seq
    recs.loading = true; recs.error = null; recs.src = src; recs.stale = false
    renderRails()
    try {
      const base = { ...prefs.filters[src], include: [] }
      const tags = topTags(src === 'datacat' ? 2 : 3)
      const tagFilters = (await Promise.all(tags.map((t) => tagFilterFor(src, t)))).filter(Boolean)
      if (seq !== recs.seq) return
      const queries = [searchSource(src, { f: base, sort: SOURCES[src].recSort })]
      for (const tf of tagFilters) queries.push(searchSource(src, { f: { ...base, include: [tf] }, sort: SOURCES[src].recSort }))
      // Plus a search for a word your most-chatted bots share (rotates on each refresh).
      const words = chatTaste.ready ? chatQueryWords() : []
      if (words.length) {
        const word = words[recs.kw++ % words.length]
        queries.push(searchSource(src, { f: base, q: word, sort: src === 'janny' || src === 'janitor' ? 'relevance' : src === 'chub' ? 'default' : SOURCES[src].recSort }))
      }
      const settled = await Promise.allSettled(queries)
      if (seq !== recs.seq) return
      const pool = new Map()
      let firstErr = null
      for (const s of settled) {
        if (s.status === 'rejected') { firstErr = firstErr || s.reason; continue }
        harvestTags(src, s.value.items)
        for (const it of clientFilter(src, base, s.value.items)) if (!pool.has(it.key) && !excludedFromRecs(it)) pool.set(it.key, it)
      }
      if (!pool.size && firstErr) throw firstErr
      recs.items = [...pool.values()]
        .map((it) => ({ it, s: tasteScore(it) + hash01(it.key) * 0.35 }))
        .sort((a, b) => b.s - a.s)
        .slice(0, 16)
        .map((x) => x.it)
      recs.at = Date.now()
    } catch (e) {
      if (seq !== recs.seq) return
      recs.error = e
    }
    recs.loading = false
    renderRails()
  }

  function railHtml() {
    const tuned = topTags(5)
    const head = `<div class="jh-rail-head"><b>${ICONS.sparkle} Bots you may enjoy</b><button class="jh-iconbtn" data-act="recs-refresh" title="New picks" aria-label="New picks">${ICONS.refresh}</button></div>`
    if (!hasTaste()) {
      return `<div class="jh-hint">${ICONS.sparkle}<div><b>Teach it what you like.</b><br>Swipe a few bots in <b>Hunt</b> or save some — picks you may enjoy will show up here.</div></div>`
    }
    const tunedHtml = (tuned.length ? `<div class="jh-tuned">Tuned to ${tuned.map((t) => `<span>${esc(t.n)}</span>`).join('')}${taste.n ? '<button data-act="taste-reset">reset</button>' : ''}</div>` : '')
      + (chatTaste.bots.length ? `<div class="jh-tuned chats"><i>💬 Learning from your chats with ${chatTaste.bots.slice(0, 3).map((b) => `<b>${esc(b.name)}</b>`).join(', ')}${chatTaste.bots.length > 3 ? ` +${chatTaste.bots.length - 3} more` : ''}</i></div>` : '')
    let body
    if (recs.loading && !recs.items.length) body = `<div class="jh-rail">${Array.from({ length: 4 }, () => '<div class="jh-skel"></div>').join('')}</div>`
    else if (recs.error && !recs.items.length) {
      if (prefs.source === 'datacat' && (recs.error.clientProblem || recs.error.code === 'PERMISSION_DENIED')) return ''
      if (recs.error.jannyKey) return '' // the feed below shows the key card
      body = `<div class="jh-hint">Couldn’t load picks: ${esc(recs.error.message)}</div>`
    } else if (!recs.items.length) body = '<div class="jh-hint">No new picks right now — try another source or swipe a few more in Hunt.</div>'
    else body = `<div class="jh-rail">${recs.items.map(railCardHtml).join('')}</div>`
    return head + tunedHtml + body + '<div class="jh-divider"></div>'
  }

  function renderRails() {
    for (const el of $$('[data-rail]')) {
      if (el.closest('[data-dpanel]').hidden) continue
      el.innerHTML = railHtml()
      upgradeImgs(el)
    }
  }

  // ───────────── Saved ─────────────
  // Every saved bot, whichever site it came from; each card says where.
  function renderSaved() {
    const list = Object.values(saved).filter((it) => it && SOURCES[it.source]).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    const counts = {}
    for (const it of list) counts[it.source] = (counts[it.source] || 0) + 1
    const srcs = SOURCE_IDS.filter((x) => counts[x])
    if (state.savedSrc !== 'all' && !counts[state.savedSrc]) state.savedSrc = 'all'
    const shown = state.savedSrc === 'all' ? list : list.filter((it) => it.source === state.savedSrc)
    $('[data-saved-count]').textContent = list.length ? `${list.length} bot${list.length === 1 ? '' : 's'}` : ''
    $('[data-saved-srcs]').innerHTML = srcs.length > 1
      ? [`<button class="jh-chip ${state.savedSrc === 'all' ? 'on' : ''}" data-ssrc="all">All <small>${list.length}</small></button>`,
        ...srcs.map((x) => `<button class="jh-chip ${state.savedSrc === x ? 'on' : ''}" data-ssrc="${x}">${SOURCES[x].icon} ${esc(SOURCES[x].label)} <small>${counts[x]}</small></button>`)].join('')
      : ''
    $('[data-saved-grid]').innerHTML = shown.map((it) => remoteCardHtml(it, { src: true })).join('')
    upgradeImgs($('[data-saved-grid]'))
    $('[data-saved-status]').innerHTML = list.length ? '' : `<div class="jh-hint">${ICONS.bookmark}<div><b>Nothing saved yet.</b><br>Swipe right in Hunt, or tap 🔖 Save on any bot — from any site.</div></div>`
  }

  // ───────────── Hunt ─────────────
  const hunt = { key: '', pool: [], keys: new Set(), cursor: null, hasMore: true, loading: false, error: null, seq: 0, current: null, history: [], swiped: 0, busy: false, dry: 0, gated: false }

  const huntSpec = () => {
    const s = listSpec('browse')
    return { ...s, key: `hunt|${s.key}` }
  }
  const huntEligible = (it) => !imported[it.key] && !isSaved(it.key) && !(it.key in taste.seen) && !hunt.keys.has(it.key)

  function ensureHunt(force) {
    const spec = huntSpec()
    if (force || hunt.key !== spec.key) {
      hunt.seq++
      Object.assign(hunt, { key: spec.key, pool: [], keys: new Set(), cursor: null, hasMore: true, loading: false, error: null, current: null, history: [], swiped: 0, dry: 0, gated: false })
    }
    renderHunt()
    if (hunt.pool.length < 8) refillHunt()
  }

  async function refillHunt() {
    if (hunt.loading || !hunt.hasMore) return
    const spec = huntSpec()
    const seq = hunt.seq
    hunt.loading = true; hunt.error = null
    if (!hunt.current) renderHunt()
    let tries = 0
    let added = 0
    try {
      while (hunt.pool.length < 12 && hunt.hasMore && tries < 4) {
        tries++
        const res = await searchSource(spec.src, { ...spec.opts, cursor: hunt.cursor, deep: true })
        if (seq !== hunt.seq) return
        harvestTags(spec.src, res.items)
        if (res.gated) hunt.gated = true
        for (const it of clientFilter(spec.src, spec.opts.f, res.items)) {
          if (!huntEligible(it)) continue
          hunt.keys.add(it.key); hunt.pool.push(it); itemIndex.set(it.key, it); added++
        }
        hunt.cursor = res.cursor
        hunt.hasMore = !!res.hasMore && res.items.length > 0
      }
    } catch (e) {
      if (seq !== hunt.seq) return
      hunt.error = e
    }
    hunt.dry = added ? 0 : hunt.dry + 1
    hunt.loading = false
    renderHunt()
  }

  // Best match for your taste, with every 5th card a wildcard so it keeps exploring.
  function huntPick(exclude) {
    const pool = hunt.pool.filter((it) => it !== exclude)
    if (!pool.length) return null
    if (!exclude && hunt.swiped % 5 === 4 && pool.length > 3) return pool[Math.floor(hash01(pool[0].key + hunt.swiped) * pool.length)]
    let best = null
    let bestS = -Infinity
    for (const it of pool) {
      const s = tasteScore(it) + hash01(it.key) * 0.9
      if (s > bestS) { bestS = s; best = it }
    }
    return best
  }

  function huntCardHtml(it, cls) {
    const why = reasonFor(it)
    return `<div class="jh-hcard ${cls}" ${cls === 'top' ? 'data-hcard' : ''}${themeAttr(it.tags)}>
      <div class="jh-hcard-img">${imgTag(it.img, it.name, '', it.imgHi)}
        <div class="jh-hcard-score">${scorePill(it.score)}</div>
        <div class="jh-hcard-title"><b>${esc(it.name)}</b>${it.creator ? `<span>by ${esc(it.creator)}</span>` : ''}</div>
        <div class="jh-stamp like">SAVE</div><div class="jh-stamp nope">PASS</div>
      </div>
      <div class="jh-hcard-about">
        ${why ? `<div class="jh-hcard-why">✨ ${esc(why)}</div>` : ''}
        <div class="jh-ctags">${(it.tags || []).slice(0, 8).map(chipHtml).join('')}</div>
        <h5>About</h5>
        <p>${esc(snippet(it.fullDesc || it.desc || '', 1400)) || '<span style="opacity:.6">No description</span>'}</p>
      </div>
    </div>`
  }

  function huntSummary() {
    const src = prefs.source
    const f = prefs.filters[src]
    const bits = [SOURCES[src].label]
    if (state.browseCreator && state.browseCreator.src === src) bits.push(`by @${state.browseCreator.name}`)
    else {
      bits.push((SOURCES[src].sorts.find((s) => s.id === f.sort) || {}).label || '')
      if (state.browseQ) bits.push(`“${state.browseQ}”`)
      if (f.include.length) bits.push(`${f.include.length} tag${f.include.length > 1 ? 's' : ''}`)
      if (f.minScore) bits.push(`≥${f.minScore}%`)
    }
    return `Hunting: ${bits.filter(Boolean).join(' · ')}`
  }

  function renderHunt() {
    const el = $('[data-hunt]')
    $('[data-hunt-summary]').textContent = huntSummary()
    if (!hunt.current || !hunt.pool.includes(hunt.current)) hunt.current = huntPick()
    const cur = hunt.current
    if (!cur) {
      if (hunt.loading || (hunt.hasMore && !hunt.error && hunt.dry < 3)) {
        el.innerHTML = '<div class="jh-hstage"><div class="jh-skel" style="height:100%;border-radius:22px"></div></div>'
        if (!hunt.loading) setTimeout(refillHunt, 0)
      } else if (hunt.error) {
        if (prefs.source === 'datacat' && (hunt.error.clientProblem || hunt.error.code === 'PERMISSION_DENIED')) { el.innerHTML = ''; return }
        el.innerHTML = errHtml(hunt.error, 'hunt-retry')
      } else {
        const more = hunt.hasMore
        const gated = !more && hunt.gated && prefs.source === 'janitor'
        el.innerHTML = `${gated ? gatedHtml(false) : `<div class="jh-hint">${ICONS.sparkle}<div><b>${more ? 'Nothing new in the last few pages.' : 'You’ve seen everything that matches.'}</b><br>${more ? 'You’ve already swiped what came up. Keep digging, or change the filters.' : 'Change the filters or switch source to keep hunting.'}</div></div>`}
          <div class="jh-hactions">${more ? '<button class="jh-btn primary" data-act="hunt-dig">Keep digging</button>' : ''}<button class="jh-btn" data-act="filters">Change filters</button>${hunt.history.length ? `<button class="jh-btn" data-hunt="undo">${ICONS.undo} Undo</button>` : ''}</div>`
      }
      return
    }
    const next = huntPick(cur)
    el.innerHTML = `
      <div class="jh-hstage">${next ? huntCardHtml(next, 'next') : ''}${huntCardHtml(cur, 'top')}</div>
      <div class="jh-hactions">
        <button class="jh-hbtn sm" data-hunt="undo" title="Undo" aria-label="Undo last swipe" ${hunt.history.length ? '' : 'disabled'}>${ICONS.undo}</button>
        <button class="jh-hbtn skip" data-hunt="skip" title="Pass (←)" aria-label="Pass">${ICONS.x}</button>
        <button class="jh-hbtn sm" data-hunt="peek" title="Details" aria-label="Details">${ICONS.eye}</button>
        <button class="jh-hbtn like" data-hunt="like" title="Save (→)" aria-label="Save">${ICONS.bookmark}</button>
      </div>
      <div class="jh-hcount">${hunt.swiped} swiped · ${hunt.pool.length}${hunt.hasMore ? '+' : ''} in the deck</div>`
    bindSwipe(el.querySelector('[data-hcard]'))
    upgradeImgs(el, true)
  }

  function bindSwipe(card) {
    if (!card) return
    let sx = 0
    let sy = 0
    let dx = 0
    let axis = null
    let pid = null
    const like = card.querySelector('.jh-stamp.like')
    const nope = card.querySelector('.jh-stamp.nope')
    const paint = () => {
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`
      like.style.opacity = String(Math.max(0, Math.min(1, dx / 90)))
      nope.style.opacity = String(Math.max(0, Math.min(1, -dx / 90)))
    }
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (hunt.busy) return
      sx = e.clientX; sy = e.clientY; dx = 0; axis = null; pid = e.pointerId
    })
    card.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId) return
      const mx = e.clientX - sx
      const my = e.clientY - sy
      if (!axis) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
        axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'
        if (axis === 'x') { try { card.setPointerCapture(pid) } catch { /* ignore */ } card.classList.add('dragging') }
      }
      if (axis !== 'x') return
      e.preventDefault()
      dx = mx
      paint()
    })
    const end = (e) => {
      if (pid !== e.pointerId) return
      pid = null
      card.classList.remove('dragging')
      if (!axis && e.type === 'pointerup' && e.target.closest('.jh-hcard-img')) { huntAction('peek'); return }
      if (axis === 'x' && Math.abs(dx) > 95) { huntDecide(dx > 0 ? 'like' : 'skip'); return }
      if (axis === 'x') { dx = 0; paint() }
      axis = null
    }
    card.addEventListener('pointerup', end)
    card.addEventListener('pointercancel', end)
  }

  function huntDecide(kind) {
    const it = hunt.current
    if (!it || hunt.busy) return
    hunt.busy = true
    const card = $('[data-hcard]')
    if (card) {
      const dir = kind === 'like' ? 1 : -1
      card.classList.remove('dragging')
      card.style.transform = `translateX(${dir * 130}%) rotate(${dir * 22}deg)`
      card.style.opacity = '0'
      const stamp = card.querySelector(kind === 'like' ? '.jh-stamp.like' : '.jh-stamp.nope')
      if (stamp) stamp.style.opacity = '1'
    }
    setTimeout(() => {
      hunt.busy = false
      if (hunt.current !== it) return
      hunt.history.push({ it, kind, taste: JSON.stringify({ t: taste.t, c: taste.c, seen: taste.seen, n: taste.n }), wasSaved: isSaved(it.key) })
      if (hunt.history.length > 30) hunt.history.shift()
      if (kind === 'like') { setSaved(it, true, { teach: false }); learn(it, 'like') } else learn(it, 'skip')
      hunt.pool = hunt.pool.filter((x) => x !== it)
      hunt.swiped++
      hunt.current = null
      renderHunt()
      if (hunt.pool.length < 8) refillHunt()
    }, card ? 220 : 0)
  }

  function huntUndo() {
    const h = hunt.history.pop()
    if (!h) return
    try {
      const snap = JSON.parse(h.taste)
      taste.t = snap.t; taste.c = snap.c; taste.seen = snap.seen; taste.n = snap.n
      saveTaste()
    } catch { /* ignore */ }
    if (h.kind === 'like' && !h.wasSaved) setSaved(h.it, false, { teach: false })
    hunt.pool.unshift(h.it)
    hunt.keys.add(h.it.key)
    hunt.swiped = Math.max(0, hunt.swiped - 1)
    hunt.current = h.it
    recs.stale = true
    renderHunt()
  }

  function huntAction(a) {
    if (a === 'skip' || a === 'like') huntDecide(a)
    else if (a === 'undo') huntUndo()
    else if (a === 'peek' && hunt.current) openRemote(hunt.current).catch((e) => toast('error', e.message))
  }

  // ───────────── Datacat setup card ─────────────
  function renderSetup() {
    const el = $('[data-setup]')
    const show = prefs.source === 'datacat' && state.dcProblem && prefs.discTab !== 'saved'
    el.hidden = !show
    for (const p of ['foryou', 'browse', 'hunt']) {
      const panel = $(`[data-dpanel="${p}"]`)
      if (panel) panel.style.display = show ? 'none' : ''
    }
    if (!show) { el.innerHTML = ''; return }
    const perm = state.dcProblem.code === 'PERMISSION_DENIED'
    el.innerHTML = perm
      ? `<div class="jh-setup"><h3>🐈 Datacat needs the CORS proxy permission</h3>
          <p>Datacat requests go through your Lumiverse server. Open <b>Extensions → Janitor Home</b> and grant <b>CORS proxy</b>, then tap refresh.</p></div>`
      : `<div class="jh-setup"><h3>🐈 Connect Datacat</h3>
          <p>Datacat gives every app its own approved <b>Client ID</b>. It takes a minute to ask for one:</p>
          <ol>
            <li>Sign in at <a href="${DATACAT_API_ACCESS}" target="_blank" rel="noopener noreferrer">Datacat → Creator tools → API access</a>.</li>
            <li>Apply for an app — name it <code>Janitor Home</code> (a Lumiverse extension) and request <code>characters:read</code> and <code>characters:import</code>.</li>
            <li>Once it’s approved, paste the Client ID below.</li>
          </ol>
          <div class="jh-line"><input type="text" data-dc-client placeholder="Datacat Client ID" value="${esc(prefs.datacatClientId)}" autocomplete="off" spellcheck="false"><button class="jh-btn primary small" data-act="dc-save">Save</button></div>
          <p class="err">Datacat said: ${esc(state.dcProblem.message)}</p>
          <p>Meanwhile, <b>JannyAI</b>, <b>Chub</b> and <b>JanitorAI</b> work without any setup — pick one above.</p></div>`
  }

  // ───────────── Discover page ─────────────
  // Janitor-style: as you type in Browse, matching tags show up under the search bar.
  let sugSeq = 0
  let sugTimer = 0
  function suggestTags(q) {
    const el = $('[data-suggest]')
    const src = prefs.source
    const paint = () => {
      const list = matchTags(src, q, 12)
      el.innerHTML = list.length
        ? `<small>Tags</small>${list.map((t) => `<button class="jh-sug" data-sug="${esc(t.v)}" data-sugn="${esc(t.n)}"${t.c ? ' data-sugc="1"' : ''}>+ ${tagLabel(t)}${t.count ? `<small>${fmtNum(t.count)}</small>` : ''}</button>`).join('')}`
        : ''
    }
    paint()
    clearTimeout(sugTimer)
    if (src === 'janitor' && !jaTagsFresh() && normTag(q).length >= 2) {
      ensureJaTags().then(() => {
        const inp = $('[data-q="browse"]')
        if (inp && inp.value === q && prefs.source === src) paint()
      })
      return
    }
    if (src !== 'datacat' || normTag(q).length < 2) return
    const seq = ++sugSeq
    sugTimer = setTimeout(async () => {
      try { await dcTags(String(q).trim()) } catch { return }
      const inp = $('[data-q="browse"]')
      if (seq === sugSeq && inp && inp.value === q && prefs.source === src) paint()
    }, 300)
  }
  cleanups.push(() => clearTimeout(sugTimer))

  async function pickSuggestion(btn) {
    const src = prefs.source
    const f = prefs.filters[src]
    let entry = { v: btn.dataset.sug, n: btn.dataset.sugn }
    if (btn.dataset.sugc) entry.c = true
    // A Datacat tag we only know from results: look up its id so the server can filter on it.
    const row = src === 'datacat' && entry.c ? (tagSeen.datacat || {})[normTag(entry.n)] : null
    if (row && !row[2]) {
      btn.disabled = true
      const off = await tagFilterFor(src, { k: normTag(entry.n), n: entry.n })
      if (off) entry = { v: off.v, n: off.n }
    }
    f.exclude = f.exclude.filter((x) => x.v !== entry.v)
    if (!f.include.some((x) => x.v === entry.v)) f.include.push(entry)
    // Typed the tag rather than a name? Then the text has done its job.
    const inp = $('[data-q="browse"]')
    const typed = normTag(inp.value)
    if (!typed || normTag(entry.n).includes(typed)) {
      inp.value = ''
      state.browseQ = ''
      $('[data-act="clear-browse"]').hidden = true
      clearTimeout(qTimer)
    }
    suggestTags(inp.value)
    filtersChanged()
  }

  function renderDiscHead() {
    for (const b of $$('[data-src]')) b.classList.toggle('on', b.dataset.src === prefs.source)
    for (const b of $$('[data-dtab]')) b.classList.toggle('on', b.dataset.dtab === prefs.discTab)
    for (const p of $$('[data-dpanel]')) p.hidden = p.dataset.dpanel !== prefs.discTab
    const fd = feedDef()
    $('[data-feeds]').innerHTML = SOURCES[prefs.source].feeds.map((x) => `<button data-feed="${x.id}" class="${x.id === fd.id ? 'on' : ''}">${esc(x.label)}</button>`).join('')
    $('[data-q="browse"]').placeholder = `Search ${SOURCES[prefs.source].label}`
    renderFilterBadges()
    renderSetup()
  }

  function activeFilterCount() {
    const src = prefs.source
    const f = prefs.filters[src]
    let n = 0
    if (f.sort !== SOURCES[src].defSort) n++
    if (src === 'datacat' && f.minScore) n++
    if (src !== 'datacat' && f.sfw) n++
    if (src !== 'datacat' && f.minTokens) n++
    n += f.include.length + f.exclude.length
    return n
  }

  function renderFilterBadges() {
    const n = activeFilterCount()
    const src = prefs.source
    const f = prefs.filters[src]
    // Browse shows its tags and sort out in the open, so its button only counts the rest.
    const hiddenN = (src === 'datacat' && f.minScore ? 1 : 0) + (src !== 'datacat' && f.sfw ? 1 : 0) + (src !== 'datacat' && f.minTokens ? 1 : 0)
    for (const b of $$('[data-fcount]')) b.textContent = (b.closest('[data-dpanel="browse"]') ? hiddenN : n) || ''
    const chips = []
    const cr = state.browseCreator && state.browseCreator.src === src ? state.browseCreator : null
    if (cr) chips.push(`<button class="jh-achip" data-chipx="creator">by @${esc(cr.name)} <span>✕</span></button>`)
    if (src === 'datacat' && f.minScore) chips.push(`<button class="jh-achip" data-chipx="score">Score ≥ ${f.minScore}% <span>✕</span></button>`)
    if (src !== 'datacat' && f.sfw) chips.push('<button class="jh-achip" data-chipx="sfw">SFW only <span>✕</span></button>')
    if (src !== 'datacat' && f.minTokens) chips.push(`<button class="jh-achip" data-chipx="tokens">≥ ${fmtNum(f.minTokens)} tokens <span>✕</span></button>`)
    $('[data-achips]').innerHTML = chips.join('')
    const sel = $('[data-bsort]')
    sel.innerHTML = SOURCES[src].sorts.map((x) => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('')
    sel.value = f.sort
    renderBrowseTags()
    syncBrowseReset()
  }

  // Anything to reset in Browse: words, tags, filters or a creator.
  function syncBrowseReset() {
    const src = prefs.source
    const f = prefs.filters[src]
    const d = defFilters(src)
    const busy = !!$('[data-q="browse"]').value || (state.browseCreator && state.browseCreator.src === src)
      || f.include.length || f.exclude.length || f.sort !== d.sort || Number(f.minScore || 0) !== Number(d.minScore || 0)
      || !!f.sfw !== !!d.sfw || Number(f.minTokens || 0) !== Number(d.minTokens || 0)
    $('[data-act="browse-reset"]').hidden = !busy
    $('[data-act="clear-browse"]').hidden = true
  }

  // Browse's tag row, as on JanitorAI's search page: what's chosen first (site tags, then a
  // divider, then # tags), then the rest; the chevron opens the whole list. Tap a tag to
  // include it, again to exclude it, and again to let it go.
  const tagListAsked = {}
  function renderBrowseTags() {
    const el = $('[data-btags]')
    if (!el) return
    const src = prefs.source
    const f = prefs.filters[src]
    if (!tagListAsked[src]) {
      tagListAsked[src] = true
      if (src === 'janitor') ensureJaTags().then(() => { if (prefs.source === src) renderBrowseTags() }, () => {})
      if (src === 'datacat' && Object.keys(dcTagCache).length < 20) dcTags('').then(() => { if (prefs.source === src) renderBrowseTags() }, () => {})
    }
    const pool = tagPool(src)
    const byV = new Map([...pool.values()].map((t) => [t.v, t]))
    const st = (v) => (f.include.some((t) => t.v === v) ? 'inc' : f.exclude.some((t) => t.v === v) ? 'exc' : '')
    const chip = (t) => {
      const s2 = st(t.v)
      const e = t.e || (byV.get(t.v) || {}).e || ''
      return `<button${hueAttr(t.n, !!t.c, `jh-tag ${t.c ? 'hash' : ''} ${s2}`.trim())} data-btag="${esc(t.v)}" data-btn="${esc(t.n)}"${t.c ? ' data-btc="1"' : ''} aria-pressed="${s2 ? 'true' : 'false'}" title="${s2 === 'inc' ? 'Included: tap to exclude' : s2 === 'exc' ? 'Excluded: tap to clear' : 'Tap to include'}">${s2 === 'exc' ? '− ' : ''}${t.c ? '#' : e ? `${e} ` : ''}${esc(t.n)}</button>`
    }
    const chosen = [...f.include, ...f.exclude]
    const chosenV = new Set(chosen.map((t) => t.v))
    const site = chosen.filter((t) => !t.c)
    const custom = chosen.filter((t) => t.c)
    const rest = [...pool.values()].filter((t) => !chosenV.has(t.v))
    const restSite = rest.filter((t) => !t.c)
    const restCustom = rest.filter((t) => t.c).sort((a, b) => (b.count || 0) - (a.count || 0)).slice(0, 40)
    const sep = '<i class="jh-tsep" aria-hidden="true"></i>'
    const parts = [site.map(chip).join(''), site.length && custom.length ? sep : '', custom.map(chip).join(''), chosen.length && rest.length ? sep : '', restSite.map(chip).join(''), restCustom.map(chip).join('')]
    const open = el.classList.contains('open')
    el.hidden = !chosen.length && !rest.length
    el.innerHTML = parts.join('') + `<button class="jh-tag-toggle" data-act="tags-toggle" aria-label="All tags" aria-expanded="${open}">${ICONS.chevDown}</button>`
    el.scrollTop = 0
  }

  function toggleBrowseTag(b) {
    const src = prefs.source
    const f = prefs.filters[src]
    const v = b.dataset.btag
    const entry = b.dataset.btc ? { v, n: b.dataset.btn, c: true } : { v, n: b.dataset.btn }
    const was = f.include.some((t) => t.v === v) ? 'inc' : f.exclude.some((t) => t.v === v) ? 'exc' : ''
    f.include = f.include.filter((t) => t.v !== v)
    f.exclude = f.exclude.filter((t) => t.v !== v)
    if (was === '') f.include.push(entry)
    else if (was === 'inc') f.exclude.push(entry)
    filtersChanged()
  }

  function resetBrowse() {
    const src = prefs.source
    prefs.filters[src] = defFilters(src)
    if (state.browseCreator && state.browseCreator.src === src) state.browseCreator = null
    const inp = $('[data-q="browse"]')
    inp.value = ''
    state.browseQ = ''
    clearTimeout(qTimer)
    suggestTags('')
    filtersChanged()
  }

  function filtersChanged() {
    savePrefs()
    renderFilterBadges()
    recs.stale = true
    if (prefs.discTab === 'browse') ensureList('browse')
    else if (prefs.discTab === 'hunt') ensureHunt()
    else if (prefs.discTab === 'foryou') { ensureList('feed'); loadRecs() }
  }

  function removeChip(x) {
    const src = prefs.source
    const f = prefs.filters[src]
    if (x === 'creator') state.browseCreator = null
    else if (x === 'sort') f.sort = SOURCES[src].defSort
    else if (x === 'score') f.minScore = 0
    else if (x === 'sfw') f.sfw = false
    else if (x === 'tokens') f.minTokens = 0
    else if (x.startsWith('inc:')) f.include.splice(Number(x.slice(4)), 1)
    else if (x.startsWith('exc:')) f.exclude.splice(Number(x.slice(4)), 1)
    filtersChanged()
  }

  function setDiscTab(tab) {
    prefs.discTab = tab
    savePrefs()
    renderDiscHead()
    if (tab === 'foryou') { renderRails(); loadRecs(); ensureList('feed') }
    else if (tab === 'browse') ensureList('browse')
    else if (tab === 'hunt') ensureHunt()
    else if (tab === 'saved') { renderSaved(); renderRails(); loadRecs() }
  }

  function setSource(src) {
    if (!SOURCES[src] || src === prefs.source) return
    prefs.source = src
    state.dcProblem = null
    if (!SOURCES[src].feeds.some((x) => x.id === prefs.feed)) prefs.feed = SOURCES[src].feeds[0].id
    savePrefs()
    recs.stale = true
    suggestTags($('[data-q="browse"]').value)
    setDiscTab(prefs.discTab)
  }

  function refreshDiscover() {
    state.dcProblem = null
    recs.stale = true
    renderSetup()
    const tab = prefs.discTab
    if (tab === 'foryou') { loadRecs(true); ensureList('feed', true) }
    else if (tab === 'browse') ensureList('browse', true)
    else if (tab === 'hunt') ensureHunt(true)
    else { renderSaved(); loadRecs(true) }
  }

  // ───────────── Views (Home ↔ Discover) + back button ─────────────
  const scrollPos = { home: 0, disc: 0 }
  function setView(v) {
    if (v === state.view) return
    scrollPos[state.view] = root.scrollTop
    state.view = v
    $('[data-view="home"]').hidden = v !== 'home'
    $('[data-view="disc"]').hidden = v !== 'disc'
    if (v === 'disc') setDiscTab(prefs.discTab)
    root.scrollTop = scrollPos[v] || 0
    fitHeader()
  }

  // Some Lumiverse layouts (its desktop one on a tablet, say) hand the home area more room
  // than the screen shows, so the right edge (🔍, the last column) ends up off-screen.
  // Measure what's actually visible and fit inside it, whatever the cause.
  function fitViewport() {
    if (!root.isConnected) return
    for (const k of ['width', 'height', 'right', 'bottom']) root.style.removeProperty(k)
    const r = root.getBoundingClientRect()
    if (!r.width || !root.offsetWidth) return
    const de = document.documentElement
    const vw = de.clientWidth || window.innerWidth
    const vh = window.innerHeight || de.clientHeight
    // Rendered px per layout px: Lumiverse's UI scale zooms the whole page.
    const sx = r.width / root.offsetWidth || 1
    const sy = root.offsetHeight ? r.height / root.offsetHeight : sx
    if (r.right > vw + 1) { root.style.right = 'auto'; root.style.width = `${Math.max(240, (vw - Math.max(0, r.left)) / sx)}px` }
    if (r.bottom > vh + 1) { root.style.bottom = 'auto'; root.style.height = `${Math.max(240, (vh - Math.max(0, r.top)) / sy)}px` }
    sizeRoot()
  }

  // Lumiverse can float things over the top corners (its quick toolbar, widgets). If one
  // covers any part of our header buttons, or the start of the title, pad the header so
  // ours move clear of it.
  function fitHeader() {
    if (!root.isConnected || document.querySelector('.jh-modal, .jh-sheet-wrap')) return
    root.style.removeProperty('--jh-safe-l')
    root.style.removeProperty('--jh-safe-r')
    const head = $(`[data-view="${state.view}"] .jh-top`)
    if (!head) return
    const btns = head.querySelectorAll('.jh-iconbtn')
    if (!btns.length) return
    const vw = document.documentElement.clientWidth || window.innerWidth
    const scale = head.offsetWidth ? head.getBoundingClientRect().width / head.offsetWidth || 1 : 1
    const foreignAt = (x, y) => {
      if (x < 0 || y < 0 || x >= vw) return null
      const el = document.elementFromPoint(x, y)
      if (!el || root.contains(el) || el.closest('.jh-modal, .jh-sheet-wrap, .jh-toast, [role="dialog"]')) return null
      let box = el
      let rect = el.getBoundingClientRect()
      while (box.parentElement && box.parentElement !== document.body) {
        const pr = box.parentElement.getBoundingClientRect()
        if (pr.width > vw * 0.4 || pr.height > 160) break
        box = box.parentElement; rect = pr
      }
      return rect.width && rect.width <= vw * 0.4 && rect.height <= 160 ? rect : null
    }
    // Sample a 3×3 grid over each area: a toolbar covering just a corner still counts.
    const blockers = (rects) => {
      const found = []
      for (const r of rects) {
        if (!r || !r.width || r.bottom < 0) continue
        for (const fx of [0.12, 0.5, 0.88]) {
          for (const fy of [0.15, 0.5, 0.85]) {
            const b = foreignAt(r.left + r.width * fx, r.top + r.height * fy)
            if (b) found.push(b)
          }
        }
      }
      return found
    }
    const first = btns[0]
    const last = btns[btns.length - 1]
    const fr = first.getBoundingClientRect()
    const title = head.querySelector('.jh-title')
    const tr = title && title.getBoundingClientRect()
    const titleStart = tr && tr.width ? { left: tr.left, top: tr.top, width: Math.min(tr.width, 96), height: tr.height, bottom: tr.bottom } : null
    const left = blockers([fr, titleStart])
    if (left.length) {
      const edge = Math.max(...left.map((b) => b.right))
      root.style.setProperty('--jh-safe-l', `${Math.ceil((edge + 8 - fr.left) / scale)}px`)
    }
    if (last !== first) {
      const lr = last.getBoundingClientRect()
      const right = blockers([lr])
      if (right.length) {
        const edge = Math.min(...right.map((b) => b.left))
        root.style.setProperty('--jh-safe-r', `${Math.ceil((lr.right + 8 - edge) / scale)}px`)
      }
    }
  }
  const fitAll = () => { fitViewport(); fitHeader() }
  function openDiscover() {
    if (location.hash !== '#discover') {
      history.pushState({ ...(history.state && typeof history.state === 'object' ? history.state : {}), jhView: 'disc' }, '', `${location.pathname}${location.search}#discover`)
    }
    setView('disc')
  }
  function closeDiscover() {
    if (location.hash === '#discover' && history.state && history.state.jhView === 'disc') { history.back(); return }
    if (location.hash === '#discover') history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    setView('home')
  }
  const applyHashView = () => { if (root.isConnected) setView(location.hash === '#discover' ? 'disc' : 'home') }

  // ───────────── Detail modals ─────────────
  function modalShell(title) {
    const modal = ctx.ui.showModal({ title, width: 760, maxHeight: Math.max(480, window.innerHeight - 40) })
    modal.root.classList.add('jh-modal')
    modal.root.addEventListener('error', onImgError, true)
    // Lumiverse pads the modal body; on a phone, styled notes reach into that padding.
    const host = modal.root.parentElement
    if (host) {
      const hs = getComputedStyle(host)
      modal.root.style.setProperty('--jh-mpad-l', `${parseFloat(hs.paddingLeft) || 0}px`)
      modal.root.style.setProperty('--jh-mpad-r', `${parseFloat(hs.paddingRight) || 0}px`)
    }
    return modal
  }

  function injectRich(target, html) {
    target.innerHTML = ''
    try { ctx.dom.inject(target, html) } catch { target.textContent = stripHtml(html) }
  }

  // Horizontal extent of what the notes draw, in frame pixels. Anything inside a box that
  // clips or scrolls its overflow only counts as that box.
  function notesSpan(doc, box) {
    const win = doc.defaultView
    let lo = Infinity
    let hi = -Infinity
    let n = 0
    const stack = [box]
    while (stack.length && n++ < 4000) {
      const el = stack.pop()
      const r = el.getBoundingClientRect()
      if (r.width || r.height) { lo = Math.min(lo, r.left); hi = Math.max(hi, r.right) }
      if (el !== box && win.getComputedStyle(el).overflowX !== 'visible') continue
      for (const c of el.children) stack.push(c)
    }
    return { lo: Math.min(lo, 0), hi: Math.max(hi, doc.documentElement.scrollWidth) }
  }

  // Creators lay their notes out for JanitorAI's (or Chub's) page, which on a phone is
  // wider than this sheet. A layout that comes out a little too wide is scaled down to
  // fit, the way a phone browser fits a wide page, rather than spilling off both sides.
  function fitNotesWidth(doc, box) {
    box.style.removeProperty('zoom')
    const w = doc.documentElement.clientWidth
    if (!w) return
    let s = notesSpan(doc, box)
    let z = 1
    // Part of a layout grows into the room zoom gives it, so it can take a few rounds.
    for (let round = 0; round < 5 && s.hi - s.lo > w + 1; round++) {
      z = Math.floor(z * (w / (s.hi - s.lo)) * 1000) / 1000
      // Made for a desktop screen, or it overflows however small it gets: leave it be,
      // rather than shrink it past reading.
      if (z < 0.6) { box.style.removeProperty('zoom'); return }
      box.style.zoom = String(z)
      s = notesSpan(doc, box)
    }
    if (s.hi - s.lo > w + 1) box.style.removeProperty('zoom')
  }

  // A picture squeezed into a sliver beside text in a flex row (a row with no flex-shrink:0 on
  // the picture) gets its own width back, up to 45% of the row.
  function unsquashMedia(doc, box, done) {
    const win = doc.defaultView
    const all = box.getElementsByTagName('*')
    for (let i = 0; i < all.length && i < 4000; i++) {
      const el = all[i]
      const p = el.parentElement
      if (done.has(el) || !p) continue
      const ps = win.getComputedStyle(p)
      if (!/flex$/.test(ps.display) || !ps.flexDirection.startsWith('row') || ps.flexWrap !== 'nowrap') continue
      if (String(el.textContent || '').trim()) continue
      const cs = win.getComputedStyle(el)
      if (cs.flexShrink === '0' || cs.position === 'absolute' || cs.position === 'fixed') continue
      if (!el.matches('img,svg,video,picture') && !el.querySelector('img,svg,video,picture') && cs.backgroundImage === 'none') continue
      if (![...p.children].some((c) => c !== el && String(c.textContent || '').trim())) continue
      const prev = [el.style.getPropertyValue('flex-shrink'), el.style.getPropertyPriority('flex-shrink')]
      const w0 = el.getBoundingClientRect().width
      el.style.setProperty('flex-shrink', '0', 'important')
      const w1 = el.getBoundingClientRect().width
      if (w1 < w0 * 1.25 + 4) { el.style.setProperty('flex-shrink', prev[0], prev[1]); continue } // wasn't squeezed: put it back
      done.add(el)
      if (w1 > p.clientWidth * 0.45) el.style.setProperty('max-width', '45%')
    }
  }

  // Grows the notes frame to its content, as images, fonts and <details> change it, and
  // keeps the creator's layout inside the frame's width.
  function fitFrame(frame, onEmpty) {
    let last = 0
    let grows = 0
    let ro = null
    let checked = false
    let fitW = -1
    let queued = false
    const fixed = new WeakSet()
    const measure = () => {
      if (!frame.isConnected) { if (ro) ro.disconnect(); return }
      const doc = frame.contentDocument
      const box = doc && doc.getElementById('jh-notes')
      if (!box) return
      const h = Math.min(30000, Math.ceil(box.getBoundingClientRect().height))
      if (Math.abs(h - last) <= 2) return
      if (h > last && ++grows > 60) { if (ro) ro.disconnect(); return } // runaway layout
      last = h
      frame.style.height = `${Math.max(h, 24)}px`
    }
    const relayout = () => {
      queued = false
      const doc = frame.isConnected && frame.contentDocument
      const box = doc && doc.getElementById('jh-notes')
      if (!box) return
      try {
        fitW = doc.documentElement.clientWidth
        unsquashMedia(doc, box, fixed)
        fitNotesWidth(doc, box)
      } catch { /* layout help only: never block the notes */ }
      measure()
    }
    const soon = () => { if (!queued) { queued = true; requestAnimationFrame(relayout) } }
    const onResize = () => {
      const doc = frame.contentDocument
      if (doc && doc.documentElement.clientWidth !== fitW) soon()
      else measure()
    }
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument
      const box = doc && doc.getElementById('jh-notes')
      if (!box) return
      relayout()
      if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(onResize); ro.observe(box) }
      doc.addEventListener('load', soon, true)
      doc.addEventListener('toggle', soon, true)
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(soon, () => {})
      for (const ms of [150, 700, 2000, 4500]) setTimeout(soon, ms)
      // A theme that only makes sense on its own site can hide everything: fall back to plain.
      setTimeout(() => {
        if (checked || !frame.isConnected) return
        checked = true
        if (box.getBoundingClientRect().height < 4 || !String(box.innerText || '').trim() && !box.querySelector('img')) onEmpty()
      }, 900)
    })
  }

  function notesFrame(el, src, name, onEmpty, jai = false) {
    const cs = getComputedStyle(el)
    const th = {
      color: cssVal(cs.color, '#eee'),
      font: cssVal(cs.fontFamily, 'system-ui, sans-serif'),
      size: cssVal(cs.fontSize, '15px'),
      scheme: cssVal(cs.colorScheme, 'normal'),
      border: 'rgba(140,140,150,.35)',
    }
    const vh = Math.min(window.innerHeight || 800, 900)
    const frame = document.createElement('iframe')
    frame.className = 'jh-notes-frame'
    frame.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox')
    frame.setAttribute('referrerpolicy', 'no-referrer')
    frame.setAttribute('title', 'Creator notes')
    const fonts = new Set()
    const body = frameBody(src, name, vh, fonts)
    frame.srcdoc = frameDoc(body, th, fonts, jai || JAI_MARK.test(src))
    fitFrame(frame, onEmpty)
    el.innerHTML = ''
    el.appendChild(frame)
  }

  // Creator notes: the creator's own styling by default, or a clean plain view.
  // jai: the notes come from JanitorAI (directly, or archived by JannyAI or Datacat).
  function renderNotes(el, src, name, fallback = '', jai = false) {
    if (!el || !el.isConnected) return false
    const plain = richNotes(src, name) || fallback
    if (!plain) return false
    const styled = hasStyling(src)
    const head = el.closest('.jh-d-section') && el.closest('.jh-d-section').querySelector('h4')
    let btn = head && head.querySelector('[data-notemode]')
    if (styled && head && !btn) {
      btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'jh-notemode'
      btn.dataset.notemode = ''
      btn.addEventListener('click', () => {
        prefs.notesStyle = prefs.notesStyle === 'plain' ? 'styled' : 'plain'
        savePrefs()
        const last = el.__jhNotes
        if (last) renderNotes(el, last.src, last.name, last.fallback, last.jai)
      })
      head.appendChild(btn)
    }
    if (btn) btn.hidden = !styled
    el.__jhNotes = { src, name, fallback, jai }
    const section = el.closest('.jh-d-section')
    const showPlain = () => {
      injectRich(el, plain)
      el.classList.remove('framed')
      if (section) section.classList.remove('notes-framed')
      if (btn) { btn.textContent = '✨ Styled'; btn.title = 'Show the creator’s own styling' }
    }
    if (styled && prefs.notesStyle !== 'plain') {
      try {
        notesFrame(el, src, name, showPlain, jai)
        el.classList.add('framed')
        if (section) section.classList.add('notes-framed')
        if (btn) { btn.textContent = 'Aa Plain'; btn.title = 'Show plain text' }
        return true
      } catch { /* fall through to plain */ }
    }
    showPlain()
    return true
  }

  // Sheet details as JanitorAI lays them out: label over value, in boxes (Janitor look only).
  const factsHtml = (facts) => (facts.length ? `<div class="jh-d-facts">${facts.map(([k, v]) => `<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>` : '')
  function paintSheetHeart(b, on, label) {
    b.classList.toggle('on', on)
    b.setAttribute('aria-pressed', String(on))
    b.setAttribute('aria-label', label)
    b.title = label
  }
  function popHeart(b, on) {
    b.classList.remove('pop')
    if (on) { void b.offsetWidth; b.classList.add('pop') }
  }
  // Datacat's cards name the creator by their JanitorAI profile link.
  const JAI_PROFILE = /^https:\/\/(?:www\.)?janitorai\.com\/profiles\/([0-9a-f-]{36})\/?$/i
  const byLine = (creator) => {
    const v = String(creator || '').trim()
    if (!v) return ''
    if (JAI_PROFILE.test(v)) return `<div class="jh-d-by">by: <a href="${esc(v)}" target="_blank" rel="noopener noreferrer">their JanitorAI profile ↗</a></div>`
    if (/^https?:\/\//i.test(v)) return `<div class="jh-d-by">by: <a href="${esc(v)}" target="_blank" rel="noopener noreferrer">the creator’s page ↗</a></div>`
    return `<div class="jh-d-by">by: <b>@${esc(v)}</b></div>`
  }
  // …and JanitorAI knows the name behind the link, if it still has the bot.
  function creatorName(el, c) {
    const m = JAI_PROFILE.exec(String((c && c.creator) || '').trim())
    const jid = m && jaiIdOf(c)
    if (!el || !jid) return
    jaDetail(jid).then((d) => {
      const name = decodeEntities(d.creator_name || '').trim()
      if (!name || !el.isConnected || (d.creator_id && String(d.creator_id).toLowerCase() !== m[1].toLowerCase())) return
      const a = el.querySelector('a')
      a.textContent = `@${name}`
      a.classList.add('jh-d-byname')
    }, () => { /* keep the link */ })
  }

  const tagSpan = (t) => chipHtml(String(t))

  // A sheet takes its bot's tag theme, and the theme's effect falls over it while it's open.
  function themeSheet(r, tags) {
    const t = themeOf(tags)
    if (!t) { delete r.dataset.jt; return }
    r.dataset.jt = t.id
    const fx = themeColors(t).fx
    const old = r.querySelector(':scope > .jh-fx')
    if (old && old.dataset.fx === fx) return
    if (old) old.remove()
    if (!THEME_FX[fx]) return
    const glyph = THEME_FX[fx][1]
    const box = document.createElement('div')
    box.className = `jh-fx ${fx}`
    box.dataset.fx = fx
    box.setAttribute('aria-hidden', 'true')
    const n = fx === 'snow' ? 34 : 18
    let html = ''
    for (let i = 0; i < n; i++) {
      const size = fx === 'snow' ? 3 + Math.random() * 5 : 12 + Math.random() * 10
      html += `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--s:${size.toFixed(1)}px;--o:${(0.45 + Math.random() * 0.5).toFixed(2)};--d:${(6 + Math.random() * 7).toFixed(1)}s;--w:-${(Math.random() * 12).toFixed(1)}s;--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--r:${fx === 'snow' ? 0 : Math.round(Math.random() * 540 - 270)}deg">${glyph}</i>`
    }
    box.innerHTML = html
    r.appendChild(box)
  }

  // Installed character card. Works from a summary row or just { id, name }.
  async function openLocal(it) {
    const modal = modalShell(it.name || 'Character')
    const r = modal.root
    r.classList.add('jh-dsheet')
    if (it.tags) themeSheet(r, it.tags)
    const heroInfo = (c) => {
      const alts = c.has_alternate_greetings || (Array.isArray(c.alternate_greetings) && c.alternate_greetings.length)
      const facts = [
        c.created_at && timeAgo(c.created_at) && ['Added', timeAgo(c.created_at)],
        c.updated_at && timeAgo(c.updated_at) && ['Updated', timeAgo(c.updated_at)],
        Array.isArray(c.alternate_greetings) && c.alternate_greetings.length ? ['Greetings', String(c.alternate_greetings.length + 1)] : alts && ['Greetings', 'Several'],
      ].filter(Boolean)
      return `
      <div class="jh-d-name">${esc(c.name || it.name || '')}</div>
      <div class="jh-d-byrow">${byLine(c.creator)}<button type="button" class="jh-heart jh-d-heart" data-a="fav">${HEART_SVG}</button></div>
      <div class="jh-d-stats">${c.created_at ? `<span>Added ${esc(timeAgo(c.created_at))}</span>` : ''}${c.updated_at ? `<span>Updated ${esc(timeAgo(c.updated_at))}</span>` : ''}${alts ? '<span>Alt greetings</span>' : ''}</div>
      ${factsHtml(facts)}
      <div class="jh-d-tags">${(c.tags || []).map(tagSpan).join('')}</div>`
    }
    // The heart is Lumiverse's own favourite, the same as on Home's cards.
    const wireFav = () => {
      const b = r.querySelector('[data-a="fav"]')
      if (!b) return
      const paint = () => { const on = state.mine.favorites.includes(it.id); paintSheetHeart(b, on, heartLabel(on)) }
      paint()
      b.addEventListener('click', () => { const on = !state.mine.favorites.includes(it.id); setFavorite(it.id, on); paint(); popHeart(b, on) })
    }
    r.innerHTML = `
      <div class="jh-d-hero">
        <img class="jh-d-img" src="${esc(avatarUrl(it.id, 'lg'))}" alt="" data-fb="${esc(initial(it.name))}">
        <div class="jh-d-info">
          <div data-hero>${heroInfo(it)}</div>
          <div class="jh-d-actions" data-actions>
            <button class="jh-btn primary" data-a="new">Start a new chat</button>
            <button class="jh-btn" data-a="profile">Character page</button>
          </div>
          <div class="jh-d-last" data-last></div>
        </div>
      </div>
      <div class="jh-d-section" data-notes-wrap hidden><h4>Creator notes</h4><div class="jh-d-notes" data-notes></div></div>
      <div class="jh-d-section" data-desc-wrap hidden><h4>Description</h4><div class="jh-d-notes pre" data-desc></div></div>`
    wireFav()
    r.querySelector('[data-a="new"]').addEventListener('click', async (e) => {
      const btn = e.currentTarget
      btn.disabled = true
      try { await startNewChat(it.id, it.name); modal.dismiss() } catch (err) { toast('error', `Couldn’t start chat: ${err.message}`); btn.disabled = false }
    })
    r.querySelector('[data-a="profile"]').addEventListener('click', () => { modal.dismiss(); openProfile(it.id) })

    const [preview, full] = await Promise.allSettled([
      api(`/characters/${encodeURIComponent(it.id)}/homepage-preview`),
      api(`/characters/${encodeURIComponent(it.id)}`),
    ])
    if (!r.isConnected) return
    const last = preview.status === 'fulfilled' && preview.value ? preview.value.last_chat : null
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
      themeSheet(r, c.tags)
      r.querySelector('[data-hero]').innerHTML = heroInfo({ ...it, ...c })
      wireFav()
      creatorName(r.querySelector('[data-hero] .jh-d-by'), c)
      if (c.creator_notes && c.creator_notes.trim()) {
        const wrap = r.querySelector('[data-notes-wrap]')
        wrap.hidden = false
        wrap.hidden = !renderNotes(r.querySelector('[data-notes]'), c.creator_notes, c.name || it.name, '', fromJai(c))
        restoreNotes(c).then((got) => {
          if (!got) return
          if (r.isConnected) renderNotes(r.querySelector('[data-notes]'), got.notes, c.name || it.name, '', true)
          toast('info', `Restored the creator’s original notes from ${got.from}. Datacat’s copy had lost their styling.`)
        }, (err) => console.warn('[Janitor Home] couldn’t restore the original notes', err))
      }
      offerBooks(r.querySelector('[data-actions]'), c, () => r.isConnected).catch((err) => console.warn('[Janitor Home] closed lorebook check failed', err))
      const desc = stripHtml(c.description || '')
      if (desc) {
        r.querySelector('[data-desc-wrap]').hidden = false
        r.querySelector('[data-desc]').textContent = desc.length > 2500 ? desc.slice(0, 2500) + '…' : desc
      }
    } else if (full.status === 'rejected') {
      toast('error', `Couldn’t load that character: ${full.reason && full.reason.message}`)
    }
  }

  function importRemote(it) {
    if (it.source === 'datacat') return dcImport(it)
    if (it.source === 'janitor') return janitorImport(it)
    if (it.source === 'janny') return jannyImport(it)
    return urlImport(it.importUrl)
  }

  function showCreator(it) {
    state.browseCreator = { src: it.source, ref: it.creatorRef || it.creator, name: it.creator || it.creatorRef }
    if (prefs.source !== it.source) {
      prefs.source = it.source
      state.dcProblem = null
      if (!SOURCES[it.source].feeds.some((x) => x.id === prefs.feed)) prefs.feed = SOURCES[it.source].feeds[0].id
      recs.stale = true
    }
    prefs.discTab = 'browse'
    savePrefs()
    if (state.view !== 'disc') openDiscover()
    else setDiscTab('browse')
  }

  async function openRemote(it) {
    itemIndex.set(it.key, it)
    learn(it, 'peek')
    const modal = modalShell(it.name)
    const r = modal.root
    const stats = []
    if (it.chats) stats.push(`💬 ${fmtNum(it.chats)} chats`)
    if (it.msgs) stats.push(`✉️ ${fmtNum(it.msgs)} messages`)
    if (it.msgsPerChat) stats.push(`↩︎ ${it.msgsPerChat.toFixed(1)} msg/chat`)
    if (it.stars) stats.push(`⭐ ${fmtNum(it.stars)}`)
    if (it.tokens) stats.push(`📄 ${fmtNum(it.tokens)} tokens`)
    if (it.created && timeAgo(it.created)) stats.push(`Published ${timeAgo(it.created)}`)
    // The Janitor look shows these as JanitorAI does: counts on the portrait, the rest in boxes.
    const pill = [it.chats ? `<span title="Chats">${ICONS.chat} ${fmtNum(it.chats)}</span>` : '', it.tokens ? `<span title="Tokens">${ICONS.doc} ${fmtNum(it.tokens)}</span>` : ''].join('')
    const facts = [
      it.msgs && ['Messages', fmtNum(it.msgs)],
      it.msgsPerChat && ['Per chat', `${it.msgsPerChat.toFixed(1)} msgs`],
      it.stars && ['Stars', fmtNum(it.stars)],
      it.created && timeAgo(it.created) && ['Published', timeAgo(it.created)],
      it.nsfw && ['Rating', '🔞 NSFW'],
    ].filter(Boolean)
    const siteName = SOURCES[it.source].label
    const by = it.source === 'janny' ? 'from <b>JanitorAI</b>, archived by JannyAI' : it.creator ? `by: <b>@${esc(it.creator)}</b>` : `from <b>${esc(siteName)}</b>`
    const canCreator = it.source === 'janitor' ? !!it.creatorRef : it.source !== 'janny' && (it.creatorRef || it.creator)
    r.classList.add('jh-dsheet')
    r.innerHTML = `
      <div class="jh-d-hero">
        <div class="jh-d-imgwrap">${it.img ? `<img class="jh-d-img" src="${esc(it.img)}" alt="" referrerpolicy="no-referrer" data-fb="${esc(initial(it.name))}"${it.imgHi && it.imgHi !== it.img ? ` data-hi="${esc(it.imgHi)}"` : ''}>` : '<div class="jh-d-img jh-noimg">?</div>'}${scorePill(it.score)}${pill ? `<div class="jh-d-pill">${pill}</div>` : ''}</div>
        <div class="jh-d-info">
          <div class="jh-d-name">${esc(it.name)}</div>
          <div class="jh-d-byrow"><div class="jh-d-by" data-by>${by}</div><button type="button" class="jh-heart jh-d-heart" data-a="heart">${HEART_SVG}</button></div>
          <div class="jh-d-stats">${stats.map((s) => `<span>${esc(s)}</span>`).join('')}${it.nsfw ? '<span>🔞 NSFW</span>' : ''}</div>
          ${factsHtml(facts)}
          <div class="jh-d-tags">${(it.tags || []).map(chipHtml).join('')}</div>
          <div class="jh-d-actions">
            <button class="jh-btn primary" data-a="import"></button>
            <button class="jh-btn" data-a="chat" hidden>Start a new chat</button>
            <div class="jh-d-row">
              <button class="jh-btn gold" data-a="save"></button>
              <a class="jh-btn" href="${esc(it.page)}" target="_blank" rel="noopener noreferrer">Open on ${esc(siteName)} ↗</a>
            </div>
            ${canCreator ? `<button class="jh-btn" data-a="creator">More from @${esc(it.creator || it.creatorRef)}</button>` : ''}
            <button class="jh-btn" data-a="ja-creator" hidden></button>
          </div>
        </div>
      </div>
      <div class="jh-d-section"><h4>${it.source === 'chub' || it.source === 'janitor' ? 'Creator notes' : 'Description'}</h4><div class="jh-d-notes" data-notes>${esc(it.desc) || '…'}</div></div>`
    themeSheet(r, it.tags)

    upgradeImgs(r, true)
    const importBtn = r.querySelector('[data-a="import"]')
    const chatBtn = r.querySelector('[data-a="chat"]')
    const saveBtn = r.querySelector('[data-a="save"]')
    // The Janitor look's heart is the Save button, as JanitorAI's heart is its favourite.
    const heartBtn = r.querySelector('[data-a="heart"]')
    const paintSave = () => {
      const on = isSaved(it.key)
      saveBtn.textContent = on ? '🔖 Saved ✓' : '🔖 Save'
      paintSheetHeart(heartBtn, on, on ? 'Saved — tap to remove from your shelf' : 'Save to your shelf')
    }
    paintSave()
    saveBtn.addEventListener('click', () => { setSaved(it, !isSaved(it.key)); paintSave() })
    heartBtn.addEventListener('click', () => { const on = !isSaved(it.key); setSaved(it, on); paintSave(); popHeart(heartBtn, on) })
    const creatorBtn = r.querySelector('[data-a="creator"]')
    if (creatorBtn) creatorBtn.addEventListener('click', () => { modal.dismiss(); showCreator(it) })

    let hintEl = null
    // hint(text, ...links): a link is { href, label } (opens a tab) or { label, onClick } (an inline button).
    const hint = (text, ...links) => {
      if (!hintEl) { hintEl = document.createElement('p'); hintEl.className = 'jh-d-hint'; chatBtn.after(hintEl) } // right under the button it explains
      hintEl.textContent = text
      for (const [i, link] of (text ? links.filter(Boolean) : []).entries()) {
        let el
        if (link.href) {
          el = document.createElement('a')
          el.href = link.href; el.target = '_blank'; el.rel = 'noopener noreferrer'
        } else {
          el = document.createElement('button')
          el.type = 'button'; el.className = 'jh-linkbtn'
          el.addEventListener('click', link.onClick)
        }
        el.textContent = link.label
        hintEl.append(i ? ' · ' : ' ', el)
      }
      hintEl.hidden = !text
    }
    const setImported = (localId) => {
      importBtn.textContent = '✅ In your library — open page'
      importBtn.classList.remove('primary')
      importBtn.disabled = false
      importBtn.dataset.local = localId
      chatBtn.hidden = false
      chatBtn.classList.add('primary')
      chatBtn.dataset.local = localId
    }
    let needsCheck = false

    // What JAR can read for this bot (hidden definition, closed lorebooks): its JanitorAI details, once JAR answered.
    let jarFor = null
    let sheetD = null // the bot's JanitorAI details, once loaded
    const useArchive = { label: 'Use JannyAI’s archive instead', onClick: () => runImport() }
    const skipBooks = { label: 'Import without them', onClick: () => runImport() }
    const paintJar = (why = '') => {
      importBtn.disabled = false
      importBtn.classList.add('primary')
      importBtn.textContent = '🔓 Import with JAR'
      const hidden = !jaHasDefinition(jarFor)
      const titles = closedBooks(jarFor)
      const what = hidden && titles.length ? `The creator hid this definition and ${titles.length === 1 ? 'a closed lorebook' : `${titles.length} closed lorebooks`}. JAR, on your PC, can read them`
        : hidden ? 'The creator hid this definition. JAR, on your PC, can read it'
          : `This bot has ${titles.length === 1 ? 'a closed lorebook' : `${titles.length} closed lorebooks`} (${titles.map((t) => `“${t}”`).join(', ')}). JAR, on your PC, can read ${titles.length === 1 ? 'it' : 'them'}`
      const how = titles.length
        ? ': it opens a short chat with the bot on your JanitorAI account and deletes it afterwards, then its AI rebuilds the lorebook entries. Only entries that chat brings up can be recovered. Usually takes a minute or two.'
        : ': it opens a short chat with the bot on your JanitorAI account, then deletes the chat. Usually takes about a minute.'
      hint(`${why ? `${why} ` : ''}${what}${how}`, hidden ? useArchive : skipBooks)
    }
    function runJar() {
      const t = ticker(importBtn, 'Starting JAR…')
      runImport(() => jarImport(it, jarFor, t.step).finally(t.stop), { jar: true })
    }

    // JannyAI's Cloudflare wall: its check only unlocks jannyai.com inside the user's own browser, so
    // the card comes back the long way: open JannyAI, pass the check, tap Download, pick the file here.
    let wall = null // { page, step: 'open' | 'pick' }
    let picked = null // a file whose card names a different bot, waiting for "import anyway"
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.png,image/png,.json,application/json'
    picker.hidden = true
    picker.dataset.a = 'pick-file'
    r.appendChild(picker)
    const pickFile = () => { picker.value = ''; picker.click() }
    const openJannyLink = () => wall && { href: wall.page, label: wall.step === 'open' ? 'Open on JannyAI ↗' : 'Open JannyAI again ↗' }
    const paintWall = (why = '') => {
      picked = null
      importBtn.disabled = false
      importBtn.classList.add('primary')
      if (wall.step === 'open') {
        importBtn.textContent = '🛡 Pass JannyAI’s Cloudflare check'
        hint(`${why ? `${why} ` : ''}Tap the button to open the bot on JannyAI. Pass the check there and tap Download, then come back and pick the file it saved.`,
          { label: 'Already downloaded it? Pick the file', onClick: pickFile })
      } else {
        importBtn.textContent = '📥 Pick the card you downloaded'
        hint(`${why ? `${why} ` : ''}On JannyAI, pass the check and tap Download. Then tap the button and pick the PNG it saved (usually in Downloads).`, openJannyLink())
      }
    }
    function openJanny() {
      // Opened blank first so the opener link can be cut before JannyAI loads (it never gets a handle on Lumiverse).
      const w = window.open('', 'jh-jannyai', 'popup=yes,width=520,height=780')
      if (w) {
        try { w.opener = null; w.location.replace(wall.page) } catch { w.location = wall.page }
      }
      wall.step = 'pick'
      paintWall()
      if (!w) hint('Your browser blocked the new window. Open JannyAI with this link instead, pass the check and tap Download, then pick the file here.', { href: wall.page, label: 'Open on JannyAI ↗' })
    }
    picker.addEventListener('change', async () => {
      const file = picker.files && picker.files[0]
      if (!file) return
      importBtn.disabled = true
      importBtn.textContent = 'Reading the card…'
      let got
      try { got = await readCardFile(file) } catch (e) {
        paintWall()
        hint(e.message, { label: 'Pick another file', onClick: pickFile }, openJannyLink())
        return
      }
      if (!r.isConnected) return
      if (!cardMatches(got.card, it)) {
        picked = got
        const name = String(got.card.data.name).trim()
        importBtn.disabled = false
        importBtn.textContent = `Import “${name.length > 28 ? `${name.slice(0, 27)}…` : name}” anyway`
        hint(`That file holds “${name}”, not “${it.name}”.`, { label: 'Pick another file', onClick: pickFile }, openJannyLink())
        return
      }
      runImport(() => fileImport(got, it))
    })

    if (imported[it.key]) setImported(imported[it.key])
    else if (jannyWalls[it.key]) { wall = { page: jannyWalls[it.key], step: 'pick' }; paintWall('Last time, JannyAI’s Cloudflare wall blocked the automatic import.') }
    else importBtn.textContent = '⬇ Import to Lumiverse'

    async function runImport(job = () => importRemote(it), opts = {}) {
      importBtn.disabled = true
      importBtn.textContent = 'Importing…'
      hint('')
      try {
        const { ch, avatarOk, books, bookErr } = await job()
        if (wall) { setJannyWall(it.key, null); wall = null; picked = null }
        imported[it.key] = ch.id
        // JannyAI and JanitorAI share IDs: it's the same bot under either source.
        const twin = it.source === 'janny' ? `janitor:${it.id}` : it.source === 'janitor' ? `janny:${it.id}` : ''
        if (twin) imported[twin] = ch.id
        writeJSON(IMPORTED_KEY, imported)
        learn(it, 'import')
        const nm = ch.name || it.name
        if (bookErr) toast('info', `${nm} imported, but its closed lorebooks didn’t come through: ${bookErr.message}`)
        else if (books) toast('success', `${nm} imported, with ${entriesPhrase(books)} from its closed lorebooks${avatarOk ? '' : ' (the picture didn’t come through)'}`)
        else toast(avatarOk ? 'success' : 'info', avatarOk ? `${nm} imported` : `${nm} imported — but the picture didn’t come through`)
        hint('')
        setImported(ch.id)
        // Closed lorebooks still to get: skipped, or the AI step failed.
        if (r.isConnected && !books && sheetD && closedBooks(sheetD).length) {
          offerBooks(importBtn.parentElement, { id: ch.id, name: nm }, () => r.isConnected, it.id)
        }
        refreshMarks(it.key)
        if (twin) refreshMarks(twin)
        state.mine.page = 1
        loadMine(); loadMineMeta()
      } catch (err) {
        importBtn.disabled = false
        if (opts.jar && r.isConnected) {
          toast('error', `Import with JAR failed: ${err.message.replace(/^JAR /, 'It ')}`)
          if (/proxy use/.test(err.message)) {
            const hidden = !jaHasDefinition(jarFor)
            jarFor = null
            importBtn.textContent = '⬇ Import to Lumiverse'
            hint(hidden ? `${err.message} Import can still look for an archived copy on JannyAI.` : `${err.message} Import still brings the bot and its public lorebooks.`)
          } else {
            paintJar()
            importBtn.textContent = '🔓 Try JAR again'
            hint(err.message, useArchive)
          }
          return
        }
        if (it.source === 'datacat' && err.verificationRequired) {
          needsCheck = true
          importBtn.textContent = '🛡 Complete Datacat security check'
          hint('Datacat wants a quick check before it hands over cards. Tap the button — it opens Datacat in a new tab or window. Finish there, come back, and the import carries on.')
          dcPrepareVerification().catch(() => { /* prepared again on tap */ })
          return
        }
        if (wall) { // the picked file didn't make it into Lumiverse
          toast('error', `Import failed: ${err.message}`)
          paintWall()
          hint(`Error: ${err.message}`, { label: 'Pick another file', onClick: pickFile }, openJannyLink())
          return
        }
        importBtn.textContent = '⬇ Retry import'
        if (err.jannyPage) {
          toast('info', 'JannyAI wants a Cloudflare check first')
          wall = { page: err.jannyPage, step: 'open' }
          setJannyWall(it.key, err.jannyPage)
          paintWall(err.message)
        } else {
          toast('error', `Import failed: ${err.message}`)
          hint(err.hidden ? err.message : `Error: ${err.message}`)
        }
      }
    }

    importBtn.addEventListener('click', () => {
      if (importBtn.dataset.local) { modal.dismiss(); openProfile(importBtn.dataset.local); return }
      if (picked) { const got = picked; runImport(() => fileImport(got, it)); return }
      if (wall) { if (wall.step === 'open') openJanny(); else pickFile(); return }
      if (jarFor) { runJar(); return }
      if (!needsCheck) { runImport(); return }
      const { popup, prep } = dcOpenVerification()
      if (!popup) { hint('Your browser blocked the Datacat window. Allow pop-ups for Lumiverse and tap again.'); return }
      importBtn.disabled = true
      importBtn.textContent = 'Waiting for the security check…'
      hint('Finish the check on Datacat, then come back here.')
      dcRunVerification(popup, prep).then(() => { needsCheck = false; runImport() }).catch((err) => {
        importBtn.disabled = false
        importBtn.textContent = '🛡 Complete Datacat security check'
        hint(err.message)
      })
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
    if (it.source === 'janny' || it.source === 'janitor') {
      if (it.source === 'janny' && it.fullDesc) renderNotes(notesEl, it.fullDesc, it.name, '', true)
      let d = null
      try { d = await jaDetail(it.id) } catch (e) {
        if (!r.isConnected) return
        if (it.source === 'janitor' && !imported[it.key] && !wall) hint(e.message)
        return
      }
      if (!r.isConnected || !d) return
      if (it.source === 'janitor') {
        const notes = decodeEntities(d.description || '')
        if (notes) renderNotes(notesEl, notes, it.name, esc(it.desc), true)
      }
      // JannyAI doesn't say who made it; JanitorAI does.
      const creator = decodeEntities(d.creator_name || '').trim()
      if (it.source === 'janny' && creator) {
        r.querySelector('[data-by]').innerHTML = `by: <b>@${esc(creator)}</b> <small>· archived by JannyAI</small>`
        if (d.creator_id) {
          const b = r.querySelector('[data-a="ja-creator"]')
          b.textContent = `More from @${creator} on JanitorAI`
          b.hidden = false
          b.addEventListener('click', () => { modal.dismiss(); showCreator({ source: 'janitor', creator, creatorRef: String(d.creator_id) }) })
        }
      }
      sheetD = d
      const hidden = !jaHasDefinition(d)
      const books = closedBooks(d).length
      if (!imported[it.key] && (hidden || books) && !importBtn.disabled && !wall) {
        const plain = it.source === 'janitor'
          ? 'The creator hid this definition on JanitorAI. Import will look for an archived copy on JannyAI.'
          : 'The creator has since hidden this definition on JanitorAI, so import has to use JannyAI’s archived copy, which Cloudflare often blocks.'
        if (hidden) hint(plain)
        // JAR on the user's PC can read what's hidden, unless the creator turned proxies off.
        const jar = jarCan(it, d) && await jarAvailable()
        if (r.isConnected && !imported[it.key] && !importBtn.disabled && !wall) {
          if (jar) { jarFor = d; paintJar() } else if (hidden && d.allow_proxy === false && jarState.ok) hint(`${plain} JAR can’t read this one: the creator turned off proxy use.`)
        }
      } else if (imported[it.key] && books && jarCan(it, d)) {
        // Installed already: its closed lorebooks can still be added.
        const local = await api(`/characters/${encodeURIComponent(imported[it.key])}`).catch(() => null)
        if (local && r.isConnected) offerBooks(importBtn.parentElement, local, () => r.isConnected, it.id)
      }
    } else if (it.source === 'chub') {
      try {
        const data = await remoteJson(`${CHUB_API}/api/characters/${it.id.split('/').map(encodeURIComponent).join('/')}?full=true`)
        const node = (data && data.node) || data
        const notes = (node && (node.description || (node.definition && node.definition.description))) || ''
        if (r.isConnected && notes) renderNotes(notesEl, notes, it.name, esc(it.desc))
      } catch { /* keep tagline */ }
    } else if (it.source === 'datacat') {
      const show = (txt) => { if (r.isConnected && txt) renderNotes(notesEl, txt, it.name, '', true) }
      show(it.fullDesc)
      try {
        const data = await dcJson(`/characters/${encodeURIComponent(it.id)}`)
        const c = data.character || data
        const fresh = dcItem(c)
        if (fresh) { it.cardPath = fresh.cardPath; it.avatarPath = fresh.avatarPath }
        const raw = [c.raw_description_html, c.rawDescriptionHtml, c.metadata && c.metadata.raw_description_html].find((v) => typeof v === 'string' && v.trim())
        show(String(raw || c.description || c.creatorNotes || c.tagline || ''))
      } catch { /* keep the summary */ }
    }
  }

  // ───────────── Filters sheet ─────────────
  function openFilters() {
    const src = prefs.source
    const draft = JSON.parse(JSON.stringify(prefs.filters[src]))
    const tagState = { q: '', list: [], hasMore: false, offset: 0, loading: false, error: '' }
    const wrap = document.createElement('div')
    wrap.className = 'jh-sheet-wrap'
    wrap.innerHTML = `<div class="jh-sheet-back" data-x></div>
      <div class="jh-sheet" role="dialog" aria-modal="true" aria-label="Filters">
        <div class="jh-sheet-head"><b>Filters</b><small>${esc(SOURCES[src].icon)} ${esc(SOURCES[src].label)}</small><button class="jh-iconbtn" data-x aria-label="Close">✕</button></div>
        <div class="jh-sheet-body"></div>
        <div class="jh-sheet-foot"><button class="jh-btn" data-reset>Reset</button><button class="jh-btn primary" data-apply>Apply</button></div>
      </div>`
    document.body.appendChild(wrap)
    const body = wrap.querySelector('.jh-sheet-body')
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true) }
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    document.addEventListener('keydown', onKey, true)
    cleanupSheet = close

    const stateOf = (v) => (draft.include.some((t) => t.v === v) ? 'inc' : draft.exclude.some((t) => t.v === v) ? 'exc' : '')
    const staticTags = () => src === 'janny'
      ? JANNY_TAG_ORDER.filter((id) => JANNY_TAGS[id]).map((id) => ({ v: String(id), n: JANNY_TAGS[id][0], e: JANNY_TAGS[id][1] }))
      : src === 'janitor'
        ? [...jaTags.values()].map((t) => ({ v: t.v, n: t.n, e: t.e || '' }))
        : CHUB_TAGS.map((t) => ({ v: t, n: t, e: TAG_EMOJI[t.toLowerCase()] || '' }))

    // Tags spotted in results, custom # tags included; what's on screen right now ranks first.
    const onPage = pageTagCounts(src)
    function spottedTags() {
      if (src === 'janny') return []
      const q = normTag(tagState.q)
      const main = new Set((src === 'datacat' ? tagState.list : staticTags()).map((t) => normTag(t.n)))
      const out = []
      for (const [k, [n, count, custom]] of Object.entries(tagSeen[src] || {})) {
        if (main.has(k) || (q && !k.includes(q))) continue
        if (src === 'datacat' && !custom && dcTagCache[k]) continue // official: it's in the list above
        if (src === 'janitor' && !custom && jaTags.has(k)) continue
        const e = tagEntry(src, n, !!custom)
        if (e) out.push({ ...e, e: '', c: src === 'datacat' || src === 'janitor' ? e.c : true, count, here: onPage.get(k) || 0 })
      }
      return out.sort((a, b) => b.here - a.here || b.count - a.count).slice(0, q ? 40 : 30)
    }
    const chipHtml = (t, count) => `<button class="jh-chip ${stateOf(t.v)}" data-ftag="${esc(t.v)}" data-fname="${esc(t.n)}"${t.c ? ' data-fc="1"' : ''}>${t.c ? '#' : t.e ? `${t.e} ` : ''}${esc(t.n)}${count ? `<small>· ${count.toLocaleString()}</small>` : ''}</button>`
    function tagChips() {
      let list
      const q = tagState.q.trim()
      if (src === 'datacat') {
        list = tagState.list
        if (q && !list.some((t) => normTag(t.n) === normTag(q))) list = [...list, { v: `#${normTag(q)}`, n: q, c: true }]
      } else {
        list = staticTags().filter((t) => !q || t.n.toLowerCase().includes(q.toLowerCase()))
        if (src === 'chub' && q && !list.some((t) => t.n.toLowerCase() === q.toLowerCase())) list.unshift({ v: q, n: q, e: '' })
        // JanitorAI can only filter its own tags; a custom one is matched on each page here.
        if (src === 'janitor' && q && normTag(q) && !list.some((t) => normTag(t.n) === normTag(q))) list.unshift({ v: `#${normTag(q)}`, n: q, c: true })
      }
      const chosen = [...draft.include, ...draft.exclude]
      const seen = new Set(chosen.map((t) => t.v))
      const main = [...chosen, ...list.filter((t) => !seen.has(t.v))].map((t) => chipHtml(t, t.count)).join('')
      const spotted = spottedTags().filter((t) => !seen.has(t.v))
      if (!spotted.length) return main
      const label = onPage.size ? 'Spotted in these results' : 'Spotted lately'
      return `${main}<div class="jh-fsub">${label}${src === 'datacat' || src === 'janitor' ? ' · custom tags are matched on each page' : ''}</div>${spotted.map((t) => chipHtml(t, t.here || t.count)).join('')}`
    }

    function render() {
      const sorts = SOURCES[src].sorts
      const scoreLabel = draft.minScore ? `≥ ${draft.minScore}%` : 'Any'
      body.innerHTML = `
        ${src === 'datacat' ? `<div class="jh-fsec"><h5>Min finish score <em data-scorelbl>${scoreLabel}</em></h5>
          <input class="jh-range" type="range" min="0" max="100" step="5" value="${Number(draft.minScore) || 0}" data-fscore aria-label="Minimum finish score"></div>` : ''}
        <div class="jh-fsec"><h5>Sort</h5><div class="jh-chips">${sorts.map((s) => `<button class="jh-chip ${draft.sort === s.id ? 'on' : ''}" data-fsort="${s.id}">${esc(s.label)}</button>`).join('')}</div></div>
        ${src !== 'datacat' ? `
          <div class="jh-fsec"><h5>Content</h5><div class="jh-chips"><button class="jh-chip ${!draft.sfw ? 'on' : ''}" data-fsfw="0">All</button><button class="jh-chip ${draft.sfw ? 'on' : ''}" data-fsfw="1">SFW only</button></div></div>
          <div class="jh-fsec"><h5>Length</h5><div class="jh-chips">${MIN_TOKENS.map((n) => `<button class="jh-chip ${Number(draft.minTokens) === n ? 'on' : ''}" data-ftok="${n}">${n ? `≥ ${fmtNum(n)} tokens` : 'Any'}</button>`).join('')}</div></div>` : ''}
        <div class="jh-fsec"><h5>Tags</h5><p>Tap once to include, twice to exclude, again to clear.</p>
          <input type="search" data-ftagq placeholder="Search tags…" value="${esc(tagState.q)}" autocomplete="off">
          <div class="jh-chips" data-ftags>${tagChips()}</div>
          <div data-ftagstatus style="margin-top:10px"></div></div>`
      renderTagStatus()
    }
    function renderTagStatus() {
      const el = body.querySelector('[data-ftagstatus]')
      if (!el) return
      if (src === 'janitor') { el.innerHTML = jaTagsLoad ? '<span style="opacity:.7">Loading tags…</span>' : ''; return }
      if (src !== 'datacat') { el.innerHTML = ''; return }
      el.innerHTML = tagState.loading ? '<span style="opacity:.7">Loading tags…</span>'
        : tagState.error ? `<span style="color:#ff9a9a">${esc(tagState.error)}</span>`
          : tagState.hasMore ? '<button class="jh-btn small" data-fmore>More tags</button>' : ''
    }
    function refreshTags() {
      const el = body.querySelector('[data-ftags]')
      if (el) el.innerHTML = tagChips()
      renderTagStatus()
    }
    let tagSeq = 0
    async function loadTags(reset) {
      if (src !== 'datacat') return
      const seq = ++tagSeq
      if (reset) { tagState.list = []; tagState.offset = 0 }
      tagState.loading = true; tagState.error = ''
      renderTagStatus()
      try {
        const res = await dcTags(tagState.q.trim(), tagState.offset)
        if (seq !== tagSeq) return
        tagState.list.push(...res.tags)
        tagState.offset += res.tags.length
        tagState.hasMore = res.hasMore
      } catch (e) {
        if (seq !== tagSeq) return
        tagState.error = e.message
      }
      tagState.loading = false
      refreshTags()
    }

    render()
    loadTags(true)
    if (src === 'janitor') {
      const load = ensureJaTags()
      renderTagStatus()
      load.then(() => { if (wrap.isConnected) refreshTags() })
    }

    let tq = 0
    wrap.addEventListener('input', (e) => {
      const t = e.target
      if (t.matches('[data-fscore]')) {
        draft.minScore = Number(t.value) || 0
        body.querySelector('[data-scorelbl]').textContent = draft.minScore ? `≥ ${draft.minScore}%` : 'Any'
      } else if (t.matches('[data-ftagq]')) {
        tagState.q = t.value
        clearTimeout(tq)
        if (src === 'datacat') tq = setTimeout(() => loadTags(true), 300)
        else refreshTags()
      }
    })
    wrap.addEventListener('click', (e) => {
      const t = e.target.closest('button, [data-x]')
      if (!t) return
      if (t.hasAttribute('data-x')) { close(); return }
      if (t.hasAttribute('data-reset')) {
        Object.assign(draft, defFilters(src))
        tagState.q = ''
        render(); loadTags(true); return
      }
      if (t.hasAttribute('data-apply')) {
        prefs.filters[src] = draft
        close()
        filtersChanged()
        return
      }
      if (t.hasAttribute('data-fmore')) { loadTags(false); return }
      if (t.dataset.fsort) { draft.sort = t.dataset.fsort; for (const b of body.querySelectorAll('[data-fsort]')) b.classList.toggle('on', b === t); return }
      if (t.dataset.fsfw !== undefined) { draft.sfw = t.dataset.fsfw === '1'; for (const b of body.querySelectorAll('[data-fsfw]')) b.classList.toggle('on', b === t); return }
      if (t.dataset.ftok !== undefined) { draft.minTokens = Number(t.dataset.ftok) || 0; for (const b of body.querySelectorAll('[data-ftok]')) b.classList.toggle('on', b === t); return }
      if (t.dataset.ftag !== undefined) {
        const v = t.dataset.ftag
        const n = t.dataset.fname
        const s = stateOf(v)
        const entry = t.dataset.fc ? { v, n, c: true } : { v, n }
        draft.include = draft.include.filter((x) => x.v !== v)
        draft.exclude = draft.exclude.filter((x) => x.v !== v)
        if (s === '') draft.include.push(entry)
        else if (s === 'inc') draft.exclude.push(entry)
        t.className = `jh-chip ${stateOf(v)}`
      }
    })
  }
  let cleanupSheet = null
  cleanups.push(() => { if (cleanupSheet) cleanupSheet() })

  // ───────────── Events ─────────────
  let qTimer = 0
  root.addEventListener('input', (e) => {
    const t = e.target
    if (!t.matches('[data-q]')) return
    const kind = t.dataset.q
    clearTimeout(qTimer)
    $(`[data-act="clear-${kind}"]`).hidden = !t.value
    if (kind === 'browse') { suggestTags(t.value); syncBrowseReset() }
    qTimer = setTimeout(() => {
      if (kind === 'mine') { state.mine.q = t.value.trim(); state.mine.page = 1; loadMine() }
      else { state.browseQ = t.value.trim(); if (prefs.discTab === 'browse') ensureList('browse') }
    }, 350)
  })

  root.addEventListener('change', (e) => {
    if (!e.target.matches('[data-bsort]')) return
    prefs.filters[prefs.source].sort = e.target.value
    filtersChanged()
  })

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const t = e.target
    if (t.matches('[data-char]')) { e.preventDefault(); e.stopPropagation(); openLocal({ id: t.dataset.char, name: t.dataset.name }).catch((err) => toast('error', err.message)); return }
    if (t.matches('[data-chat][role=button]')) { e.preventDefault(); openChat(t.dataset.chat) }
  })

  root.addEventListener('click', (e) => {
    const nameEl = e.target.closest('[data-char]')
    if (nameEl && root.contains(nameEl)) {
      openLocal({ id: nameEl.dataset.char, name: nameEl.dataset.name }).catch((err) => toast('error', err.message))
      return
    }
    const t = e.target.closest('button, [data-chat]')
    if (!t || !root.contains(t)) return
    const panel = t.closest('[data-panel]') && t.closest('[data-panel]').dataset.panel

    if (t.dataset.chat) { openChat(t.dataset.chat); return }
    if (t.dataset.rkey) {
      const it = itemIndex.get(t.dataset.rkey) || saved[t.dataset.rkey]
      if (it) openRemote(it).catch((err) => toast('error', err.message))
      return
    }
    if (t.dataset.src) { setSource(t.dataset.src); return }
    if (t.dataset.dtab) { setDiscTab(t.dataset.dtab); return }
    if (t.dataset.feed) { prefs.feed = t.dataset.feed; savePrefs(); renderDiscHead(); ensureList('feed'); return }
    if (t.dataset.hunt) { if (!t.disabled) huntAction(t.dataset.hunt); return }
    if (t.dataset.chipx) { removeChip(t.dataset.chipx); return }
    if (t.dataset.btag !== undefined) { toggleBrowseTag(t); return }
    if (t.dataset.ssrc) { state.savedSrc = t.dataset.ssrc; renderSaved(); return }
    if (t.dataset.sug !== undefined) { pickSuggestion(t).catch((err) => toast('error', err.message)); return }
    if (t.dataset.lsort) {
      // Tapping Shuffle again deals a fresh order.
      if (t.dataset.lsort === 'discover' && prefs.localSort === 'discover') { reshuffle(); return }
      prefs.localSort = t.dataset.lsort; savePrefs(); renderLocalSorts()
      state.mine.page = 1; loadMine(); return
    }
    if (t.dataset.tag !== undefined && panel === 'mine') {
      const set = state.mine.tags
      set.has(t.dataset.tag) ? set.delete(t.dataset.tag) : set.add(t.dataset.tag)
      t.classList.toggle('on')
      state.mine.page = 1; loadMine(); return
    }
    if (t.dataset.page && panel === 'mine') {
      const p = Number(t.dataset.page)
      if (!p || t.disabled) return
      state.mine.page = p
      loadMine()
      $('[data-panel="mine"]').scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (t.dataset.heart !== undefined && panel === 'mine') {
      const want = !state.mine.favorites.includes(t.dataset.heart)
      t.classList.remove('pop')
      if (want) { void t.offsetWidth; t.classList.add('pop') }
      setFavorite(t.dataset.heart, want)
      return
    }
    if (t.dataset.open !== undefined && panel === 'mine') {
      const it = state.mine.items[Number(t.dataset.open)]
      if (it) openLocal(it).catch((err) => toast('error', err.message))
      return
    }
    switch (t.dataset.act) {
      case 'tags-toggle': t.setAttribute('aria-expanded', String(t.parentElement.classList.toggle('open'))); break
      case 'classic': state.sessionHidden = true; sync(); toast('info', 'Classic home shown — open the Janitor Home drawer tab to switch back.'); break
      case 'discover': openDiscover(); break
      case 'back': closeDiscover(); break
      case 'disc-refresh': refreshDiscover(); break
      case 'filters': openFilters(); break
      case 'recs-refresh': loadRecs(true); break
      case 'taste-reset':
        Object.assign(taste, { t: {}, c: {}, seen: {}, n: 0 })
        saveTaste(); recs.stale = true; recs.items = []
        toast('success', 'Taste reset — picks now come from your installed bots only.')
        loadRecs(true)
        break
      case 'retry-feed': case 'more-feed': lists.feed.error = null; loadMore('feed'); break
      case 'retry-browse': case 'more-browse': lists.browse.error = null; loadMore('browse'); break
      case 'hunt-retry': hunt.error = null; hunt.hasMore = true; hunt.dry = 0; refillHunt(); break
      case 'hunt-dig': hunt.dry = 0; refillHunt(); break
      case 'dc-save': {
        const inp = $('[data-dc-client]')
        prefs.datacatClientId = inp ? inp.value.trim() : ''
        savePrefs()
        syncSettingsTab()
        refreshDiscover()
        break
      }
      case 'janny-key': case 'janny-key-reset': {
        const inp = t.closest('.jh-setup') && t.closest('.jh-setup').querySelector('[data-janny-key]')
        prefs.jannyToken = t.dataset.act === 'janny-key' && inp ? inp.value.trim() : ''
        savePrefs()
        syncSettingsTab()
        refreshDiscover()
        break
      }
      case 'reshuffle': reshuffle(); break
      case 'clear-mine': {
        const inp = $('[data-q="mine"]'); inp.value = ''; t.hidden = true
        state.mine.q = ''; state.mine.tags.clear(); state.mine.page = 1
        renderMineTags(); loadMine()
        break
      }
      case 'clear-browse': {
        const inp = $('[data-q="browse"]'); inp.value = ''; t.hidden = true
        state.browseQ = ''
        suggestTags('')
        ensureList('browse')
        syncBrowseReset()
        break
      }
      case 'browse-reset': resetBrowse(); break
    }
  })

  const onKey = (e) => {
    if (state.view !== 'disc' || prefs.discTab !== 'hunt' || !root.isConnected) return
    if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return
    if (document.querySelector('.jh-sheet-wrap') || document.querySelector('.jh-modal')) return
    if (e.key === 'ArrowLeft') { e.preventDefault(); huntDecide('skip') }
    else if (e.key === 'ArrowRight') { e.preventDefault(); huntDecide('like') }
  }
  document.addEventListener('keydown', onKey)
  cleanups.push(() => document.removeEventListener('keydown', onKey))

  // ───────────── Flat background layer ─────────────
  // Themes can make --lumiverse-bg see-through (glass, wallpapers). We resolve it to one
  // opaque colour so Lumiverse's own home page never shows through ours.
  let paintCtx = null
  function rgbaOf(color) {
    if (!paintCtx) {
      const c = document.createElement('canvas')
      c.width = 1; c.height = 1
      paintCtx = c.getContext('2d', { willReadFrequently: true })
      if (!paintCtx) return null
    }
    paintCtx.clearRect(0, 0, 1, 1)
    paintCtx.fillStyle = '#000'
    paintCtx.fillStyle = color
    paintCtx.fillRect(0, 0, 1, 1)
    const d = paintCtx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  let solidKey = ''
  function paintSolid() {
    if (!root.isConnected) return
    const probe = document.createElement('i')
    probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;background-color:var(--lumiverse-bg, #26262c);color:var(--lumiverse-text, #f2eefa)'
    root.appendChild(probe)
    const cs = getComputedStyle(probe)
    const key = `${cs.backgroundColor}|${cs.color}`
    probe.remove()
    if (key === solidKey) return
    solidKey = key
    const [bg, fg] = key.split('|').map(rgbaOf)
    if (!bg) return
    // Under a see-through colour, put black for dark themes and white for light ones.
    const light = fg ? (0.2126 * fg[0] + 0.7152 * fg[1] + 0.0722 * fg[2]) < 128 : false
    const base = light ? 255 : 10
    const mix = (i) => Math.round(bg[i] * bg[3] + base * (1 - bg[3]))
    root.style.setProperty('--jh-solid', `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`)
  }

  // ───────────── Mounting over the landing page ─────────────
  let mountedOnce = false
  function findMain() {
    return document.querySelector('[data-app-root] > main') || document.querySelector('[data-app-root] main') || null
  }
  let host = null
  function unmount() {
    if (host) host.classList.remove('jh-host')
    host = null
    if (root.isConnected) root.remove()
  }
  function sync() {
    const onHome = location.pathname === '/' || location.pathname === ''
    const want = prefs.enabled && onHome && !state.sessionHidden
    if (!want) { unmount(); return }
    const main = findMain()
    if (!main) return
    if (host !== main) { if (host) host.classList.remove('jh-host'); host = main }
    if (!main.classList.contains('jh-host')) main.classList.add('jh-host')
    if (root.parentElement !== main) {
      main.appendChild(root)
      paintSolid()
      fitViewport()
      setTimeout(fitAll, 60); setTimeout(fitAll, 1200)
      if (!mountedOnce) {
        mountedOnce = true
        renderLocalSorts()
        loadRecent(); loadMineMeta(); loadMine()
      } else {
        loadRecent() // refresh "Continue" each time we come back home
      }
      applyHashView()
    } else if (state.view === 'disc' && location.hash !== '#discover') {
      setView('home')
    }
    if (++syncTicks % 10 === 0) { fitAll(); paintSolid() }
  }
  let syncTicks = 0

  const onPop = () => { sync(); applyHashView() }
  const interval = setInterval(sync, 400)
  window.addEventListener('popstate', onPop)
  window.addEventListener('resize', fitAll)
  window.addEventListener('orientationchange', fitAll)
  cleanups.push(() => { clearInterval(interval); window.removeEventListener('popstate', onPop); window.removeEventListener('resize', fitAll); window.removeEventListener('orientationchange', fitAll); unmount() })
  sync()

  // ───────────── Tag themes: editing ─────────────
  // Cards already on screen take a theme change straight away.
  function retheme() {
    applyThemes()
    if (state.mine.items) { renderMine(); renderMineTags() }
    for (const kind of Object.keys(lists)) {
      const grid = $(`[data-list="${kind}"]`)
      if (grid && lists[kind].rendered) { grid.innerHTML = ''; renderList(kind) }
    }
    if (state.view === 'disc' && prefs.discTab === 'saved') renderSaved()
    if (state.view === 'disc' && prefs.discTab === 'hunt') renderHunt()
    if (state.view === 'disc' && prefs.discTab === 'browse') renderBrowseTags()
  }
  const themeTagsText = (t) => t.tags.map((n) => `#${n}`).join(', ')
  const parseThemeTags = (text) => {
    const out = []
    for (const x of String(text || '').split(/[,\n]+/)) {
      const n = x.replace(/^\s*#+/, '').trim().slice(0, 40)
      if (n && normTag(n) && !out.some((y) => normTag(y) === normTag(n))) out.push(n)
    }
    return out.slice(0, 40)
  }
  const newThemeId = () => `c-${Math.random().toString(36).slice(2, 10).padEnd(6, '0')}`

  // One theme's editor: its tags and colours, with a card that shows the result as you go.
  function openThemeEditor(id, fresh, onDone) {
    const t = prefs.tagThemes.find((x) => x.id === id)
    if (!t) return
    const builtin = TAG_THEMES.find((b) => b.id === id)
    const draft = { name: t.name, tags: [...t.tags], c: { ...themeColors(t) } }
    const modal = ctx.ui.showModal({ title: fresh ? 'New tag theme' : `Edit “${t.name}”`, width: 560, maxHeight: Math.max(480, window.innerHeight - 40) })
    const r = modal.root
    r.classList.add('jh-modal', 'jh-teditor')
    const colour = (k, label) => `<label class="jh-tcol"><input type="color" data-c="${k}" value="${draft.c[k]}"><span>${label}</span></label>`
    r.innerHTML = `
      <div class="jh-tprev">
        <div class="jh-card" data-prev data-jt="${id}">
          <div class="jh-card-title" data-pname></div>
          <div class="jh-card-img"><div class="jh-noimg">✦</div><div class="jh-badge"><span>${ICONS.chat} 58k</span><span>${ICONS.doc} 3.1k</span></div></div>
          <div class="jh-card-body"><div class="jh-creator">@creator</div><div class="jh-desc">How a bot with this theme’s tags looks in the Janitor style.</div>
            <i class="jh-cdiv" aria-hidden="true"></i><div class="jh-ctags" data-ptags></div></div>
        </div>
        ${document.documentElement.dataset.jhLook === 'jai' ? '' : '<p class="jh-tnote">Themes show in the Janitor style (drawer tab → Look → Style).</p>'}
      </div>
      <div class="jh-tform">
        <label class="jh-tfield"><span>Name</span><input type="text" data-f="name" maxlength="40" value="${esc(draft.name)}"></label>
        <label class="jh-tfield"><span>Tags</span><input type="text" data-f="tags" placeholder="#halloween, #kinktober" value="${esc(themeTagsText(draft))}" autocomplete="off" spellcheck="false"></label>
        <p class="jh-tnote">Separate tags with commas. Case, spaces and # don’t matter.</p>
        <div class="jh-tgroup"><b>Border</b><div>${colour('e1', 'Top left')}${colour('e2', 'Middle')}${colour('e3', 'Bottom right')}</div></div>
        <div class="jh-tgroup"><b>Background</b><div>${colour('b1', 'Top')}${colour('b2', 'Bottom')}<label class="jh-tcheck"><input type="checkbox" data-c="hint"${draft.c.hint ? ' checked' : ''}><span>Tint with the border colours</span></label></div></div>
        <div class="jh-tgroup"><b>Details</b><div>${colour('tx', 'Title')}${colour('st', 'Sparkle &amp; tags')}${colour('rb', 'Ribbon')}</div></div>
        <div class="jh-tgroup"><b>Extras</b><div class="jh-textras">
          <label class="jh-tfield"><span>Corner emoji</span><input type="text" data-c="deco" maxlength="8" value="${esc(draft.c.deco)}" placeholder="none"></label>
          <label class="jh-tfield"><span>Title font</span><select data-c="font">${Object.keys(THEME_FONTS).map((f) => `<option value="${f}"${draft.c.font === f ? ' selected' : ''}>${{ jura: 'Jura (JanitorAI)', serif: 'Serif', mono: 'Typewriter', round: 'Rounded' }[f]}</option>`).join('')}</select></label>
          <label class="jh-tfield"><span>When its sheet opens</span><select data-c="fx"><option value="">Nothing</option>${Object.entries(THEME_FX).map(([k, [label]]) => `<option value="${k}"${draft.c.fx === k ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
        </div></div>
      </div>
      <div class="jh-tfoot">
        ${builtin ? '<button class="jh-btn small" data-t="restore">Restore JanitorAI’s</button>' : `<button class="jh-btn small danger" data-t="delete">${fresh ? 'Discard' : 'Delete'}</button>`}
        <span></span>
        <button class="jh-btn small" data-t="cancel">Cancel</button>
        <button class="jh-btn primary small" data-t="save">Save</button>
      </div>`
    const prev = r.querySelector('[data-prev]')
    const paint = () => {
      prev.style.cssText = themeDecls(cleanThemeColors(draft.c, THEME_BLANK))
      r.querySelector('[data-pname]').textContent = draft.name || 'My theme'
      r.querySelector('[data-ptags]').innerHTML = `<span>👩 Female</span>${(draft.tags.length ? draft.tags : ['yourtag']).slice(0, 2).map((n) => `<span class="jh-tc" style="--tc:${draft.c.st}">#${esc(n)}</span>`).join('')}`
    }
    paint()
    let saved = false
    const finish = (keep) => {
      saved = true
      if (!keep && fresh) prefs.tagThemes = prefs.tagThemes.filter((x) => x.id !== id)
      savePrefs()
      retheme()
      modal.dismiss()
      if (onDone) onDone()
    }
    r.addEventListener('input', (e) => {
      const el = e.target
      if (el.dataset.f === 'name') draft.name = el.value
      else if (el.dataset.f === 'tags') draft.tags = parseThemeTags(el.value)
      else if (el.dataset.c === 'hint') draft.c.hint = el.checked
      else if (el.dataset.c) draft.c[el.dataset.c] = el.dataset.c === 'deco' ? cleanDeco(el.value) : el.value
      paint()
    })
    r.addEventListener('change', (e) => { if (e.target.dataset.c) { const el = e.target; draft.c[el.dataset.c] = el.type === 'checkbox' ? el.checked : el.dataset.c === 'deco' ? cleanDeco(el.value) : el.value; paint() } })
    r.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]')
      if (!b) return
      const act = b.dataset.t
      if (act === 'cancel') { finish(false); return }
      if (act === 'delete') {
        if (!fresh && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; return }
        prefs.tagThemes = prefs.tagThemes.filter((x) => x.id !== id)
        finish(true)
        return
      }
      if (act === 'restore') {
        draft.name = builtin.name; draft.tags = [...builtin.tags]; draft.c = cleanThemeColors(null, builtin.c)
        r.querySelector('[data-f="name"]').value = draft.name
        r.querySelector('[data-f="tags"]').value = themeTagsText(draft)
        for (const el of r.querySelectorAll('[data-c]')) {
          const v = draft.c[el.dataset.c]
          if (el.type === 'checkbox') el.checked = !!v
          else el.value = v == null ? '' : v
        }
        paint()
        return
      }
      if (act === 'save') {
        t.name = draft.name.trim().slice(0, 40) || (builtin ? builtin.name : 'My theme')
        t.tags = parseThemeTags(r.querySelector('[data-f="tags"]').value)
        const c = cleanThemeColors(draft.c, builtin ? builtin.c : THEME_BLANK)
        const same = builtin && JSON.stringify(c) === JSON.stringify(cleanThemeColors(null, builtin.c))
        if (same) delete t.c
        else t.c = c
        finish(true)
      }
    })
    // Closed another way (✕ or outside): a new theme nobody saved goes away.
    const obs = new MutationObserver(() => { if (!r.isConnected) { obs.disconnect(); if (!saved) finish(false) } })
    obs.observe(document.body, { childList: true, subtree: true })
    cleanups.push(() => obs.disconnect())
  }

  // ───────────── Drawer tab (settings + quick toggle) ─────────────
  let syncSettingsTab = () => {}
  try {
    const tab = ctx.ui.registerDrawerTab({
      id: 'janny-home',
      title: 'Janitor Home',
      shortName: 'J-Home',
      description: 'JanitorAI-style home screen settings',
      keywords: ['home', 'janitor', 'janitorai', 'browse', 'bots', 'discover', 'datacat', 'chub', 'jannyai', 'hunt'],
      iconSvg: ICONS.home,
    })
    const s = document.createElement('div')
    s.className = 'jh-settings'
    s.innerHTML = `
      <label><span><b>Use Janitor Home</b><br><small style="opacity:.7">Replace the Lumiverse home screen</small></span><input type="checkbox" data-s="enabled"></label>
      <button class="jh-btn primary" data-s="gohome">Go to Janitor Home</button>
      <button class="jh-btn" data-s="classic">Show classic home this session</button>
      <h4>Look</h4>
      <label><span><b>Style</b><br><small style="opacity:.7">JanitorAI’s cards, ribbons and lettering, or the plainer original</small></span><select data-s="look"><option value="jai">Janitor</option><option value="classic">Classic</option></select></label>
      <label><span><b>Colours</b><br><small style="opacity:.7">Your Lumiverse theme’s, or JanitorAI’s purple</small></span><select data-s="colors"><option value="theme">My theme</option><option value="jai">JanitorAI</option></select></label>
      <div>
        <p style="margin-bottom:8px"><b>Tag themes.</b> As on JanitorAI, a bot carrying one of a theme’s tags gets its card (Janitor style). If a bot has tags from several themes, the one highest in this list wins: use the arrows to change the order.</p>
        <div class="jh-tlist" data-s="themes"></div>
        <div class="jh-sline"><button class="jh-btn small" data-s="tnew">＋ New theme</button><button class="jh-btn small" data-s="treset">Reset built-in themes</button></div>
      </div>
      <h4>Datacat</h4>
      <div>
        <p style="margin-bottom:6px"><b>Client ID.</b> Datacat asks each app for its own. Apply at <a href="${DATACAT_API_ACCESS}" target="_blank" rel="noopener noreferrer">Datacat → API access</a> (scopes <code>characters:read</code>, <code>characters:import</code>) and paste the approved ID here.</p>
        <input type="text" data-s="dcclient" placeholder="Datacat Client ID" autocomplete="off" spellcheck="false">
      </div>
      <h4>JanitorAI</h4>
      <div>
        <p style="margin-bottom:6px"><b>Login</b> (optional). Signed out, JanitorAI shows one page (34 bots) per search or sort. Signed in, Discover keeps scrolling and the Hunt digs deeper. It also opens bots JanitorAI hides from visitors.</p>
        <p data-s="jastate" style="margin-bottom:6px"></p>
        <p class="jh-jasub"><b>The PC helper</b>: JanitorAI now only answers a real browser on its own site, so Janitor Home searches JanitorAI through this small app on the PC that runs Lumiverse. Leave it running. It also signs you in: you log in once in a window on the PC, and all your devices share it.</p>
        <div class="jh-sline jh-jabtns"><button class="jh-btn small primary" data-s="jahelp">Sign in on my PC</button><button class="jh-btn small" data-s="jahelpdl">Download the PC helper</button></div>
        <p class="jh-jahelp" data-s="jahelpstate" role="status" hidden></p>
        <details data-s="jahelphow"><summary>How the PC helper works</summary>
          <p style="margin:6px 0 0"><b>Once:</b> on the PC that runs Lumiverse, open Lumiverse in a browser and tap <b>Download the PC helper</b>. (From a phone, the download stays on the phone, which can’t run it.) Your browser may warn about the file: choose <b>Keep</b>. It needs Node.js, which JAR already installed; otherwise get it from nodejs.org.</p>
          <p style="margin:6px 0 0"><b>Whenever the PC starts:</b> double-click <b>Janitor Home helper</b> in your Downloads and leave its window open. If Windows asks whether to run it, choose <b>Run</b> (or <b>More info → Run anyway</b>). Janitor Home then searches JanitorAI through a JanitorAI window the helper opens, which minimises itself. If JanitorAI wants to check you’re a person, that window pops up: pass the check there. To have it start with Windows, put a shortcut to it in your Startup folder (press Win+R, type <b>shell:startup</b>).</p>
          <p style="margin:6px 0 0"><b>To sign in:</b></p>
          <ol>
            <li>Tap <b>Sign in on my PC</b> here, on any of your devices. A JanitorAI window opens on the PC.</li>
            <li>Log in to JanitorAI in that window, captcha and all. It closes by itself once you’re in, and Janitor Home signs in.</li>
          </ol>
          The helper only answers Janitor Home, at your PC’s own address, and talks to nothing but JanitorAI. The sign-in window is a separate browser profile that’s deleted afterwards. The search window has a profile of its own, kept for next time, and is never signed in: your login goes along with each search and isn’t kept. Your own browser isn’t touched. Janitor Home keeps the login and renews it itself.</details>
        <p class="jh-jasub"><b>Or the sign-in bookmark</b>, which needs no download.</p>
        <p class="jh-janote" data-s="jainapp" hidden>This Lumiverse app opens JanitorAI in a window without bookmarks, so run the bookmark in your browser (Chrome or Safari) instead. It gives you a code to paste below.</p>
        <div class="jh-sline jh-jabtns"><button class="jh-btn small" data-s="jaopen">Open JanitorAI</button><button class="jh-btn small" data-s="jabm">Copy sign-in bookmark</button></div>
        <p data-s="jabmdrag" hidden>On a computer, just drag this onto your bookmarks bar: <a class="jh-bmlink" data-s="jabmlink" href="#">Janitor Home sign-in</a></p>
        <div class="jh-bmbox" data-s="jabmbox" hidden>
          <p>If it didn’t copy, select all of this and copy it:</p>
          <textarea data-s="jabmcode" rows="3" spellcheck="false" autocomplete="off" aria-label="Sign-in bookmark"></textarea>
        </div>
        <div class="jh-sline"><input type="password" data-s="jasession" placeholder="Paste the sign-in code (or the cookie)" autocomplete="off" spellcheck="false"><button class="jh-btn small" data-s="jasave">Save</button></div>
        <button class="jh-btn small" data-s="jaout" hidden>Sign out of JanitorAI</button>
        <details data-s="jahow"><summary>How the sign-in bookmark works</summary>
          <p style="margin:6px 0 0"><b>Once:</b> tap <b>Copy sign-in bookmark</b>. In your browser, bookmark any page, then edit that bookmark: name it <b>Janitor Home sign-in</b> and replace its address with what you copied.</p>
          <p style="margin:6px 0 0"><b>Each time:</b></p>
          <ol>
            <li>Open janitorai.com in that browser and log in. (If Lumiverse is open in that browser too, <b>Open JanitorAI</b> opens it for you.)</li>
            <li>Run the bookmark there. In Safari, open Bookmarks and tap it. In Chrome on Android, type <b>Janitor Home sign-in</b> in the address bar and tap the bookmark that comes up under it (tapping it in the bookmarks list does nothing). A note at the top of the page shows it’s working.</li>
            <li>If <b>Open JanitorAI</b> opened that tab, Janitor Home signs in by itself and the tab closes. Otherwise the bookmark shows <b>Copy sign-in code</b>: copy it, paste it in the box above and tap <b>Save</b> within 15 minutes.</li>
          </ol>
          The JanitorAI tab then forgets that login without logging out, so the site and Janitor Home never take turns refreshing one session. To use janitorai.com there again, just log in again: that makes a separate login. You only need to do this on one device: the login is kept on your Lumiverse server and shared by all of them. The bookmark only works with this Lumiverse account.</details>
        <details><summary>Or copy the cookie on a computer</summary>
        <ol>
          <li>Open <b>janitorai.com</b> in a private window and log in.</li>
          <li>Open the developer tools (F12) → <b>Application</b> (Chrome/Edge) or <b>Storage</b> (Firefox) → <b>Cookies</b> → janitorai.com.</li>
          <li>Copy the value of the cookie named <code>sb-…-auth-token</code>. If it’s split into <code>.0</code> and <code>.1</code>, copy both and paste them one after the other.</li>
          <li>Paste it in the box above and Save, then close the private window <i>without</i> logging out, so the site and Janitor Home don’t take turns refreshing one session.</li>
        </ol></details>
        <p style="margin-top:6px">The login is kept in your Lumiverse server’s encrypted store (this page only ever holds a short-lived pass) and is only used to read JanitorAI’s catalogue. A spare account works fine.</p>
      </div>
      <h4>JAR</h4>
      <div>
        <p style="margin-bottom:6px"><b>Hidden definitions</b> (optional). If <a href="${JAR_HOME}" target="_blank" rel="noopener noreferrer">JAR</a> runs on the same PC as Lumiverse, bots whose creator hid the definition get an <b>Import with JAR</b> button. JAR has to be running and signed in to JanitorAI. Leave the address blank for JAR’s usual one.</p>
        <div class="jh-sline"><input type="text" data-s="jarurl" placeholder="${JAR_DEFAULT}" autocomplete="off" spellcheck="false"><button class="jh-btn small" data-s="jartest">Check</button></div>
        <p data-s="jarstate"></p>
      </div>
      <h4>JannyAI</h4>
      <div>
        <p style="margin-bottom:6px"><b>Search key</b> (optional). Leave blank to use the built-in public key. If Discover says the key rotated, paste the new one from jannyai.com here.</p>
        <input type="text" data-s="token" placeholder="Built-in key" autocomplete="off">
      </div>
      <p>Discover searches run from your browser where they can (JanitorAI always does). Datacat, the JanitorAI login, and any site that blocks the browser go through your Lumiverse server, which needs the “CORS proxy” permission in Extensions.</p>
      <h4>Your data</h4>
      <p data-s="stats"></p>
      <button class="jh-btn" data-s="taste">Reset taste profile</button>
      <button class="jh-btn" data-s="unsave">Clear saved bots</button>
      <button class="jh-btn" data-s="forget">Forget “imported” markers</button>`
    tab.root.appendChild(s)
    const cb = s.querySelector('[data-s="enabled"]')
    const tok = s.querySelector('[data-s="token"]')
    const dcc = s.querySelector('[data-s="dcclient"]')
    const statsEl = s.querySelector('[data-s="stats"]')
    const jaState = s.querySelector('[data-s="jastate"]')
    const jaIn = s.querySelector('[data-s="jasession"]')
    const jaSave = s.querySelector('[data-s="jasave"]')
    const jaOut = s.querySelector('[data-s="jaout"]')
    const lookSel = s.querySelector('[data-s="look"]')
    const colorSel = s.querySelector('[data-s="colors"]')
    const jarIn = s.querySelector('[data-s="jarurl"]')
    const jarSay = s.querySelector('[data-s="jarstate"]')
    const jarBtn = s.querySelector('[data-s="jartest"]')
    syncSettingsTab = () => {
      if (document.activeElement !== jarIn) jarIn.value = prefs.jarUrl || ''
      lookSel.value = prefs.look === 'classic' ? 'classic' : 'jai'
      colorSel.value = prefs.colors === 'jai' ? 'jai' : 'theme'
      jaState.textContent = jaAuth.loggedIn ? `✅ Signed in${jaAuth.email ? ` as ${jaAuth.email}` : ''}.` : jaAuth.loggedIn === false ? 'Not signed in.' : ''
      jaOut.hidden = !jaAuth.loggedIn
      cb.checked = !!prefs.enabled
      tok.value = prefs.jannyToken || ''
      dcc.value = prefs.datacatClientId || ''
      const tops = topTags(4).map((t) => t.n)
      statsEl.textContent = `${Object.keys(saved).length} saved · ${taste.n} swipes/saves/imports learned${chatTaste.bots.length ? ` · learning from your chats with ${chatTaste.bots.length} bot${chatTaste.bots.length === 1 ? '' : 's'}` : ''}${tops.length ? ` · tuned to ${tops.join(', ')}` : ''}. Stored only in this browser.`
    }
    syncSettingsTab()
    s.addEventListener('focusin', syncSettingsTab)
    // Whether a JanitorAI login is stored (the token itself is fetched when it's needed).
    toBackend({ type: 'jh_ja', action: 'status' }, 10000).then((r) => {
      if (jaAuth.loggedIn == null) { jaAuth.loggedIn = !!r.loggedIn; jaAuth.email = r.email || '' }
      syncSettingsTab()
    }).catch(() => { /* no server bridge */ })
    const permMsg = jaPermMsg
    jaSave.addEventListener('click', async () => {
      const raw = jaIn.value.trim()
      if (!raw) { jaIn.focus(); return }
      jaSave.disabled = true
      try {
        const r = await toBackend({ type: 'jh_ja', action: 'set', raw }, 30000)
        if (!r.loggedIn) toast('error', r.problem || 'That JanitorAI session didn’t work.')
        else {
          jaIn.value = ''
          jaSignedIn(r)
        }
      } catch (e) { toast('error', permMsg(e)) }
      jaSave.disabled = false
    })
    // The sign-in bookmark. The key comes from the server ahead of time, so the copy
    // happens straight from the tap (Safari won't copy after waiting on the network).
    const bmBtn = s.querySelector('[data-s="jabm"]')
    const bmBox = s.querySelector('[data-s="jabmbox"]')
    const bmCode = s.querySelector('[data-s="jabmcode"]')
    const bmLink = s.querySelector('[data-s="jabmlink"]')
    const bmDrag = s.querySelector('[data-s="jabmdrag"]')
    let bmText = ''
    let inAppView = false
    const bmLoad = () => toBackend({ type: 'jh_ja', action: 'linkkey' }, 10000).then((r) => {
      if (!r.key) throw new Error(r.problem || 'Couldn’t make a sign-in bookmark.')
      bmText = signinBookmarklet(r.key, location.origin)
      bmCode.value = bmText
      bmLink.setAttribute('href', bmText)
      bmDrag.hidden = inAppView // an app's WebView has no bookmarks to drag into
      return bmText
    })
    bmLoad().catch(() => { /* tried again on tap */ })
    const copyText = async (text) => {
      try { if (window.isSecureContext && navigator.clipboard) { await navigator.clipboard.writeText(text); return true } } catch { /* fall back */ }
      try {
        bmCode.focus(); bmCode.select(); bmCode.setSelectionRange(0, text.length)
        const ok = document.execCommand('copy')
        bmCode.blur()
        return ok
      } catch { return false }
    }
    bmBtn.addEventListener('click', async () => {
      if (!bmText) {
        try { await bmLoad() } catch (e) { toast('error', jaPermMsg(e)); return }
      }
      bmBox.hidden = false
      const ok = await copyText(bmText)
      s.querySelector('[data-s="jahow"]').open = true
      toast(ok ? 'success' : 'info', ok ? 'Copied. Now make a bookmark with it (steps below).' : 'Copy the text in the box, then make a bookmark with it (steps below).')
    })
    bmLink.addEventListener('click', (e) => { e.preventDefault(); toast('info', 'Drag this link into your bookmarks, or use Copy sign-in bookmark.') })
    const ua = navigator.userAgent || ''
    const mobile = /Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    const standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    if (/; wv\)/.test(ua) || (mobile && standalone)) {
      inAppView = true
      bmDrag.hidden = true
      s.querySelector('[data-s="jainapp"]').hidden = false
      s.querySelector('[data-s="jaopen"]').hidden = true
    }
    s.querySelector('[data-s="jaopen"]').addEventListener('click', () => {
      // Not "noopener": the bookmark hands the login back to this tab and closes JanitorAI's.
      const w = window.open('https://janitorai.com/', '_blank')
      if (!w) toast('info', 'Open janitorai.com in a new tab, log in, then tap the sign-in bookmark.')
    })
    // The PC helper: start it (it opens its JanitorAI window), then ask every 2 seconds
    // until it has a login. It's the server that talks to it, at the PC's own address.
    const helpBtn = s.querySelector('[data-s="jahelp"]')
    const helpState = s.querySelector('[data-s="jahelpstate"]')
    const helpHow = s.querySelector('[data-s="jahelphow"]')
    let helpRun = 0
    const helpSay = (t) => { helpState.textContent = t || ''; helpState.hidden = !t }
    const helpIdle = () => { delete helpBtn.dataset.on; helpBtn.textContent = 'Sign in on my PC' }
    helpBtn.addEventListener('click', async () => {
      if (helpBtn.dataset.on) {
        helpRun++
        helpIdle()
        helpSay('Stopped.')
        toBackend({ type: 'jh_ja', action: 'helper', op: 'cancel' }, 10000).catch(() => { /* the helper may be gone */ })
        return
      }
      const run = ++helpRun
      helpBtn.dataset.on = '1'
      helpBtn.textContent = 'Stop'
      helpSay('Asking the PC helper…')
      const until = Date.now() + 15 * 60 * 1000
      let op = 'start'
      let waited = false
      try {
        for (;;) {
          const r = await toBackend({ type: 'jh_ja', action: 'helper', op }, 20000)
          if (run !== helpRun) return
          op = 'poll'
          if (r.loggedIn) { helpSay(''); jaSignedIn(r); break }
          if (r.problem) {
            helpSay(r.problem)
            if (r.helper === 'missing') helpHow.open = true
            break
          }
          if (r.helper === 'idle' && waited) { helpSay('The PC helper stopped waiting. Tap Sign in on my PC to try again.'); break }
          if (Date.now() > until) { helpSay('Stopped waiting after 15 minutes. Tap Sign in on my PC to try again.'); break }
          helpSay(r.helper === 'opening' ? 'Opening JanitorAI in a window on your PC…' : 'Log in to JanitorAI in the window on your PC. Janitor Home signs in as soon as you’re in.')
          waited = true
          await new Promise((res) => setTimeout(res, 2000))
          if (run !== helpRun) return
        }
      } catch (err) {
        if (run === helpRun) helpSay(jaPermMsg(err))
      }
      if (run === helpRun) helpIdle()
    })
    s.querySelector('[data-s="jahelpdl"]').addEventListener('click', () => {
      try {
        const url = URL.createObjectURL(new Blob([HELPER_CMD], { type: 'application/octet-stream' }))
        const a = document.createElement('a')
        a.href = url
        a.download = HELPER_FILE
        a.rel = 'noopener'
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
        helpHow.open = true
        toast('info', mobile ? 'The helper runs on your PC: download it from Lumiverse in the PC’s browser.' : 'Downloaded. Double-click “Janitor Home helper” in your Downloads (steps below).')
      } catch { toast('error', 'Couldn’t start the download.') }
    })
    jaOut.addEventListener('click', async () => {
      try { await toBackend({ type: 'jh_ja', action: 'clear' }, 10000) } catch (e) { toast('error', permMsg(e)); return }
      applyJaSession({ loggedIn: false })
      jaDetails.clear()
      toast('success', 'Signed out of JanitorAI')
      if (prefs.source === 'janitor' && state.view === 'disc') refreshDiscover()
    })
    lookSel.addEventListener('change', () => { prefs.look = lookSel.value; savePrefs(); applyLook() })
    // Tag themes, in priority order
    const tList = s.querySelector('[data-s="themes"]')
    const renderThemeList = () => {
      const n = prefs.tagThemes.length
      tList.innerHTML = prefs.tagThemes.map((t, i) => `<div class="jh-trow${t.on ? '' : ' off'}" data-tid="${t.id}">
        <span class="jh-tsw" data-jt="${t.id}"><b>Aa</b></span>
        <button class="jh-tinfo" data-tedit title="Edit"><b>${esc(t.name)}</b><small>${t.tags.length ? esc(t.tags.map((x) => `#${x}`).join(' ')) : 'No tags yet'}</small></button>
        <span class="jh-tord"><button data-tmove="-1" aria-label="Higher priority" title="Higher priority"${i ? '' : ' disabled'}>▲</button><button data-tmove="1" aria-label="Lower priority" title="Lower priority"${i < n - 1 ? '' : ' disabled'}>▼</button></span>
        <input type="checkbox" data-ton aria-label="Use ${esc(t.name)}" title="On or off"${t.on ? ' checked' : ''}>
      </div>`).join('')
    }
    renderThemeList()
    tList.addEventListener('click', (e) => {
      const row = e.target.closest('[data-tid]')
      if (!row) return
      const i = prefs.tagThemes.findIndex((x) => x.id === row.dataset.tid)
      if (i < 0) return
      const mv = e.target.closest('[data-tmove]')
      if (mv) {
        const j = i + Number(mv.dataset.tmove)
        if (j < 0 || j >= prefs.tagThemes.length) return
        const list = prefs.tagThemes;
        [list[i], list[j]] = [list[j], list[i]]
        savePrefs(); retheme(); renderThemeList()
        const again = tList.querySelector(`[data-tid="${row.dataset.tid}"] [data-tmove="${mv.dataset.tmove}"]`)
        if (again && !again.disabled) again.focus()
        return
      }
      if (e.target.closest('[data-tedit]')) openThemeEditor(row.dataset.tid, false, renderThemeList)
    })
    tList.addEventListener('change', (e) => {
      if (!e.target.matches('[data-ton]')) return
      const t = prefs.tagThemes.find((x) => x.id === e.target.closest('[data-tid]').dataset.tid)
      if (!t) return
      t.on = e.target.checked
      savePrefs(); retheme(); renderThemeList()
    })
    s.querySelector('[data-s="tnew"]').addEventListener('click', () => {
      const id = newThemeId()
      const hue = TAG_HUES[Math.floor(Math.random() * 7)]
      prefs.tagThemes.unshift({ id, on: true, name: 'My theme', tags: [], c: themeFromColor(hue) })
      openThemeEditor(id, true, renderThemeList)
    })
    const tReset = s.querySelector('[data-s="treset"]')
    tReset.addEventListener('click', () => {
      if (!tReset.dataset.sure) { tReset.dataset.sure = '1'; tReset.textContent = 'Tap again to reset'; setTimeout(() => { delete tReset.dataset.sure; tReset.textContent = 'Reset built-in themes' }, 4000); return }
      // Your own themes stay, above JanitorAI's, which go back to how they came.
      prefs.tagThemes = normThemes(prefs.tagThemes.filter((t) => !TAG_THEMES.some((b) => b.id === t.id)))
      delete tReset.dataset.sure; tReset.textContent = 'Reset built-in themes'
      savePrefs(); retheme(); renderThemeList()
      toast('success', 'Built-in tag themes reset')
    })
    colorSel.addEventListener('change', () => { prefs.colors = colorSel.value; savePrefs(); applyLook() })
    jarIn.addEventListener('change', () => { prefs.jarUrl = jarIn.value.trim(); savePrefs(); jarState.ok = null; jarSay.textContent = '' })
    jarBtn.addEventListener('click', async () => {
      prefs.jarUrl = jarIn.value.trim(); savePrefs()
      jarBtn.disabled = true
      jarSay.textContent = 'Checking…'
      if (!await jarAvailable(true)) jarSay.textContent = `❌ ${jarState.problem}`
      else {
        const v = jarState.version ? `JAR ${jarState.version}` : 'JAR'
        jarSay.textContent = `${v} is running. Checking its JanitorAI sign-in…`
        try {
          // JAR opens its browser out of sight to check, so this takes a few seconds.
          const st = await jarCall('status', {}, 45000)
          jarSay.textContent = st.loggedIn ? `✅ ${v} is running and signed in to JanitorAI.`
            : st.ready ? `⚠️ ${v} is running, but it isn’t signed in to JanitorAI. Sign in from JAR’s page on your PC.`
              : `${v} is running, but it’s busy. Check again in a minute.`
        } catch (e) { jarSay.textContent = `${v} is running, but its sign-in check failed: ${e.message}` }
      }
      jarBtn.disabled = false
    })
    cb.addEventListener('change', () => { prefs.enabled = cb.checked; state.sessionHidden = false; savePrefs(); sync() })
    tok.addEventListener('change', () => { prefs.jannyToken = tok.value.trim(); savePrefs(); if (prefs.source === 'janny') refreshDiscover() })
    dcc.addEventListener('change', () => { prefs.datacatClientId = dcc.value.trim(); savePrefs(); if (prefs.source === 'datacat' && state.view === 'disc') refreshDiscover() })
    s.querySelector('[data-s="gohome"]').addEventListener('click', () => {
      prefs.enabled = true; cb.checked = true; state.sessionHidden = false; savePrefs()
      navigate('/', { kind: 'route', id: '/' }, {})
      try { if (ctx.ui.closeDrawer) ctx.ui.closeDrawer() } catch { /* optional */ }
      setTimeout(sync, 50)
    })
    s.querySelector('[data-s="classic"]').addEventListener('click', () => { state.sessionHidden = true; sync() })
    s.querySelector('[data-s="taste"]').addEventListener('click', () => {
      Object.assign(taste, { t: {}, c: {}, seen: {}, n: 0 }); saveTaste(); recs.stale = true; syncSettingsTab(); toast('success', 'Taste profile reset')
    })
    s.querySelector('[data-s="unsave"]').addEventListener('click', () => {
      saved = {}; writeJSON(SAVED_KEY, saved); syncSettingsTab(); if (state.view === 'disc' && prefs.discTab === 'saved') renderSaved(); toast('success', 'Saved bots cleared')
    })
    s.querySelector('[data-s="forget"]').addEventListener('click', () => { imported = {}; writeJSON(IMPORTED_KEY, imported); toast('success', 'Cleared') })
    cleanups.push(() => { try { tab.destroy() } catch { /* already gone */ } })
  } catch (err) {
    console.warn('[Janitor Home] drawer tab unavailable', err)
  }

  if (jaLinkFromHash) setTimeout(() => jaLink(jaLinkFromHash), 0)

  return () => {
    for (const fn of cleanups.reverse()) { try { fn() } catch { /* ignore */ } }
    pending.clear()
  }
}
