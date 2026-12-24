// The part of DeepSeek's API that RevFlow uses. It follows the documented behavior, but it is not
// DeepSeek and understands nothing: it says nothing about how good the real classifications are.
export const GOOD = {
  ai_inquiry_category: 'office-setup', intent: 'evaluating', summary: 'Wants desks and chairs for a new office.', confidence: 0.86,
  extracted: { products: ['desks', 'chairs'], quantity: 25, deadline: null },
}

export function fakeDeepSeek() {
  const requests = []
  /** Set reply to a function (message) => an answer object, a string sent as it is, a status code or
   * 'drop'. It may return a promise, which holds the answer back. */
  const ai = { key: 'fake-deepseek-key', requests, reply: null, handle, askedAbout: (text) => requests.filter((r) => r.message.includes(text)).length }

  function handle(request, response) {
    let text = ''
    request.on('data', (chunk) => (text += chunk))
    request.on('end', async () => {
      const send = (status, body) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(`\n\n${JSON.stringify(body)}`) // blank lines come first while it is busy
      if (request.method !== 'POST' || request.url !== '/chat/completions') return send(404, {})
      if (request.headers.authorization !== `Bearer ${ai.key}`) return send(401, { error: { message: 'bad key' } })
      const body = JSON.parse(text)
      if (body.model !== 'deepseek-flash' || body.thinking?.type !== 'disabled' || body.response_format?.type !== 'json_object' || !/json/.test(body.messages[0].content)) return send(400, { error: { message: 'bad request' } })
      const { message } = JSON.parse(body.messages[1].content)
      requests.push({ message, text })
      const reply = (await ai.reply?.(message)) ?? GOOD
      if (typeof reply === 'number') return send(reply, { error: { message: `made to fail for ${message}` } })
      if (reply === 'drop') return request.socket.destroy()
      return send(200, { choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: typeof reply === 'string' ? reply : JSON.stringify(reply) } }] })
    })
  }
  return ai
}
