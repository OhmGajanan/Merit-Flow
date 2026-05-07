import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { validate } from "../utils/validation.js";
import { getMyReview, submitSelfReview } from "../services/review.service.js";

const router = Router();

const selfReviewSchema = z.object({
  selfReviewText: z.string().trim().min(20, "Self-review should be at least 20 characters")
});

router.use(authenticate);

router.get(
  "/my-review",
  asyncHandler(async (req, res) => {
    res.json(await getMyReview(req.user.id));
  })
);

router.post(
  "/self-review",
  validate(selfReviewSchema),
  asyncHandler(async (req, res) => {
    const review = await submitSelfReview(req.user, req.body.selfReviewText);
    res.json({ message: "Self-review submitted", review });
  })
);

export default router;
