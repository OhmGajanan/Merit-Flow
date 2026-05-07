import fs from "node:fs";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const csvPath = process.argv[2] || "C:\\Users\\gajan\\OneDrive\\Desktop\\OH Downs\\Emp Master Sheet - Sheet1 (1).csv";

function parseCsv(text) {
  const rows = [];
  let field = "";
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value.length)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  row.push(field);
  if (row.some((value) => value.length)) rows.push(row);

  const [headers, ...data] = rows;
  return data.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] || ""])));
}

const csvText = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
const rows = parseCsv(csvText);
const reportingNames = new Set(rows.map((row) => row["Reporting To"]).filter(Boolean));

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

await client.connect();

try {
  await client.query("BEGIN");

  for (const row of rows) {
    const title = row["Job Title"] || "";
    const role = /co-founder|admin/i.test(title)
      ? "admin"
      : reportingNames.has(row["Full Name"])
        ? "manager"
        : "employee";

    await client.query(
      `UPDATE users
       SET role = $1::user_role
       WHERE employee_number = $2`,
      [role, row["Employee Number"]]
    );
  }

  for (const row of rows) {
    if (!row["Reporting To"]) {
      await client.query(
        `UPDATE users
         SET manager_id = NULL
         WHERE employee_number = $1`,
        [row["Employee Number"]]
      );
      continue;
    }

    await client.query(
      `UPDATE users employee
       SET manager_id = manager.id
       FROM users manager
       WHERE employee.employee_number = $1
         AND manager.full_name = $2`,
      [row["Employee Number"], row["Reporting To"]]
    );
  }

  await client.query(`
    INSERT INTO reviews (employee_id, status)
    SELECT id, 'NOT_STARTED'::review_status
    FROM users
    WHERE role <> 'admin'
    ON CONFLICT (employee_id) DO NOTHING
  `);

  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}

console.log(`Updated manager/team mapping for ${rows.length} users from CSV.`);
