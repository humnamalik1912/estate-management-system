const API_BASE = import.meta.env.VITE_API_URL
  || `${window.location.protocol}//${window.location.hostname}:5000/api`;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest(path, { method = "GET", body, authenticated = true } = {}) {
  const headers = {};
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: "include",
      ...(body === undefined ? {} : {
        body: body instanceof FormData ? body : JSON.stringify(body)
      }),
    });
  } catch {
    throw new ApiError("EstateHub could not reach its API. Start the backend and MongoDB, then try again.", 0);
  }
  if (response.status === 204) return null;

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError("The EstateHub API returned an unreadable response.", response.status);
  }
  if (!response.ok) {
    throw new ApiError(result.error || "The request could not be completed.", response.status);
  }
  return result;
}

export async function downloadPrivateFile(path, filename) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: "include",
    });
  } catch {
    throw new ApiError("EstateHub could not reach its API. Start the backend and MongoDB, then try again.", 0);
  }
  if (!response.ok) {
    let message = "The private file could not be downloaded.";
    try {
      message = (await response.json()).error || message;
    } catch {
      throw new ApiError("The EstateHub API returned an unreadable response.", response.status);
    }
    throw new ApiError(message, response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  const disposition = response.headers.get("content-disposition") || "";
  const suggestedName = disposition.match(/filename="([a-z0-9_.-]+)"/i)?.[1];
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || suggestedName || "estatehub-download";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
