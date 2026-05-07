import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../utils/validation.js";
import { asyncHandler } from "../utils/async-handler.js";
import { changePassword, getCurrentUser, login } from "../services/auth.service.js";
import { completeGoogleOAuth, getGoogleAuthUrl } from "../services/google-oauth.service.js";
import { env } from "../config/env.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  nextPassword: z.string().min(10)
});

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const result = await login(req.body.email, req.body.password);
    res.json(result);
  })
);

router.get(
  "/google",
  asyncHandler(async (_req, res) => {
    res.redirect(getGoogleAuthUrl());
  })
);

router.get(
  "/google/callback",
  asyncHandler(async (req, res) => {
    const { code, state, error } = req.query;

    if (error) {
      res.redirect(`${env.clientOrigin}/oauth/callback?error=${encodeURIComponent(String(error))}`);
      return;
    }

    if (!code || !state) {
      res.redirect(`${env.clientOrigin}/oauth/callback?error=${encodeURIComponent("Missing Google OAuth response")}`);
      return;
    }

    try {
      const result = await completeGoogleOAuth({ code: String(code), state: String(state) });
      res.redirect(`${env.clientOrigin}/oauth/callback?token=${encodeURIComponent(result.token)}`);
    } catch (err) {
      res.redirect(`${env.clientOrigin}/oauth/callback?error=${encodeURIComponent(err.message)}`);
    }
  })
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: await getCurrentUser(req.user.id) });
  })
);

router.post(
  "/change-password",
  authenticate,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    await changePassword(req.user.id, req.body.currentPassword, req.body.nextPassword);
    res.json({ message: "Password changed" });
  })
);

export default router;
