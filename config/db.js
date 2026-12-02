import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')
const envPath = path.join(rootDir, '.env')

const EXPECTED_DB_NAME = 'jtech_db'

/**
 * Classify a MySQL error into a safe category for server logs
 * without exposing credentials, usernames, hostnames, or client IPs.
 */
export function classifyMysqlError(err) {
  const code = err?.code || ''
  if (code === 'ER_ACCESS_DENIED_ERROR' || code === 'ER_ACCESS_DENIED_NO_PASSWORD_ERROR') {
    return 'AUTH_OR_IP_DENIED (MySQL rejected credentials or server outbound IP is not allowed in Remote MySQL)'
  }
  if (code === 'ER_DBACCESS_DENIED_ERROR' || code === 'ER_BAD_DB_ERROR') {
    return 'DB_ACCESS_OR_NOT_FOUND (Target schema jtech_db not accessible or missing)'
  }
  if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || code === 'PROTOCOL_CONNECTION_LOST') {
    return 'CONNECTION_TIMEOUT_OR_LOST (MySQL host unreachable, port blocked, or connection dropped)'
  }
  if (code === 'ECONNREFUSED') {
    return 'CONNECTION_REFUSED (MySQL service refused connection on configured host/port)'
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return 'DNS_RESOLUTION_FAILED (Configured CUSTOM_DB_HOST hostname could not be resolved)'
  }
  if (code === 'ER_NO_SUCH_TABLE') {
    return 'MISSING_TABLE (Required table does not exist in jtech_db)'
  }
  return `MYSQL_ERROR (${code || 'UNKNOWN'})`
}

/**
 * Load key=value pairs from root .env file if present without overwriting
 * existing process.env values provided by the hosting environment.
 */
function loadEnvFile() {
  if (!fs.existsSync(envPath)) return
  try {
    const envLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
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
    console.error('[DB Config] Failed to read .env file:', err.message)
  }
}

loadEnvFile()

// Explicitly read CUSTOM_DB_* variables as the primary configuration.
// Never fall back to GoDaddy-injected DB_* variables (such as db_wkv0kmp9p4).
const CUSTOM_DB_HOST = (process.env.CUSTOM_DB_HOST || '').trim()
const CUSTOM_DB_PORT = Number((process.env.CUSTOM_DB_PORT || '3306').trim())
const CUSTOM_DB_NAME = (process.env.CUSTOM_DB_NAME || '').trim()
const CUSTOM_DB_USER = (process.env.CUSTOM_DB_USER || '').trim()
const CUSTOM_DB_PASSWORD = process.env.CUSTOM_DB_PASSWORD || ''
const CUSTOM_DB_CHARSET = (process.env.CUSTOM_DB_CHARSET || 'utf8mb4').trim()
const DB_CONNECT_TIMEOUT = Number(process.env.DB_CONNECT_TIMEOUT || 10000)

const missingVars = []
if (!CUSTOM_DB_HOST) missingVars.push('CUSTOM_DB_HOST')
if (!CUSTOM_DB_NAME) missingVars.push('CUSTOM_DB_NAME')
if (!CUSTOM_DB_USER) missingVars.push('CUSTOM_DB_USER')
if (!CUSTOM_DB_PASSWORD) missingVars.push('CUSTOM_DB_PASSWORD')

let pool = null
let dbReady = false

if (missingVars.length > 0) {
  console.error(
    `[DB Config] Missing required environment variable(s): ${missingVars.join(', ')}. MySQL pool disabled.`
  )
} else if (CUSTOM_DB_NAME !== EXPECTED_DB_NAME) {
  console.error(
    `[DB Config] Invalid CUSTOM_DB_NAME: expected "${EXPECTED_DB_NAME}". MySQL pool disabled.`
  )
} else {
  try {
    pool = mysql.createPool({
      host: CUSTOM_DB_HOST,
      port: CUSTOM_DB_PORT,
      user: CUSTOM_DB_USER,
      password: CUSTOM_DB_PASSWORD,
      database: CUSTOM_DB_NAME,
      charset: CUSTOM_DB_CHARSET,
      timezone: '+05:30',
      connectTimeout: DB_CONNECT_TIMEOUT,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    })
    console.log('[DB Config] MySQL connection pool initialized.')
  } catch (err) {
    console.error('[DB Config] Failed to create MySQL pool:', err.message)
    pool = null
  }
}

/**
 * Verify that the pool connects specifically to jtech_db and ensure
 * required tables exist without dropping or overwriting existing data.
 */
export async function initializeDatabase() {
  if (!pool) {
    dbReady = false
    return { ok: false, error: 'Database pool is not configured.' }
  }

  let conn = null
  try {
    conn = await pool.getConnection()
    await conn.ping()

    const [[row]] = await conn.query('SELECT DATABASE() AS database_name')
    if (row?.database_name !== EXPECTED_DB_NAME) {
      dbReady = false
      console.error(
        `[DB Config] Database verification failed: connected to unexpected schema instead of ${EXPECTED_DB_NAME}.`
      )
      await pool.end().catch(() => {})
      pool = null
      return { ok: false, error: `Connected database is not ${EXPECTED_DB_NAME}.` }
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS enquiries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        company VARCHAR(120),
        email VARCHAR(120) NOT NULL,
        phone VARCHAR(30),
        topic VARCHAR(80),
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    await conn.query(`
      CREATE TABLE IF NOT EXISTS visitor_events (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        visitor_id CHAR(64) NOT NULL,
        page_path VARCHAR(255) NOT NULL DEFAULT '/',
        visited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_visitor_events_visited_at (visited_at),
        KEY idx_visitor_events_visitor_id (visitor_id),
        KEY idx_visitor_events_page_visited (page_path, visited_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    await conn.query(`
      CREATE TABLE IF NOT EXISTS unique_visitors_daily (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        visitor_id CHAR(64) NOT NULL,
        visit_date DATE NOT NULL,
        first_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_unique_visitor_day (visitor_id, visit_date),
        KEY idx_unique_visitors_visit_date (visit_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    dbReady = true
    console.log(`[DB Config] Connected and verified schema: ${EXPECTED_DB_NAME}`)
    return { ok: true }
  } catch (err) {
    dbReady = false
    console.error(`[DB Config] Startup verification failed — ${classifyMysqlError(err)}`)
    return { ok: false, category: classifyMysqlError(err) }
  } finally {
    if (conn) conn.release()
  }
}

/**
 * Lightweight runtime connectivity check for /api/health and /api/db-diagnostic.
 * Never returns credentials, hostnames, or raw error details.
 */
export async function verifyDatabaseConnection() {
  if (!pool) {
    dbReady = false
    return { ok: false, category: 'POOL_NOT_CONFIGURED' }
  }
  let conn = null
  try {
    conn = await pool.getConnection()
    await conn.ping()
    const [[row]] = await conn.query('SELECT DATABASE() AS database_name')
    if (row?.database_name !== EXPECTED_DB_NAME) {
      dbReady = false
      console.error(`[DB Health] Schema mismatch: expected ${EXPECTED_DB_NAME}.`)
      return { ok: false, category: 'SCHEMA_MISMATCH' }
    }
    dbReady = true
    return { ok: true }
  } catch (err) {
    dbReady = false
    const category = classifyMysqlError(err)
    console.error(`[DB Health] Connection check failed — ${category}`)
    return { ok: false, category }
  } finally {
    if (conn) conn.release()
  }
}

export function getPool() {
  return pool
}

export function isDatabaseReady() {
  return Boolean(pool && dbReady)
}

export default pool
