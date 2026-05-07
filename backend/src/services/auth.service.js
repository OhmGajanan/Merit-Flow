import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../config/db.js";
import { env } from "../config/env.js";
import { UnauthorizedError, ValidationError } from "../utils/errors.js";

const userSelect = `
  id, employee_number, full_name, email, role, manager_id, job_title,
  department, location, must_change_password, avatar_url
`;

function publicUser(user) {
  return {
    id: user.id,
    employeeNumber: user.employee_number,
    name: user.full_name,
    email: user.email,
    role: user.role,
    managerId: user.manager_id,
    jobTitle: user.job_title,
    department: user.department,
    location: user.location,
    mustChangePassword: user.must_change_password,
    avatarUrl: user.avatar_url
  };
}

export function signToken(userId) {
  return jwt.sign({}, env.jwtSecret, {
    subject: userId,
    expiresIn: env.jwtExpiresIn
  });
}

export async function login(email, password) {
  const { rows } = await query(
    `SELECT ${userSelect}, password_hash
     FROM users
     WHERE lower(email) = lower($1) AND is_active = true`,
    [email]
  );

  if (!rows.length) throw new UnauthorizedError("Invalid email or password");

  const user = rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new UnauthorizedError("Invalid email or password");

  return {
    token: signToken(user.id),
    user: publicUser(user)
  };
}

export async function getCurrentUser(userId) {
  const { rows } = await query(`SELECT ${userSelect} FROM users WHERE id = $1 AND is_active = true`, [userId]);
  if (!rows.length) throw new UnauthorizedError("User not found");
  return publicUser(rows[0]);
}

export async function loginWithGoogleProfile(profile) {
  if (!profile.email || !profile.email_verified) {
    throw new UnauthorizedError("Google email must be verified");
  }

  const { rows } = await query(
    `UPDATE users
     SET google_id = COALESCE(google_id, $1),
         avatar_url = $2
     WHERE lower(email) = lower($3)
       AND is_active = true
     RETURNING ${userSelect}`,
    [profile.sub, profile.picture || null, profile.email]
  );

  if (!rows.length) {
    throw new UnauthorizedError("This Google account is not registered in MeritFlow");
  }

  const user = rows[0];
  return {
    token: signToken(user.id),
    user: publicUser(user)
  };
}

export async function changePassword(userId, currentPassword, nextPassword) {
  if (nextPassword.length < 10) {
    throw new ValidationError("New password must be at least 10 characters");
  }

  const { rows } = await query("SELECT password_hash FROM users WHERE id = $1 AND is_active = true", [userId]);
  if (!rows.length) throw new UnauthorizedError("User not found");

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) throw new UnauthorizedError("Current password is incorrect");

  const passwordHash = await bcrypt.hash(nextPassword, 12);
  await query("UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2", [passwordHash, userId]);

  return { ok: true };
}

export { publicUser };
