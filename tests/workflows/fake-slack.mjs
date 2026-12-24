// The one Slack method that RevFlow uses. It follows the documented behavior, but it is not Slack.
export function fakeSlack() {
  const messages = []
  /** Set reply to a function (message) => an error code such as 'not_in_channel', a status code, 'drop'
   * (refuses to talk) or 'lose-answer' (posts it, but nobody hears back). May return a promise. */
  const slack = { token: 'xoxb-fake', messages, reply: null, handle, about: (text) => messages.filter((m) => JSON.stringify(m).includes(text)) }

  function handle(request, response) {
    let text = ''
    request.on('data', (chunk) => (text += chunk))
    request.on('end', async () => {
      const send = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
      if (request.method !== 'POST' || request.url !== '/api/chat.postMessage') return send(404, { ok: false, error: 'unknown_method' })
      if (request.headers.authorization !== `Bearer ${slack.token}`) return send(200, { ok: false, error: 'invalid_auth' })
      const message = JSON.parse(text)
      const reply = await slack.reply?.(message)
      if (reply === 'drop') return request.socket.destroy()
      if (typeof reply === 'number') return send(reply, { ok: false, error: reply === 429 ? 'ratelimited' : undefined })
      if (reply && reply !== 'lose-answer') return send(200, { ok: false, error: reply })
      messages.push(message)
      if (reply === 'lose-answer') return request.socket.destroy()
      return send(200, { ok: true, channel: 'C0FAKE', ts: `1766500000.${String(messages.length).padStart(6, '0')}` })
    })
  }
  return slack
}
