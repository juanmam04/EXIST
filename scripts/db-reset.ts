import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const __dirname = dirname(fileURLToPath(import.meta.url))
const resetSql = readFileSync(join(__dirname, '../supabase/reset.sql'), 'utf8')

async function main() {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    console.error('DATABASE_URL is not set in .env')
    process.exit(1)
  }

  const pool = new pg.Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
  })

  try {
    console.log('Wiping public schema and recreating EXIST tables…')
    await pool.query(resetSql)

    const tables = await pool.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    )

    console.log('Done. Tables in public schema:')
    for (const row of tables.rows) {
      console.log(`  - ${row.tablename}`)
    }
  } catch (error) {
    console.error('Reset failed:', error instanceof Error ? error.message : error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

main()
