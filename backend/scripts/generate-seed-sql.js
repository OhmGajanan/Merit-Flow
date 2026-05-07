import fs from "node:fs";
import path from "node:path";

const defaultCsvPath = "C:\\Users\\gajan\\OneDrive\\Desktop\\OH Downs\\Emp Master Sheet - Sheet1 (1).csv";
const csvPath = process.argv[2] || defaultCsvPath;
const outputPath = path.resolve("db/seed.sql");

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

function sql(value) {
  if (value === null || value === undefined || value === "") return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

const csvText = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
const rows = parseCsv(csvText).filter((row) => {
  const employeeNumber = row["Employee Number"]?.trim().toUpperCase();
  const fullName = row["Full Name"]?.trim().toLowerCase();
  const email = row.Email?.trim().toLowerCase();

  return employeeNumber !== "TEST" && fullName !== "test" && email !== "support@openhouse.in";
});
const reportingNames = new Set(rows.map((row) => row["Reporting To"]).filter(Boolean));

const values = rows.map((row) => {
  const title = row["Job Title"] || "";
  const role = /co-founder|admin/i.test(title)
    ? "admin"
    : reportingNames.has(row["Full Name"])
      ? "manager"
      : "employee";

  return `  (${[
    sql(row["Employee Number"]),
    sql(row["Full Name"]),
    sql(row.Email),
    sql(row["Date of Joining"]),
    sql(title),
    sql(row["Business Unit"]),
    sql(row.Department),
    sql(row.Location),
    sql(row["Legal Entity"]),
    sql(row["Reporting To"]),
    sql(role)
  ].join(", ")})`;
}).join(",\n");

const sqlText = `-- Generated from: ${csvPath}
-- Assumptions:
-- 1. Co-Founder/Admin job titles are admin users.
-- 2. Any non-admin employee named in "Reporting To" is a manager.
-- 3. Everyone else is an employee.
-- 4. CSV has no passwords, so all seeded users get the same temporary password.
--    Change it by setting the app/login seed password before running this SQL.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

WITH raw_users (
  employee_number,
  full_name,
  email,
  date_of_joining_raw,
  job_title,
  business_unit,
  department,
  location,
  legal_entity,
  reporting_to,
  role
) AS (
VALUES
${values}
),
upserted AS (
  INSERT INTO users (
    employee_number,
    full_name,
    email,
    password_hash,
    role,
    date_of_joining,
    job_title,
    business_unit,
    department,
    location,
    legal_entity,
    is_active,
    must_change_password
  )
  SELECT
    employee_number,
    full_name,
    lower(email),
    crypt('ChangeMe@123', gen_salt('bf')),
    role::user_role,
    to_date(date_of_joining_raw, 'DD-Mon-YYYY'),
    job_title,
    business_unit,
    department,
    location,
    legal_entity,
    true,
    true
  FROM raw_users
  ON CONFLICT (employee_number) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    date_of_joining = EXCLUDED.date_of_joining,
    job_title = EXCLUDED.job_title,
    business_unit = EXCLUDED.business_unit,
    department = EXCLUDED.department,
    location = EXCLUDED.location,
    legal_entity = EXCLUDED.legal_entity,
    is_active = true
  RETURNING id, employee_number
)
UPDATE users employee
SET manager_id = manager.id
FROM raw_users raw
LEFT JOIN users manager ON manager.full_name = raw.reporting_to
WHERE employee.employee_number = raw.employee_number;

INSERT INTO reviews (employee_id, status)
SELECT id, 'NOT_STARTED'::review_status
FROM users
WHERE role <> 'admin'
ON CONFLICT (employee_id) DO NOTHING;

COMMIT;
`;

fs.writeFileSync(outputPath, sqlText);
console.log(`Wrote ${rows.length} users to ${outputPath}`);
