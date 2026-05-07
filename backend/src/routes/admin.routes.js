import { Router } from "express";
import { z } from "zod";
import { ROLES } from "../config/constants.js";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { asyncHandler } from "../utils/async-handler.js";
import { validate } from "../utils/validation.js";
import {
  finalizeReview,
  founderOverride,
  getAdminDashboard,
  listAllReviewSubjects
} from "../services/review.service.js";

const router = Router();

const optionalRating = z.number().int().min(1).max(5).nullable().optional();
const overrideSchema = z.object({
  founderKraRating: optionalRating,
  founderBehavioralRating: optionalRating,
  founderOverallRating: optionalRating,
  founderComments: z.string().trim().max(5000).optional().nullable()
});

router.use(authenticate, requireRole(ROLES.ADMIN));

router.get(
  "/employees",
  asyncHandler(async (_req, res) => {
    res.json({ employees: await listAllReviewSubjects() });
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    res.json({ dashboard: await getAdminDashboard() });
  })
);

router.post(
  "/reviews/:reviewId/override",
  validate(overrideSchema),
  asyncHandler(async (req, res) => {
    const review = await founderOverride(req.user, req.params.reviewId, req.body);
    res.json({ message: "Founder validation submitted", review });
  })
);

router.post(
  "/reviews/:reviewId/finalize",
  asyncHandler(async (req, res) => {
    const review = await finalizeReview(req.user, req.params.reviewId);
    res.json({ message: "Review finalized", review });
  })
);

export default router;
