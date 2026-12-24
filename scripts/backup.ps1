# Copies n8n's database (workflows, encrypted credentials, stored leads) to backups\ while n8n runs.
# The encryption key is left out on purpose: without it, nobody can read the credentials in a backup.
# Run: powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
param(
  [string]$Container = 'revflow-n8n',
  [string]$Folder = (Join-Path $PSScriptRoot '..\backups'),
  # Backups hold personal data too, so old ones are deleted.
  [ValidateRange(1, 1000)][int]$Keep = 14
)
$ErrorActionPreference = 'Stop'
function Assert-Success($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed. No backup was made." } }

New-Item -ItemType Directory -Force $Folder | Out-Null
$name = 'revflow-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.sqlite'
$target = Join-Path (Resolve-Path $Folder).Path $name

# VACUUM INTO writes one consistent file, also while n8n is saving something.
$copy = @'
const { DatabaseSync } = require('node:sqlite')
const file = '/tmp/revflow-backup.sqlite'
require('node:fs').rmSync(file, { force: true })
new DatabaseSync('/home/node/.n8n/database.sqlite').exec(`VACUUM INTO '${file}'`)
const copy = new DatabaseSync(file, { readOnly: true })
const check = Object.values(copy.prepare('PRAGMA integrity_check').get())[0]
if (check !== 'ok') throw new Error('The copy is damaged.')
const count = (table) => copy.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n
console.log(`Checked: ${count('workflow_entity')} workflows, ${count('credentials_entity')} credentials.`)
'@
$copy | docker exec -i $Container node -
Assert-Success 'Copying the database'
try {
  docker cp --quiet "${Container}:/tmp/revflow-backup.sqlite" "$target.part"
  Assert-Success 'Saving the file'
  # Renamed last, so that an interrupted copy never looks like a backup.
  Move-Item "$target.part" $target
} finally {
  docker exec $Container rm -f /tmp/revflow-backup.sqlite
  if (Test-Path "$target.part") { Remove-Item "$target.part" }
}

Get-ChildItem $Folder -Filter 'revflow-*.sqlite' | Where-Object { $_.Name -match '^revflow-\d{8}-\d{6}\.sqlite$' } |
  Sort-Object Name -Descending | Select-Object -Skip $Keep | Remove-Item
"Saved $target"
