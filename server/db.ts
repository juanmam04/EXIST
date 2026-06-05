import pg from 'pg'

let pool: pg.Pool | null = null

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim())
}

export function getPool(): pg.Pool | null {
  if (!isDbConfigured()) return null
  if (!pool) {
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
    })
  }
  return pool
}

export async function checkDbConnection(): Promise<boolean> {
  const client = getPool()
  if (!client) return false
  try {
    await client.query('SELECT 1')
    return true
  } catch (error) {
    console.error('[EXIST] Database connection failed:', error instanceof Error ? error.message : error)
    return false
  }
}
