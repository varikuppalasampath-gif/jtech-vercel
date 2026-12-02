import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')
const envPath = path.join(rootDir, '.env')

let envFileFound = false

/**
 * Load key=value pairs from root .env file if present.
 * Existing non-empty process.env values from hosting (e.g. CUSTOM_DB_*) are preserved
 * unless overridden by explicit .env entries in local development.
 */
function loadEnvFile() {
  if (!fs.existsSync(envPath)) return
  try {
    const envLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    envFileFound = true
    for (const line of envLines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      let val = trimmed.slice(eq + 1).trim()
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val
      }
    }
  } catch (err) {
    console.error('[DB Config] Error loading .env file:', err.message)
  }
}

loadEnvFile()

const DB_HOST =
  process.env.CUSTOM_DB_HOST ||
  process.env.TARGET_DB_HOST ||
  process.env.DB_HOST ||
  ''
const DB_PORT = Number(
  process.env.CUSTOM_DB_PORT ||
    process.env.TARGET_DB_PORT ||
    process.env.DB_PORT ||
    3306
)
const DB_NAME =
  process.env.CUSTOM_DB_NAME ||
  process.env.TARGET_DB_NAME ||
  process.env.DB_NAME ||
  'jtech_db'
const DB_USER =
  process.env.CUSTOM_DB_USER ||
  process.env.TARGET_DB_USER ||
  process.env.DB_USER ||
  ''
const DB_PASSWORD =
  process.env.CUSTOM_DB_PASSWORD ||
  process.env.TARGET_DB_PASSWORD ||
  process.env.DB_PASSWORD ||
  process.env.DB_PASS ||
  ''
const DB_CHARSET =
  process.env.CUSTOM_DB_CHARSET || process.env.DB_CHARSET || 'utf8mb4'
const DB_CONNECT_TIMEOUT = Number(process.env.DB_CONNECT_TIMEOUT || 10000)

let pool = null

if (DB_HOST && DB_NAME && DB_USER) {
  try {
    pool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      charset: DB_CHARSET,
      timezone: '+05:30',
      connectTimeout: DB_CONNECT_TIMEOUT,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    })

    console.log(
      `✓ Configured MySQL pool: ${DB_NAME} on ${DB_HOST}:${DB_PORT} (user: ${DB_USER}, charset: ${DB_CHARSET})`
    )
  } catch (err) {
    console.error('[DB Config] MySQL pool initialization error:', err.message)
    pool = null
  }
} else {
  console.warn(
    '[DB Config] MySQL pool not initialized — missing DB_HOST, DB_NAME, or DB_USER in environment.'
  )
}

/**
 * Verify MySQL connectivity and ensure non-destructive tables exist if needed.
 * Never drops or truncates existing tables.
 */
export async function verifyDatabaseConnection() {
  if (!pool) {
    return {
      ok: false,
      error: 'MySQL pool is not configured (missing DB_HOST, DB_NAME, or DB_USER).',
    }
  }

  let conn = null
  try {
    conn = await pool.getConnection()
    await conn.ping()
    const [[info]] = await conn.query(
      'SELECT DATABASE() AS database_name, CURRENT_USER() AS mysql_user, @@hostname AS mysql_host, @@port AS mysql_port'
    )
    return {
      ok: true,
      database: info?.database_name || DB_NAME,
      mysql_user: info?.mysql_user || DB_USER,
      mysql_host: info?.mysql_host || DB_HOST,
      mysql_port: Number(info?.mysql_port || DB_PORT),
    }
  } catch (err) {
    console.error('[DB Config] Connection verification failed:', err.message)
    return {
      ok: false,
      code: err.code || null,
      error: err.message,
    }
  } finally {
    if (conn) conn.release()
  }
}

export function getDbConfigMeta() {
  return {
    host: DB_HOST || '(not set)',
    port: DB_PORT,
    database: DB_NAME || '(not set)',
    user: DB_USER || '(not set)',
    has_password: Boolean(DB_PASSWORD),
    env_file_found: envFileFound,
  }
}

export default pool
