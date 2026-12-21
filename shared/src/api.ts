/** Returns the access token to send, or `null` to send none. The app sends none; the web shell may. */
export type TokenProvider = () => string | null | Promise<string | null>;

/** A request that got an HTTP error status. */
export class ApiError extends Error {
  override name = 'ApiError';

  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface ApiClientOptions {
  /** Base URL of the API, without a trailing slash: the `ApiUrl` output of the SAM stack. */
  baseUrl: string;
  getToken?: TokenProvider;
  fetch?: typeof globalThis.fetch;
}

/**
 * Typed client for the backend, built on `fetch` only so it runs in the app,
 * the web shell and Node. Add one method per endpoint as features are built.
 */
export function createApiClient({ baseUrl, getToken, fetch = globalThis.fetch }: ApiClientOptions) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' });
    const token = await getToken?.();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const init: RequestInit = { method, headers };
    if (body !== undefined) init.body = JSON.stringify(body);
    const response = await fetch(`${baseUrl}${path}`, init);

    if (!response.ok) {
      throw new ApiError(response.status, await errorMessage(response));
    }
    return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
  }

  return {
    request,
    health: () => request<{ status: 'ok' }>('GET', '/health'),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * TanStack Query retry rule: retry server and network errors up to twice, but
 * never 4xx errors, which would only repeat the same failure.
 */
export function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  return !(error instanceof ApiError && error.status < 500) && failureCount < 2;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: unknown };
    if (typeof data.message === 'string') return data.message;
  } catch {
    // The body isn't JSON; fall back to the status text.
  }
  return response.statusText || `Request failed with status ${String(response.status)}`;
}
