import { withTransaction, query } from "../config/db.js";
import { ROLES, STATUSES } from "../config/constants.js";
import { ForbiddenError, NotFoundError, ValidationError, WorkflowError } from "../utils/errors.js";
import { calculateFinalRating } from "./rating.service.js";

function toNumber(value) {
  return value === null || value === undefined ? null : Number(value);
}

export function mapReview(row) {
  if (!row?.review_id && !row?.id) return null;
  return {
    id: row.review_id || row.id,
    employeeId: row.review_employee_id || row.employee_id,
    status: row.status,
    selfReviewText: row.self_review_text,
    selfSubmittedAt: row.self_submitted_at,
    kraRating: row.kra_rating,
    behavioralRating: row.behavioral_rating,
    managerOverallRating: row.manager_overall_rating,
    managerComments: row.manager_comments,
    managerId: row.review_manager_id || row.manager_id,
    managerReviewedAt: row.manager_reviewed_at,
    founderKraRating: row.founder_kra_rating,
    founderBehavioralRating: row.founder_behavioral_rating,
    founderOverallRating: row.founder_overall_rating,
    founderComments: row.founder_comments,
    founderId: row.founder_id,
    founderReviewedAt: row.founder_reviewed_at,
    finalRating: toNumber(row.final_rating),
    finalizedAt: row.finalized_at,
    createdAt: row.review_created_at || row.created_at,
    updatedAt: row.review_updated_at || row.updated_at
  };
}

function mapSelfReview(row) {
  const review = mapReview(row);
  if (!review) return null;
  return {
    id: review.id,
    employeeId: review.employeeId,
    status: review.status,
    selfReviewText: review.selfReviewText,
    selfSubmittedAt: review.selfSubmittedAt,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt
  };
}

export function mapUser(row, prefix = "") {
  return {
    id: row[`${prefix}id`],
    employeeNumber: row[`${prefix}employee_number`],
    name: row[`${prefix}full_name`],
    email: row[`${prefix}email`],
    role: row[`${prefix}role`],
    managerId: row[`${prefix}manager_id`],
    jobTitle: row[`${prefix}job_title`],
    department: row[`${prefix}department`],
    location: row[`${prefix}location`],
    dateOfJoining: row[`${prefix}date_of_joining`]
  };
}

function assertRating(value, name) {
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new ValidationError(`${name} must be an integer between 1 and 5`);
  }
}

export async function getMyReview(userId) {
  const { rows } = await query(
    `SELECT
       u.id, u.employee_number, u.full_name, u.email, u.role,
       u.manager_id, u.job_title, u.department, u.location, u.date_of_joining,
       r.id AS review_id, r.employee_id AS review_employee_id, r.status,
       r.self_review_text, r.self_submitted_at, r.kra_rating, r.behavioral_rating,
       r.manager_overall_rating, r.manager_comments, r.manager_id AS review_manager_id,
       r.manager_reviewed_at, r.founder_kra_rating, r.founder_behavioral_rating,
       r.founder_overall_rating, r.founder_comments, r.founder_id,
       r.founder_reviewed_at, r.final_rating, r.finalized_at,
       r.created_at AS review_created_at, r.updated_at AS review_updated_at
     FROM users u
     LEFT JOIN reviews r ON r.employee_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  if (!rows.length) throw new NotFoundError("User not found");
  const row = rows[0];
  return {
    employee: mapUser(row),
    review: mapSelfReview(row)
  };
}

export async function submitSelfReview(user, selfReviewText) {
  const text = selfReviewText?.trim();
  if (!text) throw new ValidationError("Self-review text is required");

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT *
       FROM reviews
       WHERE employee_id = $1
       FOR UPDATE`,
      [user.id]
    );

    if (!rows.length) {
      const inserted = await client.query(
        `INSERT INTO reviews (employee_id, status)
         VALUES ($1, 'NOT_STARTED')
         RETURNING *`,
        [user.id]
      );
      rows.push(inserted.rows[0]);
    }

    const review = rows[0];
    if (review.status === STATUSES.FINALIZED) {
      throw new WorkflowError("Finalized reviews cannot be edited");
    }
    if (review.status !== STATUSES.NOT_STARTED) {
      throw new WorkflowError("Self-review has already been submitted");
    }

    const updated = await client.query(
      `UPDATE reviews
       SET self_review_text = $1,
           self_submitted_at = now(),
           status = 'SELF_SUBMITTED'
       WHERE id = $2
       RETURNING *`,
      [text, review.id]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
       VALUES ($1, 'SELF_REVIEW_SUBMITTED', 'reviews', $2)`,
      [user.id, review.id]
    );

    return mapReview(updated.rows[0]);
  });
}

export async function listManagerTeam(managerId) {
  const { rows } = await query(
    `SELECT
       u.id AS employee_id, u.employee_number, u.full_name, u.email, u.role,
       u.manager_id, u.job_title, u.department, u.location, u.date_of_joining,
       r.id AS review_id, r.employee_id AS review_employee_id, r.status,
       r.self_review_text, r.self_submitted_at, r.kra_rating, r.behavioral_rating,
       r.manager_overall_rating, r.manager_comments, r.manager_id AS review_manager_id,
       r.manager_reviewed_at, r.founder_kra_rating, r.founder_behavioral_rating,
       r.founder_overall_rating, r.founder_comments, r.founder_id,
       r.founder_reviewed_at, r.final_rating, r.finalized_at,
       r.created_at AS review_created_at, r.updated_at AS review_updated_at
     FROM users u
     LEFT JOIN reviews r ON r.employee_id = u.id
     WHERE u.manager_id = $1 AND u.is_active = true
     ORDER BY u.full_name`,
    [managerId]
  );

  return rows.map((row) => ({
    employee: {
      id: row.employee_id,
      employeeNumber: row.employee_number,
      name: row.full_name,
      email: row.email,
      role: row.role,
      managerId: row.manager_id,
      jobTitle: row.job_title,
      department: row.department,
      location: row.location,
      dateOfJoining: row.date_of_joining
    },
    review: mapReview(row)
  }));
}

export async function getTeamMemberReview(managerId, employeeId) {
  const team = await listManagerTeam(managerId);
  const member = team.find((item) => item.employee.id === employeeId);
  if (!member) throw new ForbiddenError("Managers can only access direct reports");
  return member;
}

export async function submitManagerRating(user, employeeId, payload) {
  const { kraRating, behavioralRating, managerOverallRating, managerComments } = payload;
  assertRating(kraRating, "KRA rating");
  assertRating(behavioralRating, "Behavioral rating");
  assertRating(managerOverallRating, "Manager overall rating");
  if (!managerComments?.trim()) throw new ValidationError("Manager comments are required");

  return withTransaction(async (client) => {
    const employeeResult = await client.query(
      "SELECT id, manager_id FROM users WHERE id = $1 AND is_active = true",
      [employeeId]
    );
    if (!employeeResult.rows.length) throw new NotFoundError("Employee not found");
    if (employeeResult.rows[0].manager_id !== user.id) {
      throw new ForbiddenError("Managers can only rate direct reports");
    }

    const reviewResult = await client.query(
      "SELECT * FROM reviews WHERE employee_id = $1 FOR UPDATE",
      [employeeId]
    );
    if (!reviewResult.rows.length) throw new NotFoundError("Review not found");

    const review = reviewResult.rows[0];
    if (review.status === STATUSES.FINALIZED) {
      throw new WorkflowError("Finalized reviews cannot be edited");
    }
    if (review.status !== STATUSES.SELF_SUBMITTED) {
      throw new WorkflowError("Employee must submit self-review first");
    }

    const finalRating = calculateFinalRating(kraRating, behavioralRating, managerOverallRating);
    const updated = await client.query(
      `UPDATE reviews
       SET kra_rating = $1,
           behavioral_rating = $2,
           manager_overall_rating = $3,
           manager_comments = $4,
           manager_id = $5,
           manager_reviewed_at = now(),
           final_rating = $6,
           status = 'MANAGER_REVIEWED'
       WHERE id = $7
       RETURNING *`,
      [
        kraRating,
        behavioralRating,
        managerOverallRating,
        managerComments.trim(),
        user.id,
        finalRating,
        review.id
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'MANAGER_REVIEW_SUBMITTED', 'reviews', $2, $3::jsonb)`,
      [user.id, review.id, JSON.stringify({ employeeId })]
    );

    return mapReview(updated.rows[0]);
  });
}

export async function listAllReviewSubjects() {
  const { rows } = await query(
    `SELECT
       u.id AS employee_id, u.employee_number, u.full_name, u.email, u.role,
       u.manager_id, u.job_title, u.department, u.location, u.date_of_joining,
       m.full_name AS manager_name,
       r.id AS review_id, r.employee_id AS review_employee_id, r.status,
       r.self_review_text, r.self_submitted_at, r.kra_rating, r.behavioral_rating,
       r.manager_overall_rating, r.manager_comments, r.manager_id AS review_manager_id,
       r.manager_reviewed_at, r.founder_kra_rating, r.founder_behavioral_rating,
       r.founder_overall_rating, r.founder_comments, r.founder_id,
       r.founder_reviewed_at, r.final_rating, r.finalized_at,
       r.created_at AS review_created_at, r.updated_at AS review_updated_at
     FROM users u
     LEFT JOIN users m ON m.id = u.manager_id
     LEFT JOIN reviews r ON r.employee_id = u.id
     WHERE u.role <> 'admin' AND u.is_active = true
     ORDER BY u.full_name`
  );

  return rows.map((row) => ({
    employee: {
      id: row.employee_id,
      employeeNumber: row.employee_number,
      name: row.full_name,
      email: row.email,
      role: row.role,
      managerId: row.manager_id,
      managerName: row.manager_name,
      jobTitle: row.job_title,
      department: row.department,
      location: row.location,
      dateOfJoining: row.date_of_joining
    },
    review: mapReview(row)
  }));
}

export async function founderOverride(user, reviewId, payload) {
  const { founderKraRating, founderBehavioralRating, founderOverallRating, founderComments } = payload;

  for (const [value, name] of [
    [founderKraRating, "Founder KRA rating"],
    [founderBehavioralRating, "Founder behavioral rating"],
    [founderOverallRating, "Founder overall rating"]
  ]) {
    if (value !== null && value !== undefined) assertRating(value, name);
  }

  return withTransaction(async (client) => {
    const reviewResult = await client.query("SELECT * FROM reviews WHERE id = $1 FOR UPDATE", [reviewId]);
    if (!reviewResult.rows.length) throw new NotFoundError("Review not found");
    const review = reviewResult.rows[0];

    if (review.status === STATUSES.FINALIZED) {
      throw new WorkflowError("Finalized reviews cannot be edited");
    }
    if (review.status !== STATUSES.MANAGER_REVIEWED) {
      throw new WorkflowError("Manager must complete review before founder validation");
    }

    const effectiveKra = founderKraRating ?? review.kra_rating;
    const effectiveBehavioral = founderBehavioralRating ?? review.behavioral_rating;
    const effectiveOverall = founderOverallRating ?? review.manager_overall_rating;
    const finalRating = calculateFinalRating(effectiveKra, effectiveBehavioral, effectiveOverall);

    const updated = await client.query(
      `UPDATE reviews
       SET founder_kra_rating = $1,
           founder_behavioral_rating = $2,
           founder_overall_rating = $3,
           founder_comments = $4,
           founder_id = $5,
           founder_reviewed_at = now(),
           final_rating = $6,
           status = 'FOUNDER_REVIEWED'
       WHERE id = $7
       RETURNING *`,
      [
        founderKraRating ?? null,
        founderBehavioralRating ?? null,
        founderOverallRating ?? null,
        founderComments?.trim() || null,
        user.id,
        finalRating,
        review.id
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
       VALUES ($1, 'FOUNDER_REVIEW_SUBMITTED', 'reviews', $2)`,
      [user.id, review.id]
    );

    return mapReview(updated.rows[0]);
  });
}

export async function finalizeReview(user, reviewId) {
  return withTransaction(async (client) => {
    const reviewResult = await client.query("SELECT * FROM reviews WHERE id = $1 FOR UPDATE", [reviewId]);
    if (!reviewResult.rows.length) throw new NotFoundError("Review not found");
    const review = reviewResult.rows[0];

    if (review.status !== STATUSES.FOUNDER_REVIEWED) {
      throw new WorkflowError("Founder validation must be completed before finalization");
    }

    const updated = await client.query(
      `UPDATE reviews
       SET status = 'FINALIZED', finalized_at = now()
       WHERE id = $1
       RETURNING *`,
      [review.id]
    );

    await client.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id)
       VALUES ($1, 'REVIEW_FINALIZED', 'reviews', $2)`,
      [user.id, review.id]
    );

    return mapReview(updated.rows[0]);
  });
}

export async function getAdminDashboard() {
  const employees = await listAllReviewSubjects();
  const statusCounts = Object.values(STATUSES).reduce((acc, status) => ({ ...acc, [status]: 0 }), {});
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  const ratedReviews = [];
  for (const item of employees) {
    const status = item.review?.status || STATUSES.NOT_STARTED;
    statusCounts[status] = (statusCounts[status] || 0) + 1;
    if (item.review?.finalRating) {
      ratedReviews.push(item.review);
      ratingDistribution[Math.round(item.review.finalRating)] += 1;
    }
  }

  const managerRows = await query(
    `SELECT
       m.id,
       m.full_name AS manager_name,
       m.department,
       COUNT(e.id)::int AS team_size,
       COUNT(r.final_rating)::int AS rated_count,
       COALESCE(round(avg(r.final_rating)::numeric, 1), 0)::numeric AS average_rating
     FROM users m
     JOIN users e ON e.manager_id = m.id AND e.is_active = true
     LEFT JOIN reviews r ON r.employee_id = e.id
     WHERE m.role IN ('manager', 'admin') AND m.is_active = true
     GROUP BY m.id, m.full_name, m.department
     ORDER BY m.full_name`
  );

  const avgRating = ratedReviews.length
    ? Math.round((ratedReviews.reduce((sum, review) => sum + review.finalRating, 0) / ratedReviews.length) * 10) / 10
    : 0;

  const highRatings = ratedReviews.filter((review) => review.finalRating >= 4.5).length;
  const lowRatings = ratedReviews.filter((review) => review.finalRating <= 2).length;
  const highShare = ratedReviews.length ? highRatings / ratedReviews.length : 0;
  const lowShare = ratedReviews.length ? lowRatings / ratedReviews.length : 0;

  const flags = [];
  if (ratedReviews.length >= 5 && highShare > 0.35) {
    flags.push({
      type: "HIGH_RATING_CONCENTRATION",
      label: "Too many high ratings",
      detail: `${Math.round(highShare * 100)}% of rated reviews are 4.5 or above`
    });
  }
  if (ratedReviews.length >= 5 && lowShare > 0.25) {
    flags.push({
      type: "LOW_RATING_CONCENTRATION",
      label: "Too many low ratings",
      detail: `${Math.round(lowShare * 100)}% of rated reviews are 2.0 or below`
    });
  }

  return {
    totalReviewSubjects: employees.length,
    ratedReviews: ratedReviews.length,
    averageRating: avgRating,
    statusCounts,
    ratingDistribution,
    managerStats: managerRows.rows.map((row) => ({
      id: row.id,
      name: row.manager_name,
      department: row.department,
      teamSize: row.team_size,
      ratedCount: row.rated_count,
      averageRating: Number(row.average_rating)
    })),
    flags
  };
}
