/**
 * Axios API client with JWT token injection and auto-refresh.
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120_000, // 2 minutes — Render free tier needs time to wake up
});

// ── Helper: turn any FastAPI error shape into a plain string ─────────────────
export function extractErrorMessage(error: unknown): string {
  if (!error) return "An unexpected error occurred.";
  const axiosErr = error as AxiosError<any>;
  const detail = axiosErr?.response?.data?.detail;
  if (!detail) {
    return axiosErr?.message ?? "An unexpected error occurred.";
  }
  // FastAPI validation errors: detail is an array of {msg, loc, ...}
  if (Array.isArray(detail)) {
    return detail
      .map((d: any) => {
        const field = Array.isArray(d.loc) ? d.loc.slice(1).join(" → ") : "";
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .join(" | ");
  }
  // Plain string detail
  if (typeof detail === "string") return detail;
  // Object detail (edge case)
  return JSON.stringify(detail);
}

// ── Request interceptor: attach Bearer token ─────────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  // For FormData, delete Content-Type so browser sets it with boundary
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

// ── Response interceptor: handle 401 + refresh ───────────────────────────────
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken =
        typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          });
          if (typeof window !== "undefined") {
            localStorage.setItem("access_token", data.access_token);
            localStorage.setItem("refresh_token", data.refresh_token);
          }
          original.headers!.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          if (typeof window !== "undefined") {
            localStorage.clear();
            window.location.href = "/login";
          }
        }
      } else {
        if (typeof window !== "undefined") window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ── Typed API helpers ────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { email: string; username: string; password: string; full_name?: string }) =>
    api.post("/auth/register", data).then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data).then((r) => r.data),

  me: () => api.get("/auth/me").then((r) => r.data),
};

export const tasksApi = {
  create: (data: { title: string; description?: string; priority?: string }) =>
    api.post("/tasks/", data).then((r) => r.data),

  list: (params?: { limit?: number; offset?: number; status?: string }) =>
    api.get("/tasks/", { params }).then((r) => r.data),

  get: (id: string) => api.get(`/tasks/${id}`).then((r) => r.data),

  approve: (id: string) => api.post(`/tasks/${id}/approve`).then((r) => r.data),

  cancel: (id: string) => api.post(`/tasks/${id}/cancel`).then((r) => r.data),

  logs: (id: string) => api.get(`/tasks/${id}/logs`).then((r) => r.data),
};

export const agentsApi = {
  list:    ()                        => api.get("/agents/").then((r) => r.data),
  get:     (type: string)            => api.get(`/agents/${type}`).then((r) => r.data),
  update:  (type: string, data: object) => api.patch(`/agents/${type}`, data).then((r) => r.data),
  metrics: ()                        => api.get("/agents/metrics/summary").then((r) => r.data),
};

export const documentsApi = {
  upload: async (file: File) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const form = new FormData();
    form.append("file", file);
    const url = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1") + "/documents/upload";
    const res = await fetch(url, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: `Upload failed: ${res.status} ${res.statusText}` }));
      throw { response: { data: err, status: res.status } };
    }
    return res.json();
  },
  list:   ()                                                          => api.get("/documents/").then((r) => r.data),
  query:  (data: { query: string; document_id?: string; top_k?: number }) =>
    api.post("/documents/query", data).then((r) => r.data),
  delete: (id: string) => api.delete(`/documents/${id}`),
};

export const analyticsApi = {
  dashboard: ()            => api.get("/analytics/dashboard").then((r) => r.data),
  trends:    (days?: number) => api.get("/analytics/trends", { params: { days } }).then((r) => r.data),
  agentUsage: ()           => api.get("/analytics/agent-usage").then((r) => r.data),
};

export const observabilityApi = {
  // Summary
  summary: () => api.get("/observability/summary").then((r) => r.data),

  // Executions
  executions: (taskId: string) =>
    api.get(`/observability/tasks/${taskId}/executions`).then((r) => r.data),
  execution: (taskId: string, execId: string) =>
    api.get(`/observability/tasks/${taskId}/executions/${execId}`).then((r) => r.data),

  // Handoffs
  handoffs: (taskId: string) =>
    api.get(`/observability/tasks/${taskId}/handoffs`).then((r) => r.data),

  // Decision audit trail
  decisions: (taskId: string, params?: { agent_type?: string; decision_type?: string }) =>
    api.get(`/observability/tasks/${taskId}/decisions`, { params }).then((r) => r.data),

  // Output versions
  versions: (taskId: string, agentType?: string) =>
    api.get(`/observability/tasks/${taskId}/versions`, {
      params: agentType ? { agent_type: agentType } : undefined,
    }).then((r) => r.data),
  compareVersions: (versionId: string) =>
    api.get(`/observability/versions/${versionId}/compare`).then((r) => r.data),

  // QA
  qaReviews: (taskId: string) =>
    api.get(`/observability/tasks/${taskId}/qa-reviews`).then((r) => r.data),
  qaIssues: (taskId: string, params?: { severity?: string; resolved?: boolean }) =>
    api.get(`/observability/tasks/${taskId}/qa-issues`, { params }).then((r) => r.data),

  // Workflow trace
  trace: (taskId: string) =>
    api.get(`/observability/tasks/${taskId}/trace`).then((r) => r.data),
};
