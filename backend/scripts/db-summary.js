import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

await client.connect();

const enums = await client.query(`
  SELECT t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder) AS labels
  FROM pg_type t
  JOIN pg_enum e ON e.enumtypid = t.oid
  WHERE t.typname IN ('user_role', 'review_status')
  GROUP BY t.typname
  ORDER BY t.typname
`);

const tables = await client.query(`
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public'
  ORDER BY table_name
`);

const users = await client.query(`
  SELECT role, count(*)::int AS count
  FROM users
  GROUP BY role
  ORDER BY role
`).catch((error) => ({ error }));

const teams = await client.query(`
  SELECT m.full_name AS manager, count(e.id)::int AS team_size
  FROM users m
  JOIN users e ON e.manager_id = m.id
  GROUP BY m.id, m.full_name
  ORDER BY team_size DESC, manager
`).catch((error) => ({ error }));

console.log(JSON.stringify({
  enums: enums.rows,
  tables: tables.rows.map((row) => row.table_name),
  roles: users.error ? users.error.message : users.rows,
  teams: teams.error ? teams.error.message : teams.rows
}, null, 2));

await client.end();
