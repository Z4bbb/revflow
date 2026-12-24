// Gets the real classifications of the 23 leads without the API key ever leaving n8n.
//   node tests/evaluation/ask-deepseek.mjs build <file>   writes a workflow to import and execute by hand
//   node tests/evaluation/ask-deepseek.mjs save <run>     saves the answers of its newest run in tests/results/<run>/
// The questions are made by the code of 07-ai-classification.json, so they are the ones RevFlow asks.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { classified } from './dataset.mjs'

const ID = 'revflowEvaluate8'
const text = readFileSync(new URL('../../workflows/07-ai-classification.json', import.meta.url), 'utf8')
const workflow = JSON.parse(text)
const node = (name) => workflow.nodes.find((n) => n.name === name)
const prepare = node('Prepare the question').parameters.jsCode
const [, action, target] = [process.argv[1], ...process.argv.slice(2)]

if (action === 'build' && target) {
  const ask = new Function('$', '$input', prepare)
  const questions = classified.map(({ id, submission }) => {
    const row = { id: 1, message: submission.message, classifiedRowId: null }
    return { caseId: id, request: ask(() => ({ first: () => ({ json: row }) }), { all: () => [{ json: row }] })[0].json.request }
  })
  const deepSeek = structuredClone(node('Ask DeepSeek'))
  delete deepSeek.credentials; delete deepSeek.onError
  Object.assign(deepSeek, { position: [480, 0], onError: 'continueRegularOutput' })
  deepSeek.parameters.options.batching = { batch: { batchSize: 3, batchInterval: 1000 } }
  const code = (id, name, x, jsCode) => ({ id, name, type: 'n8n-nodes-base.code', typeVersion: 2, position: [x, 0], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode } })
  const to = (name) => ({ main: [[{ node: name, type: 'main', index: 0 }]] })
  writeFileSync(target, JSON.stringify({ id: ID, name: 'RevFlow - Evaluation', nodes: [
    { id: 'e0000000-0000-4000-8000-000000000001', name: 'Run by hand', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 0], parameters: {} },
    code('e0000000-0000-4000-8000-000000000002', 'Questions', 240, `return ${JSON.stringify(questions)}.map((json) => ({ json }))\n`),
    deepSeek,
    code('e0000000-0000-4000-8000-000000000003', 'Collect the answers', 720, `const questions = $('Questions').all()
return $input.all().map(({ json }, i) => ({ json: { caseId: questions[i].json.caseId, statusCode: json.statusCode ?? 0, model: json.body?.model ?? null, finishReason: json.body?.choices?.[0]?.finish_reason ?? null, content: json.body?.choices?.[0]?.message?.content ?? null, tokens: json.body?.usage?.total_tokens ?? null } }))
`),
  ], connections: { 'Run by hand': to('Questions'), Questions: to('Ask DeepSeek'), 'Ask DeepSeek': to('Collect the answers') },
  settings: { ...workflow.settings, saveManualExecutions: true, executionTimeout: 600 }, active: false, pinData: {}, tags: [] }, null, 2))
  console.log(`${questions.length} questions. They hold the message only: no name, company or address.`)
} else if (action === 'save' && /^[\w-]+$/.test(target ?? '')) {
  const folder = new URL(`../results/${target}/`, import.meta.url), file = new URL('ai-answers.json', folder)
  if (existsSync(file)) throw new Error(`${target} already has answers. Results are kept: choose a new name.`)
  // n8n stores a run as a flat list in which texts that are numbers point to other entries.
  const read = `const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync('/home/node/.n8n/database.sqlite', { readOnly: true })
const run = db.prepare("select e.id, e.startedAt, x.data from execution_entity e join execution_data x on x.executionId = e.id where e.workflowId = ? and e.status = 'success' order by e.id desc limit 1").get('${ID}')
if (!run) throw new Error('no finished run')
const flat = JSON.parse(run.data)
const open = (value) => typeof value !== 'string' ? value : (value = flat[value], typeof value !== 'object' || value === null ? value : Array.isArray(value) ? value.map(open) : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, open(v)])))
const step = (v, key) => { const next = v[key]; return typeof next === 'string' ? flat[next] : next }
const runs = ['resultData', 'runData', 'Collect the answers', 0, 'data', 'main', 0].reduce(step, flat[0])
console.log(JSON.stringify({ executionId: String(run.id), askedAt: run.startedAt, answers: runs.map((item) => step(typeof item === 'string' ? flat[item] : item, 'json')).map((json) => Object.fromEntries(Object.entries(json).map(([k, v]) => [k, open(v)]))) }))`
  const run = JSON.parse(execFileSync('docker', ['exec', '-i', 'revflow-n8n', 'node', '-'], { input: read, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }))
  const missing = classified.filter(({ id }) => !run.answers.some((a) => a.caseId === id && a.statusCode === 200 && a.content !== null)).map((l) => l.id)
  if (missing.length > 0) throw new Error(`No answer for ${missing.join(', ')}. Execute the workflow again.`)
  const promptVersion = Number(prepare.match(/Prompt version (\d+)/)[1])
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, JSON.stringify({ promptVersion, promptHash: createHash('sha256').update(prepare).digest('hex').slice(0, 12), ...run }, null, 2) + '\n')
  console.log(`Saved ${run.answers.length} answers of run ${run.executionId}.`)
} else {
  console.log('Use: build <file>, or save <run>, for example save 2026-12-25-run1'); process.exitCode = 1
}
