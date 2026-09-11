export type ApiClientSettings = {
  /** Full API base URL, e.g. "http://10.0.2.2:3001/api" or "http://localhost:3001/api". */
  baseUrl: string;
  /** Value sent as the X-API-Key header; the backend validates it. */
  apiKey?: string;
};

export type RequestOptions = {
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
  params?: Record<string, string>;
};

/**
 * Creates a configured API request function bound to a specific base URL and
 * API key. Different clients (Expo on an emulator vs. web on localhost) need
 * different base URLs, so the client is a factory rather than a singleton.
 */
export function createApiClient({ baseUrl, apiKey }: ApiClientSettings) {
  return async function apiRequest<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { method = "GET", body, params } = options;

    if (!baseUrl) {
      throw new Error("API_BASE_URL is not configured. Check your .env file.");
    }

    const url = new URL(`${baseUrl}${path}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, value);
        }
      });
    }

    const response = await fetch(url.toString(), {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey || "",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText);
      throw new Error(`API error ${response.status}: ${errorText}`);
    }

    return response.json();
  };
}

export * from "./types";