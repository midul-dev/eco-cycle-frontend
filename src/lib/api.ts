const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function getAuthToken(): Promise<string> {
  const res = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new ApiError("Unauthorized: Could not retrieve auth token", res.status);
  }

  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new ApiError("Unauthorized: Missing auth token", 401);
  }

  return data.token;
}

export interface ApiFetchOptions extends RequestInit {
  requireAuth?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponse<T>> {
  if (!API_BASE_URL) {
    throw new ApiError("NEXT_PUBLIC_API_URL is not configured", 500);
  }

  const { requireAuth = true, headers, body, ...rest } = options;
  const requestHeaders = new Headers(headers);

  if (requireAuth) {
    const token = await getAuthToken();
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...rest,
    body,
    headers: requestHeaders,
    credentials: "include",
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    throw new ApiError(payload?.message ?? `Request failed (${res.status})`, res.status);
  }

  if (!payload) {
    throw new ApiError("Invalid JSON response from API", 500);
  }

  return payload;
}
