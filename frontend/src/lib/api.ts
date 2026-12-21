import type { ApiClientOptions, Game, TokenProvider } from '@game-night-pick/shared';
import { createApiClient as createSharedApiClient } from '@game-night-pick/shared';

import { env } from './env';

export { ApiError } from '@game-night-pick/shared';
export type { TokenProvider } from '@game-night-pick/shared';

/** The shared API client plus the web shell's own endpoints. */
export function createApiClient(options: ApiClientOptions) {
  const client = createSharedApiClient(options);
  return {
    ...client,
    /** The signed-in user's collection. */
    listGames: () => client.request<Game[]>('GET', '/games'),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

let tokenProvider: TokenProvider = () => null;

/** Sign-in (#37) registers how to get the current token; requests then carry it automatically. */
export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

export const api = createApiClient({
  baseUrl: env.apiUrl,
  getToken: () => tokenProvider(),
});
