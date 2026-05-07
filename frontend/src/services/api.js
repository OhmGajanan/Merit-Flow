const TOKEN_KEY = "meritflow_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = data?.error?.message || "Request failed";
    throw new Error(message);
  }

  return data;
}

export const api = {
  login: (email, password) =>
    apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    }),
  me: () => apiFetch("/auth/me"),
  myReview: () => apiFetch("/employee/my-review"),
  submitSelfReview: (selfReviewText) =>
    apiFetch("/employee/self-review", {
      method: "POST",
      body: JSON.stringify({ selfReviewText })
    }),
  managerTeam: () => apiFetch("/manager/team"),
  managerRate: (employeeId, payload) =>
    apiFetch(`/manager/team/${employeeId}/rate`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  adminEmployees: () => apiFetch("/admin/employees"),
  adminDashboard: () => apiFetch("/admin/dashboard"),
  founderOverride: (reviewId, payload) =>
    apiFetch(`/admin/reviews/${reviewId}/override`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  finalizeReview: (reviewId) =>
    apiFetch(`/admin/reviews/${reviewId}/finalize`, {
      method: "POST"
    })
};
