// Alerts, the deletion of old data, and backup and restore, in a throwaway n8n with fake services (n8n-harness.mjs).
// Run: node --test tests/workflows/reliability.integration.mjs   (Docker must be running; backup and restore need Windows PowerShell)
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after, afterEach } from 'node:test'
import { fileURLToPath } from 'node:url'
import { minutesAgo, startN8n } from './n8n-harness.mjs'

const NAME = 'revflow-reliability-test'
const { hubspot, slack, post, rows, rowsOf, edit, recover, alert, cleanUp, until, settled, lead, waitReady, waitHooks, encryptionKey } = startN8n({ name: NAME, port: 5694 })
afterEach(() => { hubspot.fail = null; slack.reply = null })
const alertsAbout = (text) => slack.messages.filter((m) => /needs? attention|stopped with/.test(m.text) && JSON.stringify(m).includes(text))
const short = (sent) => sent.submissionId.slice(0, 8)
const DAY = 24 * 60
const folder = mkdtempSync(join(tmpdir(), 'revflow-backup-'))
after(() => rmSync(folder, { recursive: true, force: true }))

test('alert: a failed lead is reported once, without personal data', async () => {
  const sent = lead({ companyName: 'Quiet Harbor' }); hubspot.fail = () => 401
  await post('lead-intake', sent); await settled(sent.email)
  await alert(); await alert()
  assert.equal(alertsAbout(short(sent)).length, 1)
  const text = JSON.stringify(alertsAbout(short(sent)))
  assert.match(text, /HubSpot update failed.*rejected the service key/)
  for (const secret of [sent.email, 'Quiet Harbor', 'Reyes', sent.message]) assert.ok(!text.includes(secret))
})

test('alert: a lead that fails again after a repair is reported again', async () => {
  const sent = lead(); hubspot.fail = () => 401
  await post('lead-intake', sent); await settled(sent.email); await alert()
  await edit((await rowsOf(sent.email))[0], { status: 'classified', attempts: 0, lastAttemptAt: minutesAgo(6) }); await recover()
  await settled(sent.email); await alert()
  assert.equal(alertsAbout(short(sent)).length, 2)
})

test('alert: HubSpot is down for long, so the lead is reported while it is still being tried', async () => {
  const sent = lead(); hubspot.fail = () => 'drop'
  await post('lead-intake', sent)
  const row = await until(async () => { const [r] = await rowsOf(sent.email); return r?.errorMessage && r }, 'the failed try')
  assert.match(row.errorMessage, /HubSpot could not be reached \(connection to the server was closed\)\./, 'the reason is kept')
  await alert(); assert.equal(alertsAbout(short(sent)).length, 0, 'not in the first hour')
  await edit(row, { submittedAt: minutesAgo(61), lastAttemptAt: minutesAgo(11) }); await alert(); await alert()
  assert.equal(alertsAbout(short(sent)).length, 1)
  hubspot.fail = null; await recover(); assert.equal((await settled(sent.email))[0].status, 'completed')
})

test('alert: Slack is down, so it is reported later instead of never', async () => {
  const sent = lead(); hubspot.fail = () => 403
  await post('lead-intake', sent); await settled(sent.email)
  for (const reply of ['drop', 503, 'not_in_channel']) {
    slack.reply = () => reply; await alert()
    assert.equal((await rowsOf(sent.email))[0].lastAlert, null)
  }
  slack.reply = null; await alert()
  assert.equal(alertsAbout(short(sent)).length, 1)
})

test('alert: intake cannot save anything, which no lead record could show', async () => {
  await post('test-hide-table')
  assert.equal((await post('lead-intake', lead())).status, 503)
  await until(() => alertsAbout('RevFlow - Lead Intake').length > 0, 'the alert')
  assert.equal((await post('lead-intake', lead())).status, 503)
  await new Promise((resolve) => setTimeout(resolve, 2000))
  assert.equal(alertsAbout('RevFlow - Lead Intake').length, 1, 'once an hour is enough')
  await post('test-show-table')
})

test('cleanup: deletes an old finished lead with its copies, and nothing else', async () => {
  const [old, recent, failed] = [lead(), lead(), lead()]
  for (const sent of [old, old, recent]) await post('lead-intake', sent)
  await settled(old.email, 2); await settled(recent.email)
  hubspot.fail = () => 401; await post('lead-intake', failed); await settled(failed.email); hubspot.fail = null
  for (const row of [...(await rowsOf(old.email)), ...(await rowsOf(failed.email))]) await edit(row, { submittedAt: minutesAgo(91 * DAY) })
  const before = (await rows()).length
  await cleanUp()
  assert.equal((await rowsOf(old.email)).length, 0)
  assert.equal((await rowsOf(recent.email)).length, 1); assert.equal((await rowsOf(failed.email)).length, 1)
  assert.equal((await rows()).length, before - 2)
  assert.ok([...hubspot.contacts.values()].some((c) => c.properties.email === old.email), 'HubSpot keeps the lead')
})

const run = (script, ...args) => execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL(`../../scripts/${script}.ps1`, import.meta.url)), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const files = () => readdirSync(folder)

// Last, because it replaces the database.
test('backup and restore: leads, workflows and working credentials come back', { timeout: 180_000, skip: process.platform !== 'win32' }, async () => {
  const kept = lead({ message: 'Kept in the backup, 25 desks.' }); await post('lead-intake', kept); await settled(kept.email)
  run('backup', '-Container', NAME, '-Folder', folder, '-Keep', '2')
  const [file] = files()
  assert.match(file, /^revflow-\d{8}-\d{6}\.sqlite$/)
  const bytes = readFileSync(join(folder, file))
  assert.ok(!bytes.includes(hubspot.key), 'the HubSpot key is encrypted')
  assert.ok(!bytes.includes(encryptionKey), 'the key that decrypts it is not in the backup')

  const lost = lead(); await post('lead-intake', lost); await settled(lost.email)
  // A file that is no backup changes nothing.
  writeFileSync(join(folder, 'broken.sqlite'), bytes.subarray(0, 5000))
  assert.throws(() => run('restore', '-File', join(folder, 'broken.sqlite'), '-Container', NAME, '-Force'))
  assert.equal((await rowsOf(lost.email)).length, 1)

  run('restore', '-File', join(folder, file), '-Container', NAME, '-Force')
  await waitReady(); await waitHooks()
  assert.equal((await rowsOf(kept.email)).length, 1); assert.equal((await rowsOf(lost.email)).length, 0)
  const next = lead(); await post('lead-intake', next)
  assert.equal((await settled(next.email))[0].status, 'completed', 'the restored credentials work')

  for (let i = 0; i < 2; i++) { run('backup', '-Container', NAME, '-Folder', folder, '-Keep', '2'); await new Promise((resolve) => setTimeout(resolve, 1100)) }
  assert.deepEqual([files().length, files().includes(file)], [3, false], 'two backups and the broken file, which is not ours to delete')
})
