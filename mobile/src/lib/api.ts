import { createApiClient } from '@game-night-pick/shared';
import type { ApiClient } from '@game-night-pick/shared';

import { env } from './env';

/**
 * Client for the BGG proxy, the only server the app talks to; the app's own
 * data lives in SQLite. `null` when `EXPO_PUBLIC_API_URL` isn't set.
 */
export const api: ApiClient | null = env.apiUrl ? createApiClient({ baseUrl: env.apiUrl }) : null;
