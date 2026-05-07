import { AppError } from "../utils/errors.js";
import { env } from "../config/env.js";

export function notFound(_req, _res, next) {
  next(new AppError(404, "Route not found", "ROUTE_NOT_FOUND"));
}

export function errorHandler(error, _req, res, _next) {
  const isOperational = error instanceof AppError;
  const statusCode = isOperational ? error.statusCode : 500;

  if (!isOperational) {
    console.error(error);
  }

  res.status(statusCode).json({
    error: {
      code: isOperational ? error.code : "INTERNAL_SERVER_ERROR",
      message: isOperational || env.nodeEnv !== "production" ? error.message : "Something went wrong"
    }
  });
}
