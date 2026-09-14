import type { PlacesService } from "@durum/places-service";

/** HTTP mode: proxy requests to the DurumScanner backend (default). */
export type ApiHttpSettings = {
  /** Full API base URL, e.g. "http://10.0.2.2:3001/api" or "http://localhost:3001/api". */
  baseUrl: string;
  /** Value sent as the X-API-Key header; the backend validates it. */
  apiKey?: string;
};

/**
 * Embedded mode: run the Places logic in-process instead of over HTTP.
 * Used by the native app with EMBEDDED_API=true to test on a real Android
 * device without deploying the backend.
 */
export type ApiEmbeddedSettings = {
  /** In-process Places service (from `@durum/places-service`). */
  embedded: PlacesService;
  /** Not sent anywhere in embedded mode; kept for symmetry with HTTP settings. */
  apiKey?: string;
};

export type ApiClientSettings = ApiHttpSettings | ApiEmbeddedSettings;

export type RequestOptions = {
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
  params?: Record<string, string>;
};

type ApiRequest = <T>(path: string, options?: RequestOptions) => Promise<T>;

const EMBEDDED_METHODS: Record<
  string,
  (client: PlacesService, params: Record<string, string>) => Promise<unknown>
> = {
  nearby: (client, params) => {
    const { lat, lng, radius } = params;

    if (!lat || !lng) {
      throw new Error("lat and lng query parameters are required");
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const radiusNum = parseInt(radius ?? "", 10);

    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      throw new Error("lat and lng must be valid numbers");
    }

    if (Number.isNaN(radiusNum) || radiusNum <= 0) {
      throw new Error("radius must be a positive number of meters");
    }

    return client.nearby({ lat: latNum, lng: lngNum, radius: radiusNum }).then(
      (result) => result.payload,
    );
  },
  autocomplete: (client, params) => {
    const { input } = params;
    if (!input) {
      throw new Error("input query parameter is required");
    }
    return client.autocomplete({ input });
  },
  details: (client, params) => {
    const { placeId } = params;
    if (!placeId) {
      throw new Error("placeId query parameter is required");
    }
    return client.details({ placeId }).then((result) => result.payload);
  },
};

function createEmbeddedRequest(embedded: PlacesService): ApiRequest {
  return async function apiRequest<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { method = "GET", body, params = {} } = options;

    if (body) {
      throw new Error(
        `Embedded API does not support request bodies (${method} ${path})`,
      );
    }

    // Paths mirror the HTTP routes: "/places/nearby", "/places/autocomplete", ...
    const [, resource, action] = path.split("/");
    if (resource !== "places" || !action) {
      throw new Error(`Unknown API path: ${path}`);
    }

    const handler = EMBEDDED_METHODS[action];
    if (!handler) {
      throw new Error(`Unknown API path: ${path}`);
    }

    return (await handler(embedded, params)) as T;
  };
}

/**
 * Creates a configured API request function.
 *
 * Pass `baseUrl` for HTTP mode (the default) or `embedded` for in-process mode.
 * Both return the same `apiRequest(path, params)` shape, so app code does not
 * need to know which transport is active.
 */
export function createApiClient(settings: ApiClientSettings): ApiRequest {
  if ("embedded" in settings) {
    return createEmbeddedRequest(settings.embedded);
  }

  const { baseUrl, apiKey } = settings;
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
