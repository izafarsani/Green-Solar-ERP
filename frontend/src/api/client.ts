const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

export function getAuthToken(): string | null {
  return localStorage.getItem("gsm_token");
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("gsm_token", token);
  } else {
    localStorage.removeItem("gsm_token");
  }
}

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    ...options,
  });

  if (response.status === 401 && path !== "/api/auth/login") {
    setAuthToken(null);
    window.dispatchEvent(new Event("auth:unauthorized"));
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || body?.error || `Request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
