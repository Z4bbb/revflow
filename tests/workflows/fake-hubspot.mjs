// The parts of HubSpot's API that RevFlow uses, in memory. It follows the documented behavior, but it is
// not HubSpot: passing against it does not prove that the real service accepts the same requests.
const CONTACT_FIELDS = ['email', 'firstname', 'lastname', 'phone', 'company']
const DEAL_FIELDS = ['dealname', 'pipeline', 'dealstage', 'description', 'hs_priority']

export function fakeHubSpot() {
  const contacts = new Map(), deals = new Map(), properties = new Map(), links = new Set(), notes = new Map(), requests = []
  // HubSpot's own property. The setup checks that it offers these values.
  const priority = { name: 'hs_priority', options: ['low', 'medium', 'high'].map((value) => ({ value })) }
  let nextId = 101
  /** Set to a function (method, path) => 503 | 'drop' | 'lose-answer' | undefined to cause
   * failures. It may return a promise, which holds the answer back. */
  const hub = { key: 'fake-service-key', contacts, deals, properties, links, notes, requests, fail: null, handle }

  const refuse = (type, values, isUpdate) => {
    const known = type === 'contacts' ? CONTACT_FIELDS : [...DEAL_FIELDS, ...properties.keys()]
    for (const [name, value] of Object.entries(values)) {
      if (!known.includes(name)) return `Property ${name} does not exist`
      const options = (name === 'hs_priority' ? priority : properties.get(name))?.options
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
    if (path === '/crm/v3/properties/deals/batch/read') return [200, { results: body.inputs.map((p) => (p.name === 'hs_priority' ? priority : properties.get(p.name))).filter(Boolean) }]
    if (path === '/account-info/v3/details' && method === 'GET') return [200, { portalId: 12345, uiDomain: 'app.hubspot.com' }]
    if (path === '/crm/v3/objects/notes/search' && method === 'POST') {
      const { propertyName, operator, value } = body.filterGroups[0].filters[0]
      if (propertyName !== 'associations.deal' || operator !== 'EQ') return [400, {}]
      const found = [...notes.values()].filter((note) => note.deals.includes(value))
      return [200, { total: found.length, results: found.map((note) => ({ id: note.id, properties: { hs_note_body: note.body } })) }]
    }
    if (path === '/crm/v3/objects/notes' && method === 'POST') {
      const to = (typeId) => body.associations.filter((a) => a.types[0].associationTypeId === typeId).map((a) => a.to.id)
      const note = { id: String(nextId++), body: body.properties.hs_note_body, deals: to(214), contacts: to(202) }
      if (!body.properties.hs_timestamp || !note.deals.every((id) => deals.has(id)) || !note.contacts.every((id) => contacts.has(id))) return [400, {}]
      notes.set(note.id, note)
      return [201, { id: note.id, properties: body.properties }]
    }
    if (path === '/crm/v3/objects/deals/batch/read' && method === 'POST') {
      if (body.inputs.length < 1 || body.inputs.length > 100) return [400, {}]
      const found = body.inputs.map(({ id }) => deals.get(id)).filter(Boolean)
      const results = found.map((deal) => ({ id: deal.id, properties: Object.fromEntries(body.properties.map((name) => [name, deal.properties[name] || null])) }))
      return [found.length === body.inputs.length ? 200 : 207, { results }]
    }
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
      if (request.method === 'GET' && text) return send(400, { message: 'a GET has no body' })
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
