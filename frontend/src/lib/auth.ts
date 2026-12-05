import { API_BASE } from "./api";

const TOKEN_KEY = "saksi.session";

export interface LoginResponse {
  authenticated: boolean;
  username: string | null;
  expires_in: number | null;
  token: string | null;
}

export function getToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage can be blocked; the in-memory route guard will still redirect on refresh.
  }
}

export function clearToken(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing else to clear.
  }
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    let detail = "Sign-in failed.";
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // Keep the generic message when the body is not JSON.
    }
    throw new Error(detail);
  }
  const result = (await response.json()) as LoginResponse;
  if (!result.token) throw new Error("The server did not return a session token.");
  setToken(result.token);
  return result;
}

export async function logout(): Promise<void> {
  const token = getToken();
  clearToken();
  if (!token) return;
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
  } catch {
    // The local token is already gone; a failed logout call must not trap the user.
  }
}
