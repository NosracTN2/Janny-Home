0</* :
@echo off
title Janitor Home PC helper
where node >nul 2>nul
if errorlevel 1 goto nonode
node "%~f0" %*
echo.
pause
exit /b
:nonode
echo Node.js is not installed. Get it from https://nodejs.org - JAR's start.bat installs it too.
echo.
pause
exit /b 1
*/0;
// Janitor Home PC helper.
//
// Double-click this file on the PC that runs Lumiverse (Windows), or run
// "node 'Janitor Home helper.cmd'" anywhere, and leave it running. It does two things
// for Janitor Home, which asks it at http://127.0.0.1:4646:
//
// 1. Signing in. When you tap "Sign in on my PC", it opens JanitorAI in a fresh browser
//    window of its own. You log in there (captcha and all), it picks up the login,
//    closes the window and wipes that window's data, then hands the login to Janitor
//    Home. The login then lives only in Janitor Home, so nothing takes turns refreshing it.
// 2. Searching. JanitorAI's firewall only answers a real browser on janitorai.com now,
//    so it keeps one JanitorAI window open, minimised, and runs Janitor Home's
//    searches inside it, the way JanitorAI's own page does. That window is never
//    signed in: Janitor Home's login goes along with each search and isn't kept.
//
// It talks to nothing else, and only Janitor Home's server (with the X-Janitor-Home
// header, at this PC's own address) can ask.
//
// The first lines above are a small Windows batch file: they run this same file
// with Node.js. To Node they are just "0 < 0" and a comment.
//
// Options: --port 4646, --browser "path to chrome.exe or msedge.exe".

const http = require('http')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawn } = require('child_process')

const VERSION = 2
const argv = process.argv.slice(2)
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined }
const PORT = Number(opt('--port') || process.env.JH_HELPER_PORT || 4646)
const START_URL = process.env.JH_HELPER_URL || 'https://janitorai.com/'
const SITE = process.env.JH_HELPER_SITE || 'janitorai.com' // the address to take the login from
const EXTRA = (process.env.JH_HELPER_ARGS || '').split(' ').filter(Boolean)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const say = (msg) => console.log(msg)

let state = 'idle' // idle | opening | waiting | ready | done | closed | error
let problem = ''
let raw = ''
let win = null
let readyTimer = null
let handTimer = null
const pending = new Set() // windows still closing, folders still being deleted
const track = (p) => { pending.add(p); p.finally(() => pending.delete(p)); return p }
const settle = () => Promise.race([Promise.all([...pending]), sleep(15000)])

// ---------- finding a browser ----------

function onPath(names) {
  const dirs = String(process.env.PATH || '').split(path.delimiter).filter(Boolean)
  for (const n of names) for (const d of dirs) { const p = path.join(d, n); if (fs.existsSync(p)) return p }
  return ''
}

function playwrightChromium() {
  const home = os.homedir()
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright'),
    path.join(home, 'Library', 'Caches', 'ms-playwright'),
    path.join(home, '.cache', 'ms-playwright')].filter(Boolean)
  const inner = ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux64/chrome', 'chrome-linux/chrome',
    'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']
  for (const root of roots) {
    let dirs = []
    try { dirs = fs.readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() } catch { continue }
    for (const d of dirs) for (const i of inner) { const p = path.join(root, d, i); if (fs.existsSync(p)) return p }
  }
  return ''
}

function findBrowser() {
  const given = opt('--browser') || process.env.JH_HELPER_BROWSER
  if (given) return fs.existsSync(given) ? given : ''
  const env = process.env
  const pf = env.ProgramFiles || env.PROGRAMFILES, pf86 = env['ProgramFiles(x86)'], local = env.LOCALAPPDATA
  const candidates = process.platform === 'win32' ? [
    pf && path.join(pf, 'Google/Chrome/Application/chrome.exe'),
    pf86 && path.join(pf86, 'Google/Chrome/Application/chrome.exe'),
    local && path.join(local, 'Google/Chrome/Application/chrome.exe'),
    pf86 && path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'),
    pf && path.join(pf, 'Microsoft/Edge/Application/msedge.exe'),
    pf && path.join(pf, 'BraveSoftware/Brave-Browser/Application/brave.exe'),
    local && path.join(local, 'BraveSoftware/Brave-Browser/Application/brave.exe'),
  ] : process.platform === 'darwin' ? [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ] : [onPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'])]
  for (const c of candidates) if (c && fs.existsSync(c)) return c
  return playwrightChromium() // JAR installs one
}

// ---------- talking to the browser (Chrome DevTools Protocol) ----------

async function devtoolsAddress(dir, w) {
  const file = path.join(dir, 'DevToolsActivePort')
  for (let i = 0; i < 150 && !w.exited; i++) {
    try {
      const [port, wsPath] = fs.readFileSync(file, 'utf8').split(/\r?\n/)
      if (Number(port) && wsPath) return `ws://127.0.0.1:${Number(port)}${wsPath}`
    } catch { /* not written yet */ }
    await sleep(200)
  }
  throw new Error('The browser window did not get ready.')
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    const pending = new Map()
    let id = 0
    ws.onopen = () => resolve({
      call(method, params = {}, ms = 8000, sessionId = '') {
        return new Promise((res, rej) => {
          const n = ++id
          const t = setTimeout(() => { pending.delete(n); rej(new Error(`${method} timed out`)) }, ms)
          pending.set(n, { res: (v) => { clearTimeout(t); res(v) }, rej: (e) => { clearTimeout(t); rej(e) } })
          try { ws.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })) } catch (e) { pending.delete(n); clearTimeout(t); rej(e) }
        })
      },
      close() { try { ws.close() } catch { /* already closed */ } },
    })
    ws.onmessage = (ev) => {
      let m
      try { m = JSON.parse(String(ev.data)) } catch { return }
      const p = pending.get(m.id)
      if (!p) return
      pending.delete(m.id)
      if (m.error) p.rej(new Error(m.error.message || 'browser error'))
      else p.res(m.result || {})
    }
    ws.onerror = () => reject(new Error('Could not talk to the browser window.'))
    ws.onclose = () => { for (const p of pending.values()) p.rej(new Error('closed')); pending.clear() }
  })
}

// JanitorAI keeps its Supabase login in sb-<project>-auth-token, sometimes split into .0, .1...
function sessionFrom(cookies) {
  const ours = cookies.filter((c) => {
    const d = String(c.domain || '').replace(/^\./, '').toLowerCase()
    return (d === SITE || d.endsWith(`.${SITE}`)) && /^sb-[a-z0-9]+-auth-token(\.\d+)?$/.test(c.name)
  })
  if (!ours.length) return ''
  const base = ours[0].name.replace(/\.\d+$/, '')
  const parts = ours.filter((c) => c.name.replace(/\.\d+$/, '') === base)
    .sort((a, b) => Number((a.name.match(/\.(\d+)$/) || [0, 0])[1]) - Number((b.name.match(/\.(\d+)$/) || [0, 0])[1]))
  let joined = parts.map((c) => c.value).join('')
  try { joined = decodeURIComponent(joined) } catch { /* as is */ }
  let data = null
  try {
    data = joined.startsWith('base64-')
      ? JSON.parse(Buffer.from(joined.slice(7).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))
      : JSON.parse(joined)
  } catch { return '' }
  if (Array.isArray(data)) data = { access_token: data[0], refresh_token: data[1] }
  if (!data || typeof data.access_token !== 'string' || !data.access_token || !data.refresh_token) return ''
  return parts.map((c) => `${c.name}=${c.value}`).join('; ')
}

// ---------- the login window ----------

function removeDir(dir) {
  return track((async () => {
    for (let i = 0; i < 40; i++) {
      try { fs.rmSync(dir, { recursive: true, force: true }); return } catch { await sleep(250) }
    }
  })())
}

function closeWindow(w) {
  if (!w || w.closing) return Promise.resolve()
  w.closing = true
  if (win === w) win = null
  return track(shutWindow(w))
}

async function shutWindow(w) {
  if (w.cdp) {
    try { await w.cdp.call('Browser.close', {}, 3000) } catch { /* fall through */ }
    w.cdp.close()
  }
  for (let i = 0; i < 50 && !w.exited; i++) await sleep(100)
  if (!w.exited) { try { w.proc.kill() } catch { /* gone */ } }
  for (let i = 0; i < 30 && !w.exited; i++) await sleep(100)
  await removeDir(w.dir)
}

function openWindow() {
  if (win) return
  const exe = findBrowser()
  if (!exe) {
    state = 'error'
    problem = 'No Chrome, Edge or Brave was found on the PC. Start the helper with --browser "path to the browser".'
    say(problem)
    return
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'janitor-home-login-'))
  state = 'opening'
  problem = ''
  raw = ''
  const proc = spawn(exe, [`--user-data-dir=${dir}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-search-engine-choice-screen', ...EXTRA, '--new-window', START_URL], { stdio: 'ignore' })
  const w = win = { proc, dir, cdp: null, exited: false, closing: false }
  proc.on('error', (e) => {
    w.exited = true
    if (win === w) win = null
    state = 'error'
    problem = `Could not start ${path.basename(exe)}: ${e.message}`
    say(problem)
    removeDir(dir)
  })
  proc.on('exit', () => {
    w.exited = true
    if (w.closing) return
    if (win === w) win = null
    if (state === 'opening' || state === 'waiting') {
      state = 'closed'
      say('The login window was closed before a JanitorAI login showed up. Tap "Sign in on my PC" in Janitor Home to open it again.')
    }
    removeDir(dir)
  })
  say(`Opening JanitorAI in ${path.basename(exe)}. Log in to JanitorAI in that window.`)
  ;(async () => {
    try {
      w.cdp = await connect(await devtoolsAddress(dir, w))
      if (w.exited || w.closing) return
      state = 'waiting'
      while (win === w && !w.exited) {
        await sleep(1500)
        let found = ''
        try { found = sessionFrom((await w.cdp.call('Storage.getCookies')).cookies || []) } catch { continue }
        if (!found) continue
        await sleep(1200) // a split login may still be writing its second half
        try { found = sessionFrom((await w.cdp.call('Storage.getCookies')).cookies || []) || found } catch { /* keep the first */ }
        // "ready" stops another window opening; the login is handed out once this one is gone.
        state = 'ready'
        say('Got your JanitorAI login. Closing the window and wiping its data...')
        await closeWindow(w)
        if (state !== 'ready') return // stopped meanwhile
        raw = found
        say('Now tap "Sign in on my PC" in Janitor Home (drawer tab, under JanitorAI), if you have not already.')
        clearTimeout(readyTimer)
        readyTimer = setTimeout(() => {
          if (state !== 'ready') return
          raw = ''
          state = 'idle'
          say('Janitor Home did not collect the login within 15 minutes, so it was forgotten. Run the helper again when you are ready.')
        }, 15 * 60 * 1000)
        return
      }
    } catch (e) {
      if (w.exited || w.closing) return
      state = 'error'
      problem = String((e && e.message) || e)
      say(`Something went wrong: ${problem}`)
      closeWindow(w)
    }
  })()
}

function finish() {
  raw = ''
  state = 'done'
  clearTimeout(readyTimer)
  clearTimeout(handTimer)
  say('Janitor Home is signed in to JanitorAI. All your devices share that login.')
  say('Leave this window open: Janitor Home searches JanitorAI through it.')
}

// ---------- the JanitorAI window Janitor Home searches through ----------

const JA_ORIGIN = (process.env.JH_HELPER_JA_ORIGIN || 'https://janitorai.com').replace(/\/+$/, '')
const BRIDGE_ARGS = (process.env.JH_HELPER_BRIDGE_ARGS || '').split(' ').filter(Boolean)
const CHECK_WAIT = Number(process.env.JH_HELPER_CHECK_WAIT || 15000) // for Cloudflare to pass by itself
// Kept between runs, so JanitorAI's checks are remembered. Never signed in.
const PROFILE = process.env.JH_HELPER_PROFILE
  || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.cache'), 'Janitor Home helper', 'JanitorAI window')
// Only JanitorAI's catalogue, read-only: the same list Janitor Home's server keeps.
const READS = [
  /^\/hampter\/characters(?:\?[^#\s]{0,4000})?$/,
  /^\/hampter\/characters\/[A-Za-z0-9-]{6,64}$/,
  /^\/hampter\/script\/[A-Za-z0-9-]{8,64}$/,
  /^\/hampter\/tags$/,
]
const CHECK_RE = /Just a moment|__cf_chl|cf-error-details|Attention Required|Verifying you are human|checking your browser/i
const trouble = (code, message = '') => Object.assign(new Error(message || code), { problem: code })

let bridge = null // { proc, cdp, session, target, exited, closing, autoShown, checking }
let bridgeOpening = null

// A JanitorAI window left running by a helper that was stopped hard holds the profile: close it.
async function closeLeftover() {
  try {
    const [port, wsPath] = fs.readFileSync(path.join(PROFILE, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)
    if (!Number(port) || !wsPath) return
    const old = await Promise.race([connect(`ws://127.0.0.1:${Number(port)}${wsPath}`), sleep(2000).then(() => null)])
    if (!old) return
    try { await old.call('Browser.close', {}, 3000) } catch { /* going */ }
    old.close()
    await sleep(1000)
  } catch { /* nothing left over */ }
}

async function openBridge() {
  const exe = findBrowser()
  if (!exe) throw trouble('error', 'No Chrome, Edge or Brave was found on the PC. Start the helper with --browser "path to the browser".')
  fs.mkdirSync(PROFILE, { recursive: true })
  await closeLeftover()
  for (const f of ['SingletonLock', 'SingletonSocket', 'SingletonCookie', 'DevToolsActivePort']) {
    try { fs.rmSync(path.join(PROFILE, f), { force: true }) } catch { /* in use */ }
  }
  const proc = spawn(exe, [`--user-data-dir=${PROFILE}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-search-engine-choice-screen', '--disable-blink-features=AutomationControlled',
    // Minimised, it must still answer straight away.
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--window-size=1100,800', ...BRIDGE_ARGS, '--new-window', `${JA_ORIGIN}/`], { stdio: 'ignore' })
  const b = bridge = { proc, cdp: null, session: '', target: '', exited: false, closing: false, autoShown: true, checking: false }
  proc.on('error', () => { b.exited = true; if (bridge === b) bridge = null })
  proc.on('exit', () => {
    b.exited = true
    if (bridge === b) bridge = null
    if (!b.closing) say('The JanitorAI window was closed. It opens again the next time Janitor Home searches.')
  })
  say(`Opening a JanitorAI window in ${path.basename(exe)} for Janitor Home's searches. It minimises itself: leave it open.`)
  try {
    b.cdp = await connect(await devtoolsAddress(PROFILE, b))
    let page = null
    for (let i = 0; i < 50 && !page && !b.exited; i++) {
      const { targetInfos = [] } = await b.cdp.call('Target.getTargets')
      const pages = targetInfos.filter((t) => t.type === 'page')
      // A browser's own welcome tab may come first: prefer JanitorAI's.
      page = pages.find((t) => String(t.url).startsWith(JA_ORIGIN)) || (i >= 10 ? pages[0] : null)
      if (!page) await sleep(200)
    }
    if (!page) throw new Error('The JanitorAI window did not open.')
    b.target = page.targetId
    b.session = (await b.cdp.call('Target.attachToTarget', { targetId: page.targetId, flatten: true })).sessionId
    return b
  } catch (e) {
    closeBridge(b)
    throw e
  }
}

function closeBridge(b) {
  if (!b || b.closing) return Promise.resolve()
  b.closing = true
  if (bridge === b) bridge = null
  return track((async () => {
    if (b.cdp) {
      try { await b.cdp.call('Browser.close', {}, 3000) } catch { /* fall through */ }
      b.cdp.close()
    }
    for (let i = 0; i < 50 && !b.exited; i++) await sleep(100)
    if (!b.exited) { try { b.proc.kill() } catch { /* gone */ } }
  })())
}

async function showBridge(b, windowState) {
  try {
    const { windowId } = await b.cdp.call('Browser.getWindowForTarget', { targetId: b.target })
    await b.cdp.call('Browser.setWindowBounds', { windowId, bounds: { windowState } })
    if (windowState === 'normal') await b.cdp.call('Page.bringToFront', {}, 3000, b.session)
  } catch { /* no window to move (headless), or it's gone */ }
}

async function pageState(b) {
  const r = await b.cdp.call('Runtime.evaluate', {
    expression: 'JSON.stringify([document.readyState, location.origin, document.title, document.body ? document.body.innerText.slice(0, 600) : ""])',
    returnByValue: true,
  }, 5000, b.session)
  try {
    const [ready, origin, title, text] = JSON.parse(r.result.value)
    return { ready, origin, title: String(title || ''), text: String(text || '') }
  } catch { return { ready: '', origin: '', title: '', text: '' } }
}

// The window, on janitorai.com and past Cloudflare's check. Throws problem 'starting' or 'check'.
async function readyBridge() {
  if (!bridge || bridge.exited || bridge.closing) {
    if (!bridgeOpening) bridgeOpening = openBridge().finally(() => { bridgeOpening = null })
    await bridgeOpening
  } else if (bridgeOpening) await bridgeOpening
  const b = bridge
  if (!b || !b.session) throw trouble('starting')
  // A real browser usually passes Cloudflare's check by itself within a few seconds.
  const until = Date.now() + (b.checking ? 0 : CHECK_WAIT)
  for (;;) {
    let st
    try { st = await pageState(b) } catch { st = { ready: 'loading', origin: '', title: '', text: '' } } // between pages
    const checking = CHECK_RE.test(`${st.title} ${st.text}`)
    if (st.origin === JA_ORIGIN && st.ready !== 'loading' && !checking) break
    // Somewhere else (a welcome page, or JanitorAI was clicked away from): back to JanitorAI.
    if (st.ready === 'complete' && st.origin !== JA_ORIGIN && !checking && !b.sentHome) {
      b.sentHome = true
      try { await b.cdp.call('Page.navigate', { url: `${JA_ORIGIN}/` }, 5000, b.session) } catch { /* try again next time */ }
    }
    if (Date.now() >= until) {
      if (!checking) throw trouble('starting')
      if (!b.checking) {
        b.checking = true
        b.autoShown = true
        await showBridge(b, 'normal')
        say('JanitorAI wants to check this PC. Pass the check in the JanitorAI window, then search again in Janitor Home.')
      }
      throw trouble('check')
    }
    await sleep(500)
  }
  b.sentHome = false
  if (b.checking) { b.checking = false; say('JanitorAI\'s check is done.') }
  if (b.autoShown) { b.autoShown = false; await showBridge(b, 'minimized') }
  return b
}

async function bridgeFetch(p, token) {
  const b = await readyBridge()
  const expression = `(async () => {
    const h = { Accept: 'application/json' }
    ${token ? `h.Authorization = 'Bearer ' + ${JSON.stringify(token)}` : ''}
    const r = await fetch(${JSON.stringify(p)}, { headers: h, credentials: 'same-origin' })
    return { status: r.status, body: (await r.text()).slice(0, 4000000) }
  })()`
  let r
  try {
    r = await b.cdp.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, 15000, b.session)
  } catch (e) {
    if (b.exited || b.closing) throw trouble('starting')
    throw e
  }
  if (r.exceptionDetails) {
    // The page was changing (JanitorAI reloading itself, say): it'll be back in a moment.
    if (/context was destroyed|Cannot find context|navigat/i.test(JSON.stringify(r.exceptionDetails))) throw trouble('starting')
    throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text || 'The search failed in the JanitorAI window.')
  }
  const out = (r.result && r.result.value) || {}
  const body = String(out.body || '')
  if (!/^\s*[[{]/.test(body) && CHECK_RE.test(body.slice(0, 3000))) {
    // Cloudflare wants to check again: reload, so the window runs the check.
    say('JanitorAI asked for its check again. Reloading the JanitorAI window...')
    try { await b.cdp.call('Page.reload', {}, 5000, b.session) } catch { /* it'll show */ }
  } else if (/Access Restricted|blocked by our firewall/i.test(body.slice(0, 3000))) {
    say('JanitorAI\'s firewall turned this PC away too ("Access Restricted"). A VPN on the PC or router can cause that.')
  }
  return { status: Number(out.status || 0), body }
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0
    const parts = []
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too big')); req.destroy() } else parts.push(c) })
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')))
    req.on('error', reject)
  })
}

// ---------- the address Janitor Home asks at ----------

const server = http.createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ app: 'janitor-home-helper', version: VERSION, ...body }))
  }
  // Only this PC's own address, and only with Janitor Home's header: a web page can't add
  // that header without asking first, and this never answers that question.
  const host = String(req.headers.host || '').toLowerCase()
  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`, `[::1]:${PORT}`].includes(host)) return send(403, { error: 'Wrong address.' })
  if (req.headers['x-janitor-home'] !== '1') return send(403, { error: 'Only Janitor Home can use this helper.' })
  const url = String(req.url || '').split('?')[0]
  if (req.method === 'GET' && url === '/status') return send(200, { state, problem })
  if (req.method === 'POST' && url === '/start') {
    if (state !== 'ready' && !win) openWindow()
    return send(200, { state, problem })
  }
  if (req.method === 'GET' && url === '/session') {
    if (state !== 'ready' || !raw) return send(200, { state, problem })
    // Kept until Janitor Home says it has it (POST /done), or two minutes.
    clearTimeout(handTimer)
    handTimer = setTimeout(() => { if (state === 'ready') finish() }, 2 * 60 * 1000)
    return send(200, { state, raw })
  }
  if (req.method === 'POST' && url === '/done') {
    send(200, { state: 'done' })
    if (state === 'ready') finish()
    return
  }
  if (req.method === 'POST' && url === '/ja') {
    readBody(req, 64 * 1024).then(async (text) => {
      let d = null
      try { d = JSON.parse(text) } catch { /* below */ }
      const p = String((d && d.path) || '')
      const token = d && typeof d.token === 'string' ? d.token : ''
      if (!READS.some((re) => re.test(p)) || token.length > 8192) return send(400, { error: 'Not allowed.' })
      // Lumiverse gives up after 30 seconds: answer before then, and let Janitor Home ask again.
      const work = bridgeFetch(p, token)
      work.catch(() => {})
      try {
        send(200, await Promise.race([work, sleep(24000).then(() => { throw trouble('starting') })]))
      } catch (e) {
        if (!e.problem) {
          say(`The JanitorAI window hit a problem: ${(e && e.message) || e}. It reopens on the next search.`)
          closeBridge(bridge)
        }
        send(200, { problem: e.problem || 'error', message: e.problem === 'error' || !e.problem ? String((e && e.message) || e) : '' })
      }
    }, () => send(400, { error: 'Not allowed.' }))
    return
  }
  if (req.method === 'POST' && url === '/cancel') {
    const w = win
    raw = ''
    state = 'idle'
    if (w) closeWindow(w)
    say('Stopped. Tap "Sign in on my PC" in Janitor Home to try again.')
    return send(200, { state })
  }
  send(404, { error: 'Not found.' })
})

if (typeof WebSocket === 'undefined') {
  say(`This helper needs Node.js 22 or newer, and this PC has ${process.version}. Get the current version from https://nodejs.org`)
  process.exit(1)
}
server.on('error', (e) => {
  say(e && e.code === 'EADDRINUSE'
    ? `Something is already using port ${PORT}. Is the helper already open in another window?`
    : `Could not start: ${(e && e.message) || e}`)
  process.exit(1)
})
server.listen(PORT, '127.0.0.1', () => {
  say(`Janitor Home PC helper ${VERSION} is running. Leave this window open.`)
  say('- Janitor Home searches JanitorAI through it, in a JanitorAI window that minimises itself.')
  say('- To sign in to JanitorAI, tap "Sign in on my PC" in Janitor Home (drawer tab, under JanitorAI). It works from your phone too.')
})
let quitting = false
const quit = async () => {
  if (quitting) return
  quitting = true
  if (win) closeWindow(win)
  if (bridge) closeBridge(bridge)
  await settle()
  process.exit(0)
}
process.on('SIGINT', quit)
process.on('SIGTERM', quit)
process.on('SIGHUP', quit) // the console window was closed (Windows)
