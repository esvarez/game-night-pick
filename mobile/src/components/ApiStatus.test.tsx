import { describe, expect, it } from '@jest/globals';
import { ApiError } from '@game-night-pick/shared';
import type { ApiClient } from '@game-night-pick/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { ApiStatus } from './ApiStatus';

function renderWithClient(client: ApiClient | null) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ApiStatus client={client} />
    </QueryClientProvider>,
  );
}

function fakeClient(health: ApiClient['health']): ApiClient {
  return { request: () => Promise.reject(new Error('Not used by ApiStatus')), health };
}

describe('ApiStatus', () => {
  it('says the server is online when GET /health answers ok', async () => {
    await renderWithClient(fakeClient(() => Promise.resolve({ status: 'ok' })));

    expect(await screen.findByText('BGG lookup server: online')).toBeTruthy();
  });

  it('shows the error when the server cannot be reached', async () => {
    await renderWithClient(fakeClient(() => Promise.reject(new ApiError(503, 'Unavailable'))));

    expect(await screen.findByText('BGG lookup server: unreachable (Unavailable)')).toBeTruthy();
  });

  it('says when no server is set up', async () => {
    await renderWithClient(null);

    expect(screen.getByText('BGG lookup server: not set up (EXPO_PUBLIC_API_URL)')).toBeTruthy();
  });
});
