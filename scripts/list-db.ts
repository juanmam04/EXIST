import 'dotenv/config'
import pg from 'pg'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

const users = await pool.query(
  'select id, email, created_at from auth.users order by created_at desc limit 10',
)
const profiles = await pool.query(
  'select id, email, role, plan from public.profiles order by created_at desc limit 10',
)
console.log('auth.users:', users.rows)
console.log('profiles:', profiles.rows)
await pool.end()
