import 'dotenv/config'
import pg from 'pg'

const email = process.argv[2]?.trim()
if (!email) {
  console.error('Usage: npx tsx scripts/grant-admin.ts <email>')
  process.exit(1)
}

const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('DATABASE_URL is not set in .env')
  process.exit(1)
}

const pool = new pg.Pool({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
})

async function main() {
  const userCheck = await pool.query<{ id: string; email: string }>(
    'select id, email from auth.users where lower(email) = lower($1)',
    [email],
  )

  if (userCheck.rows.length === 0) {
    console.log(`NO_USER: No account found for ${email}. Sign up in EXIST first.`)
    process.exit(2)
  }

  const result = await pool.query<{ id: string; email: string; role: string; plan: string }>(
    `insert into public.profiles (id, email, full_name, role)
     select
       id,
       email,
       coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1)),
       'admin'
     from auth.users
     where lower(email) = lower($1)
     on conflict (id) do update
     set role = 'admin', email = excluded.email, updated_at = now()
     returning id, email, role, plan`,
    [email],
  )

  console.log('Admin granted:')
  console.log(result.rows[0])
}

main()
  .catch((error) => {
    console.error('Failed:', error instanceof Error ? error.message : error)
    process.exit(1)
  })
  .finally(() => pool.end())
