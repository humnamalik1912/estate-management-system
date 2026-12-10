import { apiRequest } from "./apiClient.js";

export async function registerDemoAccount(details) {
  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: details,
    authenticated: false,
  });
  return result.user;
}

export async function loginDemoAccount({ email, password, remember = false }) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: { email, password, remember },
    authenticated: false,
  });
  return result.user;
}

export async function getCurrentDemoUser() {
  try {
    const result = await apiRequest("/auth/me");
    return result.user;
  } catch (error) {
    if (error.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function updateDemoProfile(_userId, details) {
  const result = await apiRequest("/auth/me", { method: "PATCH", body: details });
  return result.user;
}

export function logoutDemoUser() {
  return apiRequest("/auth/logout", { method: "POST" });
}
