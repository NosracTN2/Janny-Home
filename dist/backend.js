// Janitor Home — backend worker.
//  1. A fallback proxy for JannyAI / Chub searches, used when the browser can't
//     reach them directly. Restricted to the search hosts.
//  2. A Datacat bridge. Datacat's client API needs headers a browser can't send
//     cross-origin, and its install ID / security-check lease should stay out of
//     page code, so every Datacat call goes through here. Only an allowlist of
//     read + import routes is reachable; secrets live in the encrypted enclave.

const VERSION = '2.0.0'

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

// ───────────────────────── router ─────────────────────────

spindle.onFrontendMessage(async (payload, userId) => {
  if (!payload || typeof payload !== 'object') return
  if (payload.type === 'jh_proxy') return handleProxy(payload, userId)
  if (payload.type === 'jh_dc') return handleDatacat(payload, userId)
})

spindle.log.info('Janitor Home backend ready')
