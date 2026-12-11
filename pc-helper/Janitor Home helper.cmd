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
// "node 'Janitor Home helper.cmd'" anywhere. It opens JanitorAI in a fresh browser
// window of its own. You log in there (captcha and all), it picks up the login,
// closes the window and wipes that window's data, then hands the login to Janitor
// Home when Janitor Home asks for it at http://127.0.0.1:4646. It talks to nothing
// else, and only Janitor Home's server (with the X-Janitor-Home header, at this PC's
// own address) can ask. The login then lives only in Janitor Home, so nothing takes
// turns refreshing it.
//
// The first lines above are a small Windows batch file: they run this same file
// with Node.js. To Node they are just "0 < 0" and a comment.
//
// Options: --port 4646, --browser "path to chrome.exe or msedge.exe", --stay (keep
// running after handing over the login).

const http = require('http')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawn } = require('child_process')

const VERSION = 1
const argv = process.argv.slice(2)
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined }
const PORT = Number(opt('--port') || process.env.JH_HELPER_PORT || 4646)
const START_URL = process.env.JH_HELPER_URL || 'https://janitorai.com/'
const SITE = process.env.JH_HELPER_SITE || 'janitorai.com' // the address to take the login from
const EXTRA = (process.env.JH_HELPER_ARGS || '').split(' ').filter(Boolean)
const STAY = argv.includes('--stay')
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
      call(method, params = {}, ms = 8000) {
        return new Promise((res, rej) => {
          const n = ++id
          const t = setTimeout(() => { pending.delete(n); rej(new Error(`${method} timed out`)) }, ms)
          pending.set(n, { res: (v) => { clearTimeout(t); res(v) }, rej: (e) => { clearTimeout(t); rej(e) } })
          try { ws.send(JSON.stringify({ id: n, method, params })) } catch (e) { pending.delete(n); clearTimeout(t); rej(e) }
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
  say('Janitor Home is signed in to JanitorAI. All your devices share that login. You can close this window.')
  if (!STAY) setTimeout(async () => { server.close(); await settle(); process.exit(0) }, 1500)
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
  say(`Janitor Home PC helper ${VERSION} is running.`)
  openWindow()
  if (state !== 'error') say('When you have logged in, tap "Sign in on my PC" in Janitor Home (drawer tab, under JanitorAI). It works from your phone too.')
})
const quit = async () => { if (win) closeWindow(win); await settle(); process.exit(0) }
process.on('SIGINT', quit)
process.on('SIGTERM', quit)
