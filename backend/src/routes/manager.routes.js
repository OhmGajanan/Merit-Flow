import { Router } from "express";
import { z } from "zod";
import { ROLES } from "../config/constants.js";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { asyncHandler } from "../utils/async-handler.js";
import { validate } from "../utils/validation.js";
import { getTeamMemberReview, listManagerTeam, submitManagerRating } from "../services/review.service.js";

const router = Router();

const ratingSchema = z.object({
  kraRating: z.number().int().min(1).max(5),
  behavioralRating: z.number().int().min(1).max(5),
  managerOverallRating: z.number().int().min(1).max(5),
  managerComments: z.string().trim().min(5, "Manager comments are required")
});

router.use(authenticate, requireRole(ROLES.MANAGER));

router.get(
  "/team",
  asyncHandler(async (req, res) => {
    res.json({ team: await listManagerTeam(req.user.id) });
  })
);

router.get(
  "/team/:employeeId/review",
  asyncHandler(async (req, res) => {
    res.json(await getTeamMemberReview(req.user.id, req.params.employeeId));
  })
);

router.post(
  "/team/:employeeId/rate",
  validate(ratingSchema),
  asyncHandler(async (req, res) => {
    const review = await submitManagerRating(req.user, req.params.employeeId, req.body);
    res.json({ message: "Manager review submitted", review });
  })
);

export default router;
