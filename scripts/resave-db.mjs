// scripts/resave-db.mjs
//
// Saves every public table of the Supabase database into data/:
//   data/db-backup.json  - full snapshot, gzip + AES-256-GCM encrypted
//   data/db-summary.json - timestamp + row counts only (safe to commit)
//
// Run by .github/workflows/resaveDB.yml every day, or by hand:
//   node scripts/resave-db.mjs
//   node scripts/resave-db.mjs --decrypt   # writes data/db-restore.json (plain text, gitignored)
//
// Needs in the environment (local: secret/.env, CI: GitHub repo secrets):
//   SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, BACKUP_PASSPHRASE
// Never log row data or keys.

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = path.join(root, 'data')
const backupPath = path.join(dataDir, 'db-backup.json')
const summaryPath = path.join(dataDir, 'db-summary.json')
const restorePath = path.join(dataDir, 'db-restore.json')

// Load secret/.env locally; in GitHub Actions the vars come from repo secrets.
const envPath = path.join(root, 'secret', '.env')
if (fs.existsSync(envPath)) {
  const dotenv = await import('dotenv')
  dotenv.config({ path: envPath, override: false, quiet: true })
}

// Every table in the public schema. Add new tables here.
const TABLES = [
  'admin_demotions',
  'admins',
  'chat_daily_usage',
  'chat_messages',
  'comment_daily_usage',
  'comments',
  'dice_daily_usage',
  'kb_chunks',
  'kb_documents',
  'profiles',
  'security_log',
]

const PAGE = 1000

function fail(message) {
  console.error(message)
  process.exit(1)
}

const passphrase = process.env.BACKUP_PASSPHRASE
if (!passphrase) fail('Missing BACKUP_PASSPHRASE (the encryption passphrase for data/db-backup.json).')

const decryptMode = process.argv.includes('--decrypt')

function encrypt(buffer) {
  const salt = crypto.randomBytes(16)
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', crypto.scryptSync(passphrase, salt, 32), iv)
  const data = Buffer.concat([cipher.update(buffer), cipher.final()])
  return {
    cipher: 'aes-256-gcm',
    kdf: 'scrypt',
    compression: 'gzip',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  }
}

function decrypt(envelope) {
  if (envelope.cipher !== 'aes-256-gcm' || envelope.kdf !== 'scrypt') {
    throw new Error('unknown backup format')
  }
  const salt = Buffer.from(envelope.salt, 'base64')
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    crypto.scryptSync(passphrase, salt, 32),
    Buffer.from(envelope.iv, 'base64'),
  )
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'))
  const compressed = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()])
  return JSON.parse(zlib.gunzipSync(compressed).toString('utf8'))
}

async function fetchTable(table, supabaseUrl, serviceKey) {
  const rows = []
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*&limit=${PAGE}&offset=${offset}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    })
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`)
    const batch = await res.json()
    if (!Array.isArray(batch)) throw new Error(`${table}: unexpected response`)
    rows.push(...batch)
    if (batch.length < PAGE) return rows
  }
}

async function snapshot() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) fail('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.')

  fs.mkdirSync(dataDir, { recursive: true })

  const tables = {}
  let totalRows = 0
  for (const table of TABLES) {
    const rows = await fetchTable(table, supabaseUrl, serviceKey)
    tables[table] = rows
    totalRows += rows.length
    console.log(`${table}: ${rows.length} rows`)
  }

  const savedAt = new Date().toISOString()
  const snapshotJson = JSON.stringify({ format: 'ellenbot-db-snapshot/v1', savedAt, tables })
  const envelope = { format: 'ellenbot-db-backup/v1', savedAt, ...encrypt(zlib.gzipSync(Buffer.from(snapshotJson))) }
  const backupJson = JSON.stringify(envelope, null, 2) + '\n'
  fs.writeFileSync(backupPath, backupJson)

  const summary = {
    savedAt,
    totalRows,
    tables: Object.fromEntries(TABLES.map((t) => [t, tables[t].length])),
    backupBytes: Buffer.byteLength(backupJson),
  }
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + '\n')

  console.log(`Saved ${totalRows} rows (${TABLES.length} tables) -> data/db-backup.json (${summary.backupBytes} bytes, encrypted)`)
  console.log('Updated data/db-summary.json')
}

function decryptBackup() {
  if (!fs.existsSync(backupPath)) fail('No data/db-backup.json to decrypt.')
  const snapshotData = decrypt(JSON.parse(fs.readFileSync(backupPath, 'utf8')))
  fs.mkdirSync(dataDir, { recursive: true })
  fs.writeFileSync(restorePath, JSON.stringify(snapshotData, null, 2) + '\n')
  console.log(`Decrypted snapshot from ${snapshotData.savedAt} -> data/db-restore.json`)
  for (const [table, rows] of Object.entries(snapshotData.tables)) console.log(`${table}: ${rows.length} rows`)
  console.log('data/db-restore.json is plain text and gitignored. Do not commit it.')
}

try {
  if (decryptMode) decryptBackup()
  else await snapshot()
} catch (error) {
  fail(`Failed: ${error.message || error}`)
}
