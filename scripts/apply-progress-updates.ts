import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

async function main() {
  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) {
    console.error('DATABASE_URL is required')
    process.exit(1)
  }

  const sqlPath = path.join(process.cwd(), 'supabase/progress-updates.sql')
  const sql = fs.readFileSync(sqlPath, 'utf8')

  const pool = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await pool.query(sql)
    const tables = await pool.query<{ tablename: string }>(
      `select tablename from pg_tables
       where schemaname = 'public' and tablename = 'progress_updates'`,
    )
    console.log('Migration OK:', tables.rows.map((r) => r.tablename).join(', ') || 'progress_updates')
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
