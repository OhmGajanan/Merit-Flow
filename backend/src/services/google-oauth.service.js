import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UnauthorizedError, ValidationError } from "../utils/errors.js";
import { loginWithGoogleProfile } from "./auth.service.js";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

function requireGoogleConfig() {
  if (!env.googleClientId || !env.googleClientSecret) {
    throw new ValidationError("Google OAuth is not configured");
  }
}

function stateToken() {
  return jwt.sign({ provider: "google" }, env.jwtSecret, { expiresIn: "10m" });
}

export function getGoogleAuthUrl() {
  requireGoogleConfig();

  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: env.googleCallbackUrl,
    response_type: "code",
    scope: "openid email profile",
    state: stateToken(),
    prompt: "select_account"
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function completeGoogleOAuth({ code, state }) {
  requireGoogleConfig();

  try {
    const decoded = jwt.verify(state, env.jwtSecret);
    if (decoded.provider !== "google") throw new Error("Invalid provider");
  } catch {
    throw new UnauthorizedError("Invalid Google OAuth state");
  }

  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: env.googleCallbackUrl
    })
  });

  if (!tokenResponse.ok) {
    throw new UnauthorizedError("Google token exchange failed");
  }

  const tokenData = await tokenResponse.json();
  const userInfoResponse = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });

  if (!userInfoResponse.ok) {
    throw new UnauthorizedError("Could not read Google profile");
  }

  const profile = await userInfoResponse.json();
  return loginWithGoogleProfile(profile);
}
