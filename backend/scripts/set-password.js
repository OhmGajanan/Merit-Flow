import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const email = process.argv[2];
const nextPassword = process.argv[3];

if (!email || !nextPassword) {
  console.error("Usage: npm run password:set -- <email|--all> <new-password>");
  process.exit(1);
}

if (nextPassword.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add it to .env first.");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const passwordHash = await bcrypt.hash(nextPassword, 12);

await client.connect();

try {
  const result = email === "--all"
    ? await client.query(
        `UPDATE users
         SET password_hash = $1,
             must_change_password = false
         WHERE is_active = true`,
        [passwordHash]
      )
    : await client.query(
        `UPDATE users
         SET password_hash = $1,
             must_change_password = false
         WHERE lower(email) = lower($2) AND is_active = true`,
        [passwordHash, email]
      );

  if (!result.rowCount) {
    console.error(`No active user found for ${email}.`);
    process.exitCode = 1;
  } else {
    console.log(`Updated password for ${result.rowCount} user(s).`);
  }
} finally {
  await client.end();
}
