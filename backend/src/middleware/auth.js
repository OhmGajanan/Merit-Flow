import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query } from "../config/db.js";
import { UnauthorizedError } from "../utils/errors.js";

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) throw new UnauthorizedError();

    const payload = jwt.verify(token, env.jwtSecret);
    const { rows } = await query(
      `SELECT id, employee_number, full_name, email, role, manager_id, job_title,
              department, location, must_change_password
       FROM users
       WHERE id = $1 AND is_active = true`,
      [payload.sub]
    );

    if (!rows.length) throw new UnauthorizedError("User not found");
    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      next(new UnauthorizedError("Invalid or expired token"));
      return;
    }
    next(error);
  }
}
