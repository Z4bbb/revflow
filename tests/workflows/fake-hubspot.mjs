// The parts of HubSpot's API that RevFlow uses, in memory. It follows the documented behavior, but it is
// not HubSpot: passing against it does not prove that the real service accepts the same requests.
const CONTACT_FIELDS = ['email', 'firstname', 'lastname', 'phone', 'company']
const DEAL_FIELDS = ['dealname', 'pipeline', 'dealstage', 'description']

export function fakeHubSpot() {
  const contacts = new Map(), deals = new Map(), properties = new Map(), links = new Set(), requests = []
  let nextId = 101
  /** Set to a function (method, path) => 503 | 'drop' | 'lose-answer' | undefined to cause
   * failures. It may return a promise, which holds the answer back. */
  const hub = { key: 'fake-service-key', contacts, deals, properties, links, requests, fail: null, handle }

  const refuse = (type, values, isUpdate) => {
    const known = type === 'contacts' ? CONTACT_FIELDS : [...DEAL_FIELDS, ...properties.keys()]
    for (const [name, value] of Object.entries(values)) {
      if (!known.includes(name)) return `Property ${name} does not exist`
      const options = properties.get(name)?.options
      // HubSpot documents that an empty text clears a value. It does not say so for creating.
      if (value === '' && isUpdate) continue
      if (options && !options.some((o) => o.value === value)) return `${value} is not an option of ${name}`
    }
    return null
  }

  function answer(method, url, body) {
    const path = decodeURIComponent(url.pathname)
    const idProperty = url.searchParams.get('idProperty')
    if (path === '/crm/v3/properties/deals' && method === 'POST') {
      if (properties.has(body.name)) return [409, {}]
      properties.set(body.name, body)
      return [201, body]
    }
    if (path === '/crm/v3/properties/deals/batch/read') return [200, { results: body.inputs.map((p) => properties.get(p.name)).filter(Boolean) }]
    const link = path.match(/^\/crm\/v4\/objects\/deals\/(\d+)\/associations\/default\/contacts\/(\d+)$/)
    if (link && method === 'PUT') {
      if (!deals.has(link[1]) || !contacts.has(link[2])) return [404, {}]
      links.add(`${link[1]}-${link[2]}`)
      return [200, { status: 'COMPLETE' }]
    }
    const object = path.match(/^\/crm\/v3\/objects\/(contacts|deals)(?:\/(.+))?$/)
    if (!object) return [404, {}]
    const [, type, key] = object
    const store = type === 'contacts' ? contacts : deals
    const unique = type === 'contacts' ? 'email' : 'revflow_submission_id'
    const problem = refuse(type, body.properties, method === 'PATCH')
    if (problem) return [400, { message: problem, correlationId: 'fake-correlation-id' }]
    const find = (value) => [...store.values()].find((r) => r.properties[unique] === value)
    if (method === 'POST') {
      if (find(body.properties[unique])) return [409, {}]
      const record = { id: String(nextId++), properties: { ...body.properties } }
      store.set(record.id, record)
      return [201, record]
    }
    const record = idProperty === unique ? find(key) : store.get(key)
    if (!record) return [404, {}]
    Object.assign(record.properties, body.properties)
    return [200, record]
  }

  function handle(request, response) {
    let text = ''
    request.on('data', (chunk) => (text += chunk))
    request.on('end', async () => {
      const url = new URL(request.url, 'http://fake')
      requests.push(`${request.method} ${url.pathname}`)
      const send = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
      if (request.headers.authorization !== `Bearer ${hub.key}`) return send(401, { message: 'bad key' })
      const failure = await hub.fail?.(request.method, url.pathname)
      if (typeof failure === 'number') return send(failure, { message: 'made to fail for ana@example.com', correlationId: 'fake-correlation-id' })
      if (failure === 'drop') return request.socket.destroy()
      const result = answer(request.method, url, text ? JSON.parse(text) : {})
      if (failure === 'lose-answer') return request.socket.destroy() // HubSpot did it, but nobody heard back
      return send(...result)
    })
  }
  return hub
}
