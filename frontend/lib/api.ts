export type Provider = "gemini" | "openrouter";

export type ChatPayload = {
  provider: Provider;
  model: string;
  message: string;
};

export type ChatResult = {
  answer: string;
  provider: string;
  model: string;
  usage?: Record<string, unknown> | null;
};

export type CollectiveResult = {
  answer: string;
  stages: Array<{ role: string; content: string }>;
  provider: string;
  model: string;
};

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request<T>(path: string, apiKey: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Provider-Api-Key": apiKey
    },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || `Request failed (${response.status})`);
  }
  return data as T;
}

export function sendChat(apiKey: string, payload: ChatPayload) {
  return request<ChatResult>("/api/v1/chat", apiKey, payload);
}

export function runCollective(apiKey: string, payload: ChatPayload) {
  return request<CollectiveResult>("/api/v1/collective", apiKey, payload);
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`, { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}
