import { describe, expect, it, vi } from 'vitest';

import { ApiError, createApiClient, shouldRetryRequest } from './api';

function jsonResponse(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

function setup(response: Response, getToken?: () => string | null) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  const options = { baseUrl: 'https://api.example.com', fetch };
  const client = createApiClient(getToken ? { ...options, getToken } : options);
  return { client, fetch };
}

describe('createApiClient', () => {
  it('requests the base URL plus path and parses the JSON body', async () => {
    const { client, fetch } = setup(jsonResponse({ status: 'ok' }));

    await expect(client.health()).resolves.toEqual({ status: 'ok' });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example.com/health',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends no Authorization header without a token provider', async () => {
    const { client, fetch } = setup(jsonResponse({ status: 'ok' }));

    await client.health();

    const headers = fetch.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.has('Authorization')).toBe(false);
  });

  it('sends the token as a bearer token when a provider returns one', async () => {
    const { client, fetch } = setup(jsonResponse({ status: 'ok' }), () => 'abc123');

    await client.health();

    const headers = fetch.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer abc123');
  });

  it('sends a JSON body with a content type', async () => {
    const { client, fetch } = setup(jsonResponse({ ok: true }));

    await client.request('POST', '/games', { bggId: 13 });

    const init = fetch.mock.calls[0]?.[1];
    expect(init?.body).toBe('{"bggId":13}');
    expect((init?.headers as Headers).get('Content-Type')).toBe('application/json');
  });

  it('throws an ApiError with the status and server message', async () => {
    const { client } = setup(jsonResponse({ message: 'Too many requests' }, { status: 429 }));

    const error = await client.health().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 429, message: 'Too many requests' });
  });

  it('falls back to the status text when the error body is not JSON', async () => {
    const { client } = setup(
      new Response('Bad gateway', { status: 502, statusText: 'Bad Gateway' }),
    );

    await expect(client.health()).rejects.toMatchObject({ status: 502, message: 'Bad Gateway' });
  });

  it('resolves with undefined for 204 responses', async () => {
    const { client } = setup(new Response(null, { status: 204 }));

    await expect(client.request('DELETE', '/games/13')).resolves.toBeUndefined();
  });
});

describe('shouldRetryRequest', () => {
  it('does not retry client errors', () => {
    expect(shouldRetryRequest(0, new ApiError(404, 'Not found'))).toBe(false);
  });

  it('retries server and network errors twice', () => {
    expect(shouldRetryRequest(0, new ApiError(503, 'Unavailable'))).toBe(true);
    expect(shouldRetryRequest(1, new TypeError('Network request failed'))).toBe(true);
    expect(shouldRetryRequest(2, new TypeError('Network request failed'))).toBe(false);
  });
});
