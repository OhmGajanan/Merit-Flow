# MeritFlow

Internal performance review and appraisal MVP for Openhouse.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: Neon PostgreSQL
- Auth: Google OAuth for registered company emails, JWT bearer tokens
- Security: Helmet, CORS allowlist, rate limiting, server-side RBAC

This stack is free to start, simple to deploy, and keeps the important rules in the backend and database instead of the UI.

## Assumptions Used

- The CSV is the source of truth for users. No employee dummy data is used.
- `Co-Founder` and `Admin` job titles are seeded as `admin`.
- Any non-admin person named in the CSV `Reporting To` column is seeded as `manager`.
- Everyone else is seeded as `employee`.
- The CSV has no password column, so every seeded user gets a temporary password: `ChangeMe@123`.
- Reviews are created as `NOT_STARTED` for every non-admin user, including managers who also have their own manager.

## Project Structure

```text
backend/
  scripts/generate-seed-sql.js
  src/
    config/
    middleware/
    routes/
    services/
    utils/
db/
  schema.sql
  seed.sql
frontend/
  src/
    components/
    contexts/
    pages/
    services/
```

## Neon Setup

Create a free Neon project, open the SQL editor, and run these in order:

1. `db/schema.sql`
2. `db/seed.sql`

The seed file inserts all 51 CSV users and resolves `manager_id` from `Reporting To`.

## Local Setup

```bash
npm install
copy .env.example .env
```

Edit `.env`:

```env
DATABASE_URL=your-neon-connection-string
JWT_SECRET=use-a-long-random-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback
CLIENT_ORIGIN=http://localhost:5173
PORT=4000
```

Run locally:

```bash
npm run dev
```

Frontend: `http://localhost:5173`  
API: `http://localhost:4000/api`

## Google OAuth Setup

In Google Cloud Console:

1. Create or open a Google Cloud project.
2. Configure the OAuth consent screen.
3. Create OAuth Client ID credentials for a Web application.
4. Add authorized redirect URIs:

```text
http://localhost:4000/api/auth/google/callback
https://your-vercel-app.vercel.app/api/auth/google/callback
```

Local `.env`:

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback
CLIENT_ORIGIN=http://localhost:5173
```

Vercel environment variables:

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=https://your-vercel-app.vercel.app/api/auth/google/callback
CLIENT_ORIGIN=https://your-vercel-app.vercel.app
```

Run this once on existing databases:

```bash
npm run db:oauth
```

Only emails already present in the `users` table can sign in. Google OAuth does not create open/public users.

## Login

Use a Google account whose email exists in the seeded CSV. Useful admin emails from the CSV:

- `rahool@openhouse.in`
- `ankit@openhouse.in`
- `sahaj.dureja@openhouse.in`

## Core API

- `POST /api/auth/login`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `GET /api/employee/my-review`
- `POST /api/employee/self-review`
- `GET /api/manager/team`
- `GET /api/manager/team/:employeeId/review`
- `POST /api/manager/team/:employeeId/rate`
- `GET /api/admin/employees`
- `GET /api/admin/dashboard`
- `POST /api/admin/reviews/:reviewId/override`
- `POST /api/admin/reviews/:reviewId/finalize`

## Workflow Rules

Reviews move through:

```text
NOT_STARTED -> SELF_SUBMITTED -> MANAGER_REVIEWED -> FOUNDER_REVIEWED -> FINALIZED
```

Backend enforcement:

- Employees and managers can submit only their own self-review.
- Employees do not receive manager/founder ratings from `my-review`.
- Managers can only access direct reports where `users.manager_id = logged-in manager id`.
- Managers can rate only after self-review is submitted.
- Admins can view all non-admin review subjects.
- Admins can validate only after manager review.
- Admins can finalize only after founder validation.
- No edits are allowed after `FINALIZED`.

## Rating Formula

```text
final_rating = (0.5 * KRA) + (0.3 * Behavioral) + (0.2 * Overall)
```

Founder override values take precedence when provided. Ratings are rounded to 1 decimal place. The backend calculates the value, and the database trigger also recalculates it as a guardrail.

## Regenerate Seed SQL

If the CSV changes:

```bash
npm run seed:sql
```

Or pass another CSV path:

```bash
node backend/scripts/generate-seed-sql.js "C:\path\to\employees.csv"
```
