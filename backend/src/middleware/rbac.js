import { query } from "../config/db.js";
import { ROLES } from "../config/constants.js";
import { ForbiddenError, NotFoundError } from "../utils/errors.js";

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError("You do not have access to this action"));
      return;
    }
    next();
  };
}

export async function requireEmployeeOwnership(req, _res, next) {
  const employeeId = req.params.employeeId || req.body.employee_id || req.user.id;

  try {
    if (req.user.role === ROLES.ADMIN) return next();

    if (req.user.role === ROLES.EMPLOYEE && employeeId !== req.user.id) {
      throw new ForbiddenError("Employees can only access their own review");
    }

    if (req.user.role === ROLES.MANAGER && employeeId !== req.user.id) {
      const { rows } = await query("SELECT manager_id FROM users WHERE id = $1", [employeeId]);
      if (!rows.length) throw new NotFoundError("Employee not found");
      if (rows[0].manager_id !== req.user.id) {
        throw new ForbiddenError("Managers can only access their own team");
      }
    }

    next();
  } catch (error) {
    next(error);
  }
}
