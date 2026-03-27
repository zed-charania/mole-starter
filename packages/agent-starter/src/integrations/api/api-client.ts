import { logger } from "../../monitoring/logger";
import { metrics } from "../../monitoring/metrics";

export interface ApiClientConfig {
  baseUrl: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiResponse<T = unknown> {
  status: number;
  data: T;
  headers: Record<string, string>;
}

/**
 * Thin HTTP client for REST API integrations.
 * Wrap this in an AgentTool to give your agent HTTP access.
 */
export class ApiClient {
  private config: Required<ApiClientConfig>;

  constructor(config: ApiClientConfig) {
    this.config = {
      headers: {},
      timeoutMs: 30_000,
      ...config,
    };
  }

  async get<T = unknown>(path: string, params?: Record<string, string>): Promise<ApiResponse<T>> {
    const url = new URL(path, this.config.baseUrl);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }
    return this.request<T>("GET", url.toString());
  }

  async post<T = unknown>(path: string, body: unknown): Promise<ApiResponse<T>> {
    const url = new URL(path, this.config.baseUrl);
    return this.request<T>("POST", url.toString(), body);
  }

  async put<T = unknown>(path: string, body: unknown): Promise<ApiResponse<T>> {
    const url = new URL(path, this.config.baseUrl);
    return this.request<T>("PUT", url.toString(), body);
  }

  async delete<T = unknown>(path: string): Promise<ApiResponse<T>> {
    const url = new URL(path, this.config.baseUrl);
    return this.request<T>("DELETE", url.toString());
  }

  private async request<T>(method: string, url: string, body?: unknown): Promise<ApiResponse<T>> {
    const start = Date.now();
    logger.debug({ method, url }, "API request");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...this.config.headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const data = await response.json() as T;
      const durationMs = Date.now() - start;

      metrics.observe("api_request_duration_ms", durationMs, {
        method,
        status: String(response.status),
      });

      logger.debug({ method, url, status: response.status, durationMs }, "API response");

      return {
        status: response.status,
        data,
        headers: Object.fromEntries(response.headers.entries()),
      };
    } catch (err) {
      const durationMs = Date.now() - start;
      metrics.increment("api_request_errors", { method });
      logger.error({ method, url, durationMs, err }, "API request failed");
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }
}
