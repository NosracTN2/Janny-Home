// Janitor Home — backend worker.
// Only job: a fallback proxy for Discover searches, used when the browser
// can't reach Chub / JannyAI directly. Restricted to the two search hosts.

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

spindle.onFrontendMessage(async (payload, userId) => {
  if (!payload || payload.type !== 'jh_proxy') return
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
})

spindle.log.info('Janitor Home backend ready')
