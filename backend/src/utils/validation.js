import { ZodError } from "zod";
import { ValidationError } from "./errors.js";

export function validate(schema, source = "body") {
  return (req, _res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.issues.map((issue) => issue.message).join("; ");
        next(new ValidationError(message));
      } else {
        next(error);
      }
    }
  };
}
