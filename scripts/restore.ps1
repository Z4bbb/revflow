# Replaces n8n's database with a backup made by backup.ps1. The replaced database is kept inside
# n8n's data folder as database.sqlite.before-restore, until the next restore.
# Needs the same encryption key in .env as when the backup was made.
# Run: powershell -ExecutionPolicy Bypass -File scripts\restore.ps1 -File backups\<name>.sqlite
param(
  [Parameter(Mandatory)][string]$File,
  [string]$Container = 'revflow-n8n',
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$source = (Resolve-Path $File).Path
$image = docker inspect -f '{{.Config.Image}}' $Container
if ($LASTEXITCODE -ne 0) { throw "There is no container $Container. Run 'docker compose up --no-start' first." }

# Checked before n8n is touched, so a wrong or damaged file changes nothing.
$check = @'
const { DatabaseSync } = require('node:sqlite')
const copy = new DatabaseSync('/restore.sqlite', { readOnly: true })
if (Object.values(copy.prepare('PRAGMA integrity_check').get())[0] !== 'ok') throw new Error('damaged')
const count = (table) => copy.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n
console.log(`This backup holds ${count('workflow_entity')} workflows and ${count('credentials_entity')} credentials.`)
'@
$check | docker run --rm -i --mount "type=bind,source=$source,target=/restore.sqlite,readonly" --entrypoint node $image -
if ($LASTEXITCODE -ne 0) { throw 'This file is not a usable backup. Nothing was changed.' }

if (-not $Force) {
  $answer = Read-Host "This replaces everything in $Container, including leads that arrived after the backup. Type yes to go on"
  if ($answer -ne 'yes') { 'Nothing was changed.'; return }
}

docker stop $Container | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'n8n could not be stopped. Nothing was changed.' }
try {
  # The -wal and -shm files belong to the old database and would damage the new one. They are merged first.
  $replace = @'
const fs = require('node:fs')
const { DatabaseSync } = require('node:sqlite')
const live = '/home/node/.n8n/database.sqlite'
fs.copyFileSync('/restore.sqlite', `${live}.new`)
if (fs.existsSync(live)) {
  try { const old = new DatabaseSync(live); old.exec('PRAGMA wal_checkpoint(TRUNCATE)'); old.close() } catch { console.log('The old database is damaged. It is kept as it is.') }
  fs.renameSync(live, `${live}.before-restore`)
}
for (const end of ['-wal', '-shm']) fs.rmSync(live + end, { force: true })
fs.renameSync(`${live}.new`, live)
'@
  $replace | docker run --rm -i --volumes-from $Container --mount "type=bind,source=$source,target=/restore.sqlite,readonly" --entrypoint node $image -
  if ($LASTEXITCODE -ne 0) { throw 'The database could not be replaced. See the message above.' }
} finally {
  docker start $Container | Out-Null
}
'Restored. n8n is starting.'
