import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const filePath = process.argv[2];

if (!filePath) {
  console.error("Usage: node backend/scripts/run-sql.js <sql-file>");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add it to .env first.");
  process.exit(1);
}

const absolutePath = path.resolve(filePath);
const sql = fs.readFileSync(absolutePath, "utf8");
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes("sslmode=require")
    ? { rejectUnauthorized: false }
    : undefined
});

try {
  await client.connect();
  await client.query(sql);
  console.log(`Ran ${filePath}`);
} finally {
  await client.end();
}
