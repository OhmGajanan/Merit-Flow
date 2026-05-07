-- Generated from: C:\Users\gajan\OneDrive\Desktop\OH Downs\Emp Master Sheet - Sheet1 (1).csv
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
  ('OH-001', 'Rahool Sureka', 'rahool@openhouse.in', '04-Jul-2024', 'Co-Founder', 'Openhouse', 'Management', 'Gurugram, Haryana', 'Openhouse', NULL, 'admin'),
  ('OH-002', 'Ankit Khemka', 'ankit@openhouse.in', '04-Jul-2024', 'Co-Founder', 'Openhouse', 'Management', 'Gurugram, Haryana', 'Openhouse', NULL, 'admin'),
  ('OH-007', 'Akshit Chaudhary', 'akshit@openhouse.in', '04-Nov-2024', 'Manager', 'Openhouse', 'Data & Strategy', 'Gurugram, Haryana', 'Openhouse', 'Rahool Sureka', 'manager'),
  ('OH-009', 'Ankit Kumar', 'ankit.kumar@openhouse.in', '20-Dec-2024', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-011', 'Saurabh Makhariya', 'saurabh@openhouse.in', '04-Jan-2025', 'Manager', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Rahool Sureka', 'manager'),
  ('OH-012', 'Mohd Umer Khan', 'umer.khan@openhouse.in', '19-Feb-2025', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-013', 'Arti Ahirwar', 'arti.ahirwar@openhouse.in', '01-Apr-2025', 'Business Development - Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-014', 'Abhishek Singh Rathore', 'abhishek.rathore@openhouse.in', '03-May-2025', 'Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'manager'),
  ('OH-017', 'Abhash Kumar', 'abhash.kumar@openhouse.in', '27-May-2025', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-019', 'Ajitesh Kumar Singh', 'ajitesh.singh@openhouse.in', '19-Jun-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-020', 'Amisha Maheshwari', 'amisha.maheshwari@openhouse.in', '23-Jun-2025', 'Accounts Executive', 'Openhouse', 'Finance & Accounts', 'Gurugram, Haryana', 'Openhouse', 'Ankit Khemka', 'employee'),
  ('OH-021', 'Puran Singh Kiraula', 'kiraula.puran@openhouse.in', '01-Jul-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-022', 'Shikha Sharma', 'shikha.sharma@openhouse.in', '01-Jul-2025', 'Project Supervisor', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-023', 'Vinay Kumar', 'vinay.kumar@openhouse.in', '03-Jul-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-024', 'Rupali Prasad', 'rupali.prasad@openhouse.in', '28-Jul-2025', 'Sales- Team Lead', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-025', 'Mohit Kumar Singh', 'mohit.kumar@openhouse.in', '13-Aug-2025', 'Project Supervisor', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-026', 'Deepak Sharma', 'deepak.sharma@openhouse.in', '18-Aug-2025', 'Project Supervisor', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-030', 'Susmita Roy', 'sushmita.roy@openhouse.in', '08-Sep-2025', 'Business Development - Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-031', 'Adiksha Sahu', 'adiksha.sahu@openhouse.in', '11-Sep-2025', 'Sales- Team Lead', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-034', 'Shashank Kumar', 'shashank.kumar@openhouse.in', '18-Sep-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-036', 'Praveen Kumar', 'praveen.kumar@openhouse.in', '27-Sep-2025', 'Field Sales Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-037', 'Gajanan Srivastava', 'gajanan.srivastava@openhouse.in', '24-Oct-2025', 'Human Resource - Manager', 'Openhouse', 'Human Resource', 'Gurugram, Haryana', 'Openhouse', 'Rahool Sureka', 'employee'),
  ('OH-039', 'Rajnish Prjapat', 'rajnish@openhouse.in', '29-Oct-2025', 'Manager', 'Openhouse', 'Growth and Marketing', 'Gurugram, Haryana', 'Openhouse', 'Ankit Khemka', 'manager'),
  ('OH-040', 'Saumya Ranjan Behera', 'saumya.behera@openhouse.in', '06-Nov-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-042', 'Manish Pal', 'manish.pal@openhouse.in', '13-Nov-2025', 'Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Ankit Khemka', 'manager'),
  ('OH-043', 'Rahul Kumar', 'rahul.kumar@openhouse.in', '17-Nov-2025', 'Product Designer', 'Openhouse', 'Growth and Marketing', 'Gurugram, Haryana', 'Openhouse', 'Rajnish Prjapat', 'employee'),
  ('OH-044', 'Akash Teotia', 'akash.teotia@openhouse.in', '17-Nov-2025', 'Legal Associate', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-045', 'Shubham Sharma', 'shubham.sharma@openhouse.in', '21-Nov-2025', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-047', 'Joginder Singh', 'joginder.singh@openhouse.in', '15-Dec-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-048', 'Vipul Suneja', 'vipul.suneja@openhouse.com', '17-Dec-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-049', 'Aman Singh Rawat', 'aman.rawat@openhouse.in', '17-Dec-2025', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-050', 'Mohit Chaudhary', 'mohit.chaudhary@openhouse.in', '18-Dec-2025', 'Operations Manager', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-051', 'Ashwani Tyagi', 'ashwani.tyagi@openhouse.in', '22-Dec-2025', 'Operations Associate', 'Openhouse', 'Projects & Operations', 'Gurugram, Haryana', 'Openhouse', 'Saurabh Makhariya', 'employee'),
  ('OH-052', 'Ashish Bibyan', 'ashish@openhouse.in', '22-Dec-2025', 'Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Prashant Kumar', 'manager'),
  ('OH-053', 'Harshit Thakur', 'harshit.thakur@openhouse.in', '05-Jan-2026', 'Graphic Designer', 'Openhouse', 'Growth and Marketing', 'Gurugram, Haryana', 'Openhouse', 'Rajnish Prjapat', 'employee'),
  ('OH-054', 'Animesh Kumar Singh', 'animesh.singh@openhouse.in', '14-Jan-2026', 'Business Development - Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-055', 'Ashwani Sharma', 'ashwani.sharma@openhouse.in', '15-Jan-2026', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-056', 'Rahul Singh', 'rahul.singh@openhouse.in', '02-Feb-2026', 'Field Executive: Supply Acquisitions', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-059', 'Sahil Singh', 'sahil.singh@openhouse.in', '11-Feb-2026', 'Business Development - Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Noida', 'Openhouse', 'Abhishek Singh Rathore', 'employee'),
  ('OH-060', 'Sahil Kumar', 'sahil.kumar@openhouse.in', '11-Feb-2026', 'Business Development - Manager', 'Openhouse', 'Business Development - Demand Team', 'Noida', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-061', 'Kavita Rawat', 'kavita.rawat@openhouse.in', '11-Feb-2026', 'Business Development - Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Noida', 'Openhouse', 'Abhishek Singh Rathore', 'employee'),
  ('OH-062', 'Saket Kumar', 'saket.kumar@openhouse.in', '12-Feb-2026', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-063', 'Nishant Kumar', 'nishant.kumar@openhouse.in', '18-Feb-2026', 'Business Development - Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Noida', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-065', 'Aman Dixit', 'aman.dixit@openhouse.in', '23-Feb-2026', 'Business Development - Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Noida', 'Openhouse', 'Abhishek Singh Rathore', 'employee'),
  ('OH-066', 'Mukul Chhabra', 'mukul.chhabra@openhouse.in', '09-Mar-2026', 'Business Development - Executive', 'Openhouse', 'Business Development - Demand Team', 'Gurugram, Haryana', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-068', 'Nisha Deewan', 'nisha.deewan@openhouse.in', '15-Mar-2026', 'Business Development - Executive', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Ashish Bibyan', 'employee'),
  ('OH-069', 'Mayank Kumar Chauhan', 'mayank.chauhan@openhouse.in', '20-Mar-2026', 'Business Development - Assistant Manager', 'Openhouse', 'Business Development - Demand Team', 'Noida', 'Openhouse', 'Manish Pal', 'employee'),
  ('OH-070', 'Anurag Gautam', 'anurag.gautam@openhouse.in', '23-Mar-2026', 'Frontend Developer', 'Openhouse', 'Data & Strategy', 'Gurugram, Haryana', 'Openhouse', 'Akshit Chaudhary', 'employee'),
  ('OHC002', 'Prashant Kumar', 'prashant@openhouse.in', '01-Jul-2025', 'Manager', 'Openhouse', 'Business Development - Acquisition Team', 'Gurugram, Haryana', 'Openhouse', 'Rahool Sureka', 'manager'),
  ('ADMIN', 'Test Sahaj', 'sahaj.dureja@openhouse.in', '18-Feb-2026', 'Admin', 'Openhouse', 'HR', 'Gurugram, Haryana', 'Openhouse', NULL, 'admin')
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
