export const ROLES = Object.freeze({
  EMPLOYEE: "employee",
  MANAGER: "manager",
  ADMIN: "admin"
});

export const STATUSES = Object.freeze({
  NOT_STARTED: "NOT_STARTED",
  SELF_SUBMITTED: "SELF_SUBMITTED",
  MANAGER_REVIEWED: "MANAGER_REVIEWED",
  FOUNDER_REVIEWED: "FOUNDER_REVIEWED",
  FINALIZED: "FINALIZED"
});

export const RATING_WEIGHTS = Object.freeze({
  kra: 0.5,
  behavioral: 0.3,
  overall: 0.2
});
