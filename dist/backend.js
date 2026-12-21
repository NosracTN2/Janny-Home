// Janitor Home — backend worker.
//  1. A fallback proxy for JannyAI / Chub searches, used when the browser can't
//     reach them directly. Restricted to the search hosts.
//  2. A Datacat bridge. Datacat's client API needs headers a browser can't send
//     cross-origin, and its install ID / security-check lease should stay out of
//     page code, so every Datacat call goes through here. Only an allowlist of
//     read + import routes is reachable; secrets live in the encrypted enclave.
//  3. Avatar downloads for JanitorAI / JannyAI imports, when the image host
//     won't let the browser read the bytes. GET only, image hosts only.
//  4. The optional JanitorAI login. The long-lived refresh token stays in the
//     enclave; the page only ever gets the short-lived access token.
//     JanitorAI's own API (/hampter) is normally called from the browser. When
//     Cloudflare turns the browser away (its challenge page has no CORS headers,
//     so the browser only sees a failed request), the read-only catalogue calls
//     are made from here instead, from the user's own PC.
//  5. A bridge to JAR, if the user runs it on their PC, for hidden definitions and closed lorebooks.

const VERSION = '2.12.0'

// ───────────────────────── JannyAI / Chub proxy ─────────────────────────

const ALLOWED_HOSTS = new Set([
  'gateway.chub.ai',
  'api.chub.ai',
  'search.jannyai.com',
])

function isAllowed(rawUrl) {
  try {
    const url = new URL(rawUrl)
    return url.protocol === 'https:' && ALLOWED_HOSTS.has(url.hostname.toLowerCase())
  } catch {
    return false
  }
}

async function handleProxy(payload, userId) {
  const reqId = payload.reqId
  const reply = (data) => spindle.sendToFrontend({ type: 'jh_proxy_result', reqId, ...data }, userId)

  if (!isAllowed(payload.url)) {
    reply({ error: 'Host not allowed' })
    return
  }
  if (!spindle.permissions.has('cors_proxy')) {
    reply({ error: 'PERMISSION_DENIED:cors_proxy' })
    return
  }
  try {
    const init = payload.init || {}
    const res = await spindle.cors(payload.url, {
      method: init.method || 'GET',
      headers: init.headers || {},
      body: init.body,
    })
    reply({ status: res.status, body: res.body })
  } catch (err) {
    reply({ error: String((err && err.message) || err) })
  }
}

// ───────────────────────── Datacat bridge ─────────────────────────

const DC_ORIGIN = 'https://datacat.run'
const DC_PREFIX = '/api/client/v1'
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const CLIENT_ID_RE = /^[A-Za-z0-9._:-]{3,128}$/

const DC_GET = [
  /^\/capabilities$/,
  /^\/characters(?:\?.*)?$/,
  /^\/fresh(?:\?.*)?$/,
  /^\/tags(?:\?.*)?$/,
  /^\/creators\/[A-Za-z0-9:%_-]+\/(?:bootstrap|characters)(?:\?.*)?$/,
  new RegExp(`^\\/characters\\/${UUID}(?:\\?.*)?$`, 'i'),
  new RegExp(`^\\/characters\\/${UUID}\\/(?:card|avatar)(?:\\?.*)?$`, 'i'),
  new RegExp(`^\\/verifications\\/${UUID}$`, 'i'),
]
const DC_POST = [
  /^\/verifications$/,
  new RegExp(`^\\/verifications\\/(${UUID})\\/token$`, 'i'),
]
const CARD_OR_AVATAR = new RegExp(`^\\/characters\\/${UUID}\\/(?:card|avatar)(?:\\?.*)?$`, 'i')
const VERIFY_TOKEN = new RegExp(`^\\/verifications\\/(${UUID})\\/token$`, 'i')

function dcAllowed(path, method) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.includes('\\') || path.includes('..')) return false
  if (method === 'GET') return DC_GET.some((re) => re.test(path))
  if (method === 'POST') return DC_POST.some((re) => re.test(path))
  return false
}

const INSTALL_KEY = 'datacat.installation_id'
const LEASE_KEY = 'datacat.verification_lease'
const deviceKey = (id) => `datacat.verification.${String(id).toLowerCase()}`

// Enclave when the host has it; a per-process map otherwise.
const memoryStore = new Map()
const store = {
  async get(key, userId) {
    try { if (spindle.enclave) return await spindle.enclave.get(key, userId) } catch { /* fall back */ }
    return memoryStore.get(`${userId}:${key}`) ?? null
  },
  async put(key, value, userId) {
    try { if (spindle.enclave) { await spindle.enclave.put(key, String(value), userId); return } } catch { /* fall back */ }
    memoryStore.set(`${userId}:${key}`, String(value))
  },
  async del(key, userId) {
    try { if (spindle.enclave) { await spindle.enclave.delete(key, userId); return } } catch { /* fall back */ }
    memoryStore.delete(`${userId}:${key}`)
  },
}

function uuidv4() {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  const b = new Uint8Array(16)
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b)
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const installInFlight = new Map()
async function installationId(userId) {
  const existing = String((await store.get(INSTALL_KEY, userId)) || '')
  if (/^[A-Za-z0-9._:-]{16,160}$/.test(existing)) return existing
  if (installInFlight.has(userId)) return installInFlight.get(userId)
  const p = (async () => {
    const id = `janitorhome-${uuidv4()}`
    try { await store.put(INSTALL_KEY, id, userId) } finally { installInFlight.delete(userId) }
    return id
  })()
  installInFlight.set(userId, p)
  return p
}

function parseObj(v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v
  try { const o = JSON.parse(String(v || '')); return o && typeof o === 'object' && !Array.isArray(o) ? o : {} } catch { return {} }
}

async function readLease(userId) {
  const rec = parseObj(await store.get(LEASE_KEY, userId))
  const exp = Date.parse(String(rec.expiresAt || ''))
  if (!String(rec.token || '') || !Number.isFinite(exp) || exp <= Date.now() + 5000) return null
  return { token: String(rec.token), expiresAt: new Date(exp).toISOString() }
}

function headerValue(headers, name) {
  if (!headers || typeof headers !== 'object') return ''
  const want = name.toLowerCase()
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === want) return Array.isArray(v) ? String(v[0] || '') : String(v || '')
  }
  return ''
}

async function datacatRequest(payload, userId) {
  const path = String(payload.path || '').trim()
  const method = String(payload.method || 'GET').toUpperCase()
  if (!dcAllowed(path, method)) return { status: 400, body: JSON.stringify({ error: 'PATH_NOT_ALLOWED', message: 'That Datacat request isn’t available to Janitor Home.' }) }
  if (!spindle.permissions.has('cors_proxy')) return { status: 0, body: JSON.stringify({ error: 'PERMISSION_DENIED', message: 'Grant Janitor Home the “CORS proxy” permission to use Datacat.' }) }

  const clientId = CLIENT_ID_RE.test(String(payload.clientId || '')) ? String(payload.clientId) : ''
  const install = await installationId(userId)
  const binary = payload.responseType === 'arraybuffer'
  const headers = {
    Accept: binary ? 'image/avif,image/webp,image/png,image/jpeg,image/gif' : 'application/json',
    'X-Datacat-Client': `JanitorHome/${VERSION}`,
    'X-Datacat-Installation-Id': install,
  }
  if (clientId) headers['X-Datacat-Client-Id'] = clientId
  if (CARD_OR_AVATAR.test(path)) {
    const lease = await readLease(userId)
    if (lease) headers['X-Datacat-Verification-Lease'] = lease.token
  }

  let body
  if (method === 'POST') {
    let obj = parseObj(payload.body)
    if (path === '/verifications') {
      obj = { action: 'character-import', ...obj, installationId: install, clientName: 'Janitor Home', clientVersion: VERSION }
      if (clientId) obj.clientId = clientId
    }
    const ex = path.match(VERIFY_TOKEN)
    if (ex) {
      const deviceCode = await store.get(deviceKey(ex[1]), userId)
      if (!deviceCode) return { status: 410, body: JSON.stringify({ error: 'VERIFICATION_EXPIRED', message: 'The Datacat security check expired. Try again.' }) }
      obj = { ...obj, deviceCode, installationId: install }
      if (clientId) obj.clientId = clientId
    }
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(obj)
  }

  const res = await spindle.cors(`${DC_ORIGIN}${DC_PREFIX}${path}`, {
    method, headers, ...(body !== undefined ? { body } : {}),
    ...(binary ? { responseType: 'arraybuffer', mediaType: 'image' } : {}),
  })
  const status = Number(res?.status || 500)
  const out = {
    status,
    contentType: headerValue(res?.headers, 'content-type'),
    retryAfter: headerValue(res?.headers, 'retry-after'),
    encoding: res?.encoding || null,
    body: res?.body ?? '',
  }
  if (binary && status >= 200 && status < 300) return out

  // JSON: keep device codes and lease tokens on this side.
  const data = parseObj(out.body)
  if (status >= 200 && status < 300) {
    if (path === '/verifications' && data.verificationId && data.deviceCode) {
      await store.put(deviceKey(data.verificationId), String(data.deviceCode), userId)
      delete data.deviceCode
    }
    const ex = path.match(VERIFY_TOKEN)
    if (ex && data.leaseToken && data.expiresAt) {
      await store.put(LEASE_KEY, JSON.stringify({ token: String(data.leaseToken), expiresAt: String(data.expiresAt) }), userId)
      await store.del(deviceKey(ex[1]), userId)
      delete data.leaseToken
      data.leaseAvailable = true
    }
  } else if (status === 401 || status === 403) {
    if (CARD_OR_AVATAR.test(path) && (data.verificationRequired || data.securityCheckRequired)) await store.del(LEASE_KEY, userId)
  }
  out.body = JSON.stringify(data)
  return out
}

async function handleDatacat(payload, userId) {
  const reqId = payload.reqId
  try {
    const result = await datacatRequest(payload, userId)
    spindle.sendToFrontend({ type: 'jh_dc_result', reqId, ...result }, userId)
  } catch (err) {
    spindle.sendToFrontend({ type: 'jh_dc_result', reqId, error: String((err && err.message) || err) }, userId)
  }
}

// ───────────────────────── avatar images ─────────────────────────

const IMAGE_HOSTS = new Set([
  'ella.janitorai.com',
  'janitorsunite.b-cdn.net',
  'image.jannyai.com',
])

async function handleImage(payload, userId) {
  const reqId = payload.reqId
  const reply = (data) => spindle.sendToFrontend({ type: 'jh_img_result', reqId, ...data }, userId)
  let url
  try { url = new URL(String(payload.url || '')) } catch { return reply({ error: 'Bad image address' }) }
  if (url.protocol !== 'https:' || !IMAGE_HOSTS.has(url.hostname.toLowerCase()) || url.username || url.password) return reply({ error: 'Host not allowed' })
  if (!spindle.permissions.has('cors_proxy')) return reply({ error: 'PERMISSION_DENIED:cors_proxy' })
  try {
    const res = await spindle.cors(url.href, {
      method: 'GET',
      headers: { Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif' },
      responseType: 'arraybuffer', mediaType: 'image',
    })
    const status = Number(res?.status || 500)
    const contentType = headerValue(res?.headers, 'content-type')
    if (status < 200 || status >= 300) return reply({ status, contentType, body: '' })
    if (contentType && !/^image\//i.test(contentType)) return reply({ error: 'That address did not return an image' })
    reply({ status, contentType, encoding: res?.encoding || null, body: res?.body ?? '' })
  } catch (err) {
    reply({ error: String((err && err.message) || err) })
  }
}

// ───────────────────────── JanitorAI login ─────────────────────────
// JanitorAI signs in through Supabase. The user pastes the session cookie from
// janitorai.com once; we keep refreshing it here. Refresh tokens are single-use,
// so refreshes for one user never overlap.

const JA_AUTH = 'https://mcmzxtzommpnxkynddbo.supabase.co/auth/v1'
// JanitorAI's public "anon" key, the same one its website ships to every browser.
const JA_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jbXp4dHpvbW1wbnhreW5kZGJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjgzNzA3NDAsImV4cCI6MjA0Mzk0Njc0MH0.UfRPni4ga9Lmin8j0JjV5ouuK9bXp8tsqPJ8pMTDDAI'
const JA_KEY = 'janitorai.session'
const JWT_RE = /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/

// Bun, which runs Lumiverse extensions, always has atob. (Decoding through Node's Buffer
// instead trips Lumiverse's install scanner, which then refuses the extension.)
function b64urlDecode(s) {
  let t = String(s || '').replace(/-/g, '+').replace(/_/g, '/')
  while (t.length % 4) t += '='
  const bin = atob(t)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

function jwtClaims(jwt) {
  try {
    const p = JSON.parse(b64urlDecode(String(jwt).split('.')[1]))
    return { email: String(p.email || ''), exp: Number(p.exp || 0) * 1000 }
  } catch { return { email: '', exp: 0 } }
}

// The sb-…-auth-token cookie: "base64-<json>", sometimes split into .0/.1 chunks,
// raw JSON, or (as a last resort) a bare access token.
function parseJaSession(raw) {
  let s = String(raw || '').trim()
  if (!s) return null
  const parts = s.split(/[\s;]+/).map((p) => p.replace(/^sb-[^=]*=/, '')).filter(Boolean)
  const joined = parts.map((p, i) => (i === 0 ? p : p.replace(/^base64-/, ''))).join('')
  for (const cand of [joined, s]) {
    let c = cand
    try { c = decodeURIComponent(c) } catch { /* as is */ }
    let json = null
    if (c.startsWith('{')) { try { json = JSON.parse(c) } catch { /* not json */ } }
    if (!json) {
      try {
        const dec = b64urlDecode(c.replace(/^base64-/, ''))
        if (dec.includes('access_token')) json = JSON.parse(dec)
      } catch { /* not base64 json */ }
    }
    if (Array.isArray(json)) json = { access_token: json[0], refresh_token: json[1] }
    if (json && typeof json.access_token === 'string' && JWT_RE.test(json.access_token)) {
      return { access: json.access_token, refresh: String(json.refresh_token || '') }
    }
  }
  const m = s.match(JWT_RE)
  return m ? { access: m[0], refresh: '' } : null
}

async function jaAuth(path, init) {
  const res = await spindle.cors(`${JA_AUTH}${path}`, {
    method: init.method || 'GET',
    headers: { apikey: JA_ANON, Authorization: `Bearer ${init.bearer || JA_ANON}`, Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  })
  return { status: Number(res?.status || 0), data: parseObj(res?.body) }
}

async function readJa(userId) {
  const rec = parseObj(await store.get(JA_KEY, userId))
  return rec.access ? rec : null
}

async function saveJa(userId, access, refresh) {
  const { email, exp } = jwtClaims(access)
  const rec = { access, refresh: refresh || '', exp, email }
  await store.put(JA_KEY, JSON.stringify(rec), userId)
  return rec
}

const jaRefreshing = new Map()
async function refreshJa(userId, refresh) {
  if (jaRefreshing.has(userId)) return jaRefreshing.get(userId)
  const p = (async () => {
    if (!refresh) { await store.del(JA_KEY, userId); return { dead: true } }
    let r
    try { r = await jaAuth('/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: refresh } }) } catch { return { transient: true } }
    if (r.status >= 200 && r.status < 300 && r.data.access_token) return { rec: await saveJa(userId, String(r.data.access_token), String(r.data.refresh_token || refresh)) }
    if (r.status === 400 || r.status === 401 || r.status === 403) { await store.del(JA_KEY, userId); return { dead: true } }
    return { transient: true }
  })()
  jaRefreshing.set(userId, p)
  try { return await p } finally { jaRefreshing.delete(userId) }
}

// The sign-in bookmark: it runs on janitorai.com, encrypts the session there with this
// per-user key (AES-GCM, so it also proves the message came from the bookmark), and hands it
// to Janitor Home. The key lives in the encrypted store, so one bookmark works on every device.
const JA_LINK_KEY = 'janitorai.linkkey'
const LINK_MAX_AGE = 15 * 60 * 1000
const linkSeen = new Map() // userId -> recent IVs, so one message can't be used twice

function b64urlBytes(s) {
  let t = String(s || '').replace(/-/g, '+').replace(/_/g, '/')
  while (t.length % 4) t += '='
  const bin = atob(t)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
function bytesB64url(bytes) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const linkKeyInFlight = new Map()
async function linkKey(userId) {
  const existing = String((await store.get(JA_LINK_KEY, userId)) || '')
  if (/^[A-Za-z0-9_-]{43}$/.test(existing)) return existing
  if (linkKeyInFlight.has(userId)) return linkKeyInFlight.get(userId)
  const p = (async () => {
    const c = globalThis.crypto
    if (!c || !c.subtle || typeof c.getRandomValues !== 'function') throw new Error('This Lumiverse server can’t make a sign-in bookmark (no WebCrypto).')
    const key = bytesB64url(c.getRandomValues(new Uint8Array(32)))
    await store.put(JA_LINK_KEY, key, userId)
    return key
  })()
  linkKeyInFlight.set(userId, p)
  try { return await p } finally { linkKeyInFlight.delete(userId) }
}

// "v1.<iv>.<ciphertext>" → the raw session text, or { error }.
async function openLink(userId, msg) {
  const m = /^v1\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{24,60000})$/.exec(String(msg || ''))
  if (!m) return { error: 'That sign-in link is damaged. Tap the bookmark on janitorai.com again.' }
  const stored = String((await store.get(JA_LINK_KEY, userId)) || '')
  if (!stored) return { error: 'This sign-in bookmark doesn’t belong to this Lumiverse account. Copy it again from the Janitor Home drawer tab.' }
  let plain
  try {
    const subtle = globalThis.crypto.subtle
    const key = await subtle.importKey('raw', b64urlBytes(stored), 'AES-GCM', false, ['decrypt'])
    plain = new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: b64urlBytes(m[1]) }, key, b64urlBytes(m[2])))
  } catch {
    return { error: 'This sign-in bookmark doesn’t belong to this Lumiverse account. Copy it again from the Janitor Home drawer tab.' }
  }
  const body = parseObj(plain)
  const age = Date.now() - Number(body.t || 0)
  if (!(age < LINK_MAX_AGE && age > -LINK_MAX_AGE)) return { error: 'That sign-in link is too old, so it was ignored. Tap the bookmark on janitorai.com again.', stale: true }
  const seen = linkSeen.get(userId) || []
  if (seen.includes(m[1])) return { error: 'That sign-in link was already used.', stale: true }
  seen.push(m[1])
  if (seen.length > 20) seen.shift()
  linkSeen.set(userId, seen)
  if (typeof body.raw !== 'string' || !body.raw) return { error: 'The bookmark didn’t find a JanitorAI login on that page. Log in there first, then tap it again.' }
  return { raw: body.raw }
}

const jaPublic = (rec) => (rec ? { loggedIn: true, email: rec.email || '', accessToken: rec.access, exp: rec.exp || 0 } : { loggedIn: false })

async function setJa(userId, raw, from) {
  const again = from === 'helper' ? 'Tap “Sign in on my PC” and log in again.'
    : from === 'link' ? 'Log in to JanitorAI again and tap the bookmark.' : 'Log in to JanitorAI again and copy a fresh cookie.'
  const pair = parseJaSession(raw)
  if (!pair) {
    return { loggedIn: false, error: from === 'helper' ? 'The PC helper didn’t pick up a usable JanitorAI login. Tap “Sign in on my PC” and log in again.'
      : from === 'link' ? 'The bookmark didn’t find a JanitorAI login on that page. Log in there first, then tap it again.'
        : 'That doesn’t look like a JanitorAI session. Copy the whole sb-…-auth-token cookie value.' }
  }
  const { exp } = jwtClaims(pair.access)
  if ((!exp || exp - Date.now() < 120000) && pair.refresh) {
    const r = await refreshJa(userId, pair.refresh)
    if (r.rec) return jaPublic(r.rec)
    return { loggedIn: false, error: r.dead ? `That session has expired. ${again}` : 'Couldn’t reach JanitorAI’s sign-in service. Try again in a moment.' }
  }
  let v
  try { v = await jaAuth('/user', { bearer: pair.access }) } catch { v = { status: 0 } }
  if (v.status === 401 || v.status === 403) return { loggedIn: false, error: `That session has expired. ${again}` }
  if (!(v.status >= 200 && v.status < 300)) return { loggedIn: false, error: 'Couldn’t reach JanitorAI’s sign-in service. Try again in a moment.' }
  return jaPublic(await saveJa(userId, pair.access, pair.refresh))
}

// ───── The PC helper ─────
// "Janitor Home helper.cmd" runs on the PC with Lumiverse. It opens JanitorAI in a
// browser window of its own, picks up the login once the user has logged in (captcha
// and all), closes and wipes that window, then hands the login over here. It only
// answers requests with the X-Janitor-Home header at this PC's own address.
const HELPER_BASE = 'http://127.0.0.1:4646'

async function helperCall(path, method, body) {
  let res
  try {
    res = await spindle.cors(`${HELPER_BASE}${path}`, {
      method,
      headers: { Accept: 'application/json', 'X-Janitor-Home': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch { return { status: 0, data: {} } }
  return { status: Number(res?.status || 0), data: parseObj(res?.body) }
}

async function helperJa(userId, op) {
  if (op === 'cancel') { await helperCall('/cancel', 'POST'); return { loggedIn: false, helper: 'idle' } }
  let r = await helperCall(op === 'start' ? '/start' : '/session', op === 'start' ? 'POST' : 'GET')
  // Already logged in on the PC before Janitor Home asked: collect it now.
  if (op === 'start' && r.data.app === 'janitor-home-helper' && r.data.state === 'ready') r = await helperCall('/session', 'GET')
  if (!r.status) {
    return { loggedIn: false, helper: 'missing', error: 'The PC helper isn’t running. Double-click “Janitor Home helper” on the PC that runs Lumiverse, then tap “Sign in on my PC” again.' }
  }
  if (r.data.app !== 'janitor-home-helper') {
    return { loggedIn: false, helper: 'missing', error: 'Something else on the PC is using the helper’s address (port 4646). Close it, then start the helper again.' }
  }
  const state = String(r.data.state || '')
  if (state === 'ready' && typeof r.data.raw === 'string' && r.data.raw) {
    const out = await setJa(userId, r.data.raw, 'helper')
    await helperCall(out.loggedIn ? '/done' : '/cancel', 'POST')
    return { ...out, helper: out.loggedIn ? 'done' : 'error' }
  }
  if (state === 'done') {
    // Already handed over (another of your devices may have collected it).
    const rec = await readJa(userId)
    return rec ? { ...jaPublic(rec), helper: 'done' } : { loggedIn: false, helper: 'idle' }
  }
  if (state === 'error') return { loggedIn: false, helper: 'error', error: `The PC helper ran into a problem: ${String(r.data.problem || 'no details').slice(0, 240)}` }
  if (state === 'closed') return { loggedIn: false, helper: 'closed', error: 'The login window on the PC was closed before you logged in. Tap “Sign in on my PC” to open it again.' }
  return { loggedIn: false, helper: ['opening', 'waiting', 'idle'].includes(state) ? state : 'waiting' }
}

async function jaSession(payload, userId) {
  const action = String(payload.action || 'status')
  if (action === 'clear') { await store.del(JA_KEY, userId); return { loggedIn: false } }
  if (action === 'status') {
    const rec = await readJa(userId)
    return rec ? { loggedIn: true, email: rec.email || '' } : { loggedIn: false }
  }
  if (action === 'linkkey') return { key: await linkKey(userId) }
  if (!spindle.permissions.has('cors_proxy')) return { loggedIn: false, error: 'Grant Janitor Home the “CORS proxy” permission to keep a JanitorAI login.' }

  // A sign-in code from the bookmark can be pasted in the cookie box too.
  const pasted = String(payload.raw || '').trim()
  if (action === 'set' && !/^v1\./.test(pasted)) return setJa(userId, pasted, 'paste')
  if (action === 'helper') return helperJa(userId, String(payload.op || 'poll'))
  if (action === 'link' || action === 'set') {
    const r = await openLink(userId, action === 'link' ? payload.msg : pasted)
    if (r.error) return { loggedIn: false, error: r.error, stale: !!r.stale }
    return setJa(userId, r.raw, 'link')
  }

  if (action === 'token') {
    const rec = await readJa(userId)
    if (!rec) return { loggedIn: false }
    if (!payload.force && rec.exp - Date.now() > 120000) return jaPublic(rec)
    const r = await refreshJa(userId, rec.refresh)
    if (r.rec) return jaPublic(r.rec)
    if (r.dead) return { loggedIn: false, expired: true }
    // Couldn't refresh right now: hand back what we have while it's still valid.
    return rec.exp - Date.now() > 0 ? jaPublic(rec) : { loggedIn: true, email: rec.email || '', transient: true }
  }
  return { error: 'Unknown action' }
}

// ───── JanitorAI's catalogue from the PC, when the browser is turned away ─────
// Straight from the server, or (via: 'helper') through the PC helper's JanitorAI window.
const JA_ORIGIN = 'https://janitorai.com'
const JA_GET = [
  /^\/hampter\/characters(?:\?[^#\s]{0,4000})?$/,
  /^\/hampter\/characters\/[A-Za-z0-9-]{6,64}$/,
  /^\/hampter\/script\/[A-Za-z0-9-]{8,64}$/,
  /^\/hampter\/tags$/,
]
const JA_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function handleJaGet(payload, userId) {
  const reqId = payload.reqId
  const reply = (data) => spindle.sendToFrontend({ type: 'jh_jaget_result', reqId, ...data }, userId)
  const path = String(payload.path || '')
  if (!JA_GET.some((re) => re.test(path))) return reply({ error: 'Path not allowed' })
  if (!spindle.permissions.has('cors_proxy')) return reply({ error: 'PERMISSION_DENIED:cors_proxy' })
  try {
    let token = ''
    if (payload.auth) {
      const t = await jaSession({ action: 'token', force: !!payload.fresh }, userId)
      if (t && t.accessToken) token = t.accessToken
    }
    // Through the PC helper's JanitorAI window: a real browser on janitorai.com, which JanitorAI's
    // firewall lets through where it turns away servers and other sites' pages. The login goes
    // with the request to this PC's own address only; the helper keeps nothing.
    if (payload.via === 'helper') {
      const r = await helperCall('/ja', 'POST', { path, ...(token ? { token } : {}) })
      if (!r.status) return reply({ helper: 'missing' })
      if (r.data.app !== 'janitor-home-helper') return reply({ helper: 'other' })
      if (r.status === 404 || Number(r.data.version || 0) < 2) return reply({ helper: 'old' })
      if (r.data.problem) return reply({ helper: String(r.data.problem), message: String(r.data.message || '').slice(0, 300) })
      return reply({ helper: 'ok', status: Number(r.data.status || 0), body: String(r.data.body || '').slice(0, 4000000), signedIn: !!token })
    }
    const res = await spindle.cors(`${JA_ORIGIN}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': JA_UA, Referer: `${JA_ORIGIN}/`, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    })
    reply({ status: Number(res?.status || 0), body: String(res?.body || '').slice(0, 4000000), signedIn: !!token })
  } catch (err) {
    reply({ error: String((err && err.message) || err) })
  }
}

async function handleJa(payload, userId) {
  const reqId = payload.reqId
  try {
    const out = await jaSession(payload, userId)
    spindle.sendToFrontend({ type: 'jh_ja_result', reqId, ...out, error: undefined, problem: out.error || '' }, userId)
  } catch (err) {
    spindle.sendToFrontend({ type: 'jh_ja_result', reqId, error: String((err && err.message) || err) }, userId)
  }
}

// ───────────────────────── JAR, on the user's PC ─────────────────────────
// JAR (Janitor AI Ripper) is a separate app with a small web API, by default at
// http://localhost:4577 on the same PC as Lumiverse. It reads a hidden definition
// by opening a chat with the bot in its own browser window, signed into the
// user's JanitorAI account. Only the routes below are called, and only at a
// local or private-network address. Lumiverse's server fetch gives up after
// 30 seconds while JAR answers only once it's done, so a slow job is started
// and then followed through the records JAR saves.

const JAR_DEFAULT = 'http://127.0.0.1:4577'
const JAI_ID = new RegExp(`^${UUID}$`, 'i')
const JAR_REC = /^\d{10,16}-[a-z0-9]{1,16}$/i
const JAR_INSPECT_MS = 3 * 60 * 1000
const JAR_CAPTURE_MS = 6 * 60 * 1000
const JAR_BOOK_MS = 6 * 60 * 1000
const JAR_FIELDS = ['name', 'description', 'personality', 'scenario', 'firstMessage', 'alternateGreetings', 'exampleMessages', 'creatorNotes', 'tags', 'definitionSource']
const JAR_META = ['id', 'name', 'chat_name', 'description', 'tags', 'custom_tags', 'creator_name', 'creator_id', 'avatar', 'first_message', 'first_messages', 'allow_proxy', 'showdefinition']

function jarBase(raw) {
  let u
  try { u = new URL(String(raw || '').trim() || JAR_DEFAULT) } catch { return null }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  const local = h === 'localhost' || h.endsWith('.localhost') || h === '::1' || /^127\./.test(h)
    || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h) // Tailscale
    || h.endsWith('.local') || h.endsWith('.ts.net')
  return local ? u.origin : null
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const timedOut = (err) => /timed out/i.test(String((err && err.message) || err))

async function jarCall(base, path, body) {
  const res = await spindle.cors(`${base}${path}`, body === undefined
    ? { method: 'GET', headers: { Accept: 'application/json' } }
    : { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const status = Number(res && res.status) || 0
  let data = null
  try { data = JSON.parse(String((res && res.body) || '')) } catch { /* not JSON */ }
  if (status < 200 || status >= 300) {
    throw Object.assign(new Error((data && typeof data.error === 'string' && data.error) || `JAR answered HTTP ${status}`), { jarStatus: status })
  }
  if (!data || typeof data !== 'object') throw Object.assign(new Error('Something answered at that address, but it isn’t JAR.'), { notJar: true })
  return data
}

const jarScripts = (list) => (Array.isArray(list) ? list : []).filter((sc) => sc && typeof sc === 'object').slice(0, 40)
  .map((sc) => ({ id: String(sc.id || ''), type: String(sc.type || ''), title: String(sc.title || sc.name || '').slice(0, 200), is_public: sc.is_public, is_code_public: sc.is_code_public }))

function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return null
  const out = {}
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k]
  return out
}

const jarRecord = (rec) => ({
  id: String(rec.id || ''),
  characterId: String(rec.characterId || ''),
  cardPublic: !!rec.cardPublic,
  // JAR has read the prompt JanitorAI built in its chat (closed lorebook text included).
  captured: !!rec.payload,
  character: pick(rec.character, JAR_FIELDS),
  meta: rec.meta ? { ...pick(rec.meta, JAR_META), scripts: jarScripts(rec.meta.scripts) } : null,
})

// Closed lorebooks only ever reach JAR as the entries JanitorAI put into its chat's
// prompt. JAR's own AI (set in JAR's settings) turns that text back into lorebook
// entries with keywords; JAR keeps the result with the record, so it's built once.
async function jarLorebook(base, recId) {
  const rec = await jarCall(base, `/api/captures/${recId}`)
  if (!rec.payload) throw new Error('JAR hasn’t opened a chat with this bot yet.')
  const built = (r) => {
    const p = r && r.privateLorebookReconstruction
    return p && p.worldInfo && p.worldInfo.entries && typeof p.worldInfo.entries === 'object' ? p : null
  }
  const had = built(rec)
  if (had) return { worldInfo: { entries: had.worldInfo.entries }, model: String(had.reconstructedModel || ''), reused: true }
  // "Advanced" (scripted) lorebooks need JAR to hand the AI the whole prompt.
  const fromRaw = Array.isArray(rec.meta && rec.meta.scripts) && rec.meta.scripts.some((sc) => sc && sc.type === 'advanced')
  const started = Date.now()
  try {
    const out = await jarCall(base, '/api/extract', { id: recId, fromRaw })
    if (!out.worldInfo || !out.worldInfo.entries) throw new Error('JAR’s AI didn’t send back a lorebook.')
    return { worldInfo: { entries: out.worldInfo.entries }, model: '' }
  } catch (err) {
    if (!timedOut(err)) throw err
  }
  while (Date.now() - started < JAR_BOOK_MS) {
    await pause(4000)
    const p = built(await jarCall(base, `/api/captures/${recId}`).catch(() => null))
    // There was none before this call, so any that appears is this one's.
    if (p) return { worldInfo: { entries: p.worldInfo.entries }, model: String(p.reconstructedModel || '') }
  }
  throw new Error('JAR’s AI is taking unusually long to rebuild the lorebook. Check JAR on your PC, then try again.')
}

// JAR runs one browser job at a time; while one runs, its status check says "not ready"
// without opening anything. Once it says ready, the job is over.
async function jarIdle(base) {
  const s = await jarCall(base, '/api/status').catch(() => null)
  return !!(s && s.ready) ? { loggedIn: !!s.loggedIn } : null
}

async function jarInspect(base, charId) {
  const started = Date.now()
  // The records JAR has already, so a slow lookup's new one can be told apart.
  const had = await jarCall(base, '/api/captures').catch(() => null)
  const before = new Set(Array.isArray(had) ? had.map((item) => String((item && item.id) || '')) : [])
  try {
    const out = await jarCall(base, '/api/inspect', { url: `https://janitorai.com/characters/${charId}` })
    const id = String(out.id || '')
    // The saved record also carries the bot's JanitorAI details.
    const rec = JAR_REC.test(id) ? await jarCall(base, `/api/captures/${id}`).catch(() => null) : null
    if (rec && String(rec.characterId) === charId) return jarRecord(rec)
    return { id, characterId: charId, cardPublic: !!out.cardPublic, character: pick(out.character, JAR_FIELDS), meta: null }
  } catch (err) {
    if (!timedOut(err)) throw err
  }
  // Still working: its record shows up in JAR's list once the lookup is done.
  const checked = new Set()
  for (let round = 1; Date.now() - started < JAR_INSPECT_MS; round++) {
    await pause(3000)
    const list = await jarCall(base, '/api/captures').catch(() => null)
    for (const item of Array.isArray(list) ? list : []) {
      const id = String((item && item.id) || '')
      if (!JAR_REC.test(id) || checked.has(id) || before.has(id)) continue
      const rec = await jarCall(base, `/api/captures/${id}`).catch(() => null)
      if (!rec) continue
      checked.add(id)
      if (String(rec.characterId) === charId) return jarRecord(rec)
    }
    if (round % 4 === 0 && await jarIdle(base)) {
      throw new Error('JAR stopped without finding the bot. Its window on your PC should say why.')
    }
  }
  throw new Error('JAR is still looking the bot up. Check JAR on your PC, then try again.')
}

async function jarCapture(base, recId) {
  const started = Date.now()
  try {
    const out = await jarCall(base, '/api/capture', { id: recId })
    return { id: String(out.id || recId), character: pick(out.character, JAR_FIELDS), partial: !!out.partial, captured: !out.partial }
  } catch (err) {
    if (!timedOut(err)) throw err
  }
  // JAR saves the chat's prompt first, then (with its neutral probe) what it read from it.
  // A bot with a public definition already says 'janitor' before the chat, so the probe is
  // what shows the chat is over. Once JAR is idle, a saved prompt is enough.
  const done = async (idle = false) => {
    const rec = await jarCall(base, `/api/captures/${recId}`).catch(() => null)
    const src = rec && rec.character && rec.character.definitionSource
    if (!src) return null
    if (src === 'partial') return { ...jarRecord(rec), partial: true }
    return rec.payload && (idle || (rec.probePayload !== undefined && src !== 'pending')) ? { ...jarRecord(rec), partial: false } : null
  }
  for (let round = 1; Date.now() - started < JAR_CAPTURE_MS; round++) {
    await pause(4000)
    const got = await done()
    if (got) return got
    if (round % 3 === 0) {
      const idle = await jarIdle(base)
      if (idle) {
        const late = await done(true)
        if (late) return late
        throw new Error(idle.loggedIn
          ? 'JAR stopped before it could read the definition. Its window on your PC should say why.'
          : 'JAR isn’t signed in to JanitorAI any more. Sign in again in JAR on your PC, then try again.')
      }
    }
  }
  throw new Error('JAR is taking unusually long. Check JAR on your PC, then try again.')
}

function jarProblem(err, base) {
  const msg = String((err && err.message) || err)
  if (/No lorebook text to extract/i.test(msg)) return 'JAR’s chat with the bot didn’t bring up any closed lorebook entries, so there was nothing to rebuild.'
  if (/Extraction LLM is not configured/i.test(msg)) return 'JAR has no AI set up for rebuilding lorebooks. Pick one in JAR’s ⚙ Settings, then try again.'
  if (/Could not parse JSON from the model|model produced no entries|empty response/i.test(msg)) return 'JAR’s AI didn’t give back a usable lorebook. Try again, or pick another model in JAR’s ⚙ Settings.'
  if (/Extraction LLM HTTP/i.test(msg)) return `JAR’s AI refused: ${msg.replace(/^.*?Extraction LLM /i, '').slice(0, 220)}`
  if (/PERMISSION_DENIED/.test(msg)) return 'Janitor Home needs Lumiverse’s “CORS proxy” permission to reach JAR.'
  if (/not logged into janitorai/i.test(msg)) return 'JAR isn’t signed in to JanitorAI. On your PC, open JAR, sign in to JanitorAI there, then try again.'
  if (/browser is busy/i.test(msg)) return 'JAR is busy with another job. Wait for it to finish, then try again.'
  if (/forbids proxy/i.test(msg)) return 'The creator turned off proxy use for this bot, so JAR can’t read its hidden definition.'
  if (err && (err.jarStatus || err.notJar)) return `JAR: ${msg}`
  if (/timed out|refused|unable to connect|ECONN|fetch failed|socket|network/i.test(msg)) {
    return `JAR isn’t answering at ${base}. Make sure it’s running on the same PC as Lumiverse (start.bat, or npm start).`
  }
  return msg
}

async function handleJar(payload, userId) {
  const reqId = payload.reqId
  const reply = (data) => spindle.sendToFrontend({ type: 'jh_jar_result', reqId, ...data }, userId)
  const base = jarBase(payload.base)
  if (!base) return reply({ error: 'JAR’s address has to be on this PC or your own network, like http://localhost:4577.' })
  if (!spindle.permissions.has('cors_proxy')) return reply({ error: jarProblem(new Error('PERMISSION_DENIED'), base) })
  const op = String(payload.op || '')
  try {
    if (op === 'version') {
      const v = await jarCall(base, '/api/version')
      return reply({ version: String(v.version || '') })
    }
    if (op === 'status') {
      const s = await jarCall(base, '/api/status')
      return reply({ ready: !!s.ready, loggedIn: !!s.loggedIn })
    }
    if (op === 'record') {
      const id = String(payload.recId || '')
      if (!JAR_REC.test(id)) return reply({ error: 'Bad JAR record' })
      const rec = await jarCall(base, `/api/captures/${id}`).catch((e) => { if (e.jarStatus === 404) return null; throw e })
      return reply({ record: rec ? jarRecord(rec) : null })
    }
    if (op === 'inspect') {
      const id = String(payload.charId || '').toLowerCase()
      if (!JAI_ID.test(id)) return reply({ error: 'Bad JanitorAI character ID' })
      return reply({ record: await jarInspect(base, id) })
    }
    if (op === 'lorebook') {
      const id = String(payload.recId || '')
      if (!JAR_REC.test(id)) return reply({ error: 'Bad JAR record' })
      return reply(await jarLorebook(base, id))
    }
    if (op === 'capture') {
      const id = String(payload.recId || '')
      if (!JAR_REC.test(id)) return reply({ error: 'Bad JAR record' })
      return reply({ record: await jarCapture(base, id) })
    }
    reply({ error: 'Unknown JAR action' })
  } catch (err) {
    reply({ error: jarProblem(err, base) })
  }
}

// ───────────────────────── router ─────────────────────────

spindle.onFrontendMessage(async (payload, userId) => {
  if (!payload || typeof payload !== 'object') return
  if (payload.type === 'jh_proxy') return handleProxy(payload, userId)
  if (payload.type === 'jh_dc') return handleDatacat(payload, userId)
  if (payload.type === 'jh_img') return handleImage(payload, userId)
  if (payload.type === 'jh_ja') return handleJa(payload, userId)
  if (payload.type === 'jh_jaget') return handleJaGet(payload, userId)
  if (payload.type === 'jh_jar') return handleJar(payload, userId)
})

spindle.log.info('Janitor Home backend ready')
