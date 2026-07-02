const API_BASE_URL = "/api";
const AUTH_TOKEN_KEY = "barbearia-auth-token";

function getErrorMessage(responseBody: unknown, status: number) {
  if (responseBody && typeof responseBody === "object") {
    if ("message" in responseBody && typeof responseBody.message === "string") {
      return responseBody.message;
    }

    if ("erro" in responseBody) {
      const erro = responseBody.erro;
      if (typeof erro === "string") {
        return erro;
      }

      if (Array.isArray(erro)) {
        return erro.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join("; ");
      }
    }
  }

  if (typeof responseBody === "string") {
    return responseBody;
  }

  return `Erro ${status}`;
}

async function request(path: string, options: RequestInit = {}) {
  let response: Response;
  const token = typeof window !== "undefined" ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...options
    });
  } catch (fetchError) {
    throw new Error(
      `Erro ao conectar com o servidor: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const responseBody = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    throw new Error(getErrorMessage(responseBody, response.status));
  }

  return {
    data: responseBody
  };
}

export const api = {
  get: async (path: string) => request(path, { method: "GET" }),
  post: async (path: string, data: unknown) => request(path, { method: "POST", body: JSON.stringify(data) }),
  put: async (path: string, data: unknown) => request(path, { method: "PUT", body: JSON.stringify(data) }),
  delete: async (path: string) => request(path, { method: "DELETE" })
};

export function saveAuthToken(token: string) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function decodeJwtRole(token: string) {
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = window.atob(normalized);
    const parsed = JSON.parse(decoded) as { role?: number };
    return typeof parsed.role === "number" ? parsed.role : null;
  } catch {
  
    return null;
  }
}