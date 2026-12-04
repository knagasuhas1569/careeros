import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./firebase', () => ({
  auth: { currentUser: null },
}));

import { ApiError, fetchHealth, normalizeNetworkError, postJson } from './api';

describe('API Client Reliability, Timeouts & Deduplication', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deduplicates identical concurrent POST requests', async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const p1 = postJson<{ ok: boolean }>('/api/ai/test', { a: 1 });
    const p2 = postJson<{ ok: boolean }>('/api/ai/test', { a: 1 });

    // Wait a microtask so authHeaders resolves and fetch is invoked once
    await Promise.resolve();
    await Promise.resolve();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ ok: true });
    expect(r2).toEqual({ ok: true });
  });

  it('normalizes rate-limit (429) and server error messages cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(postJson('/api/ai/test', { b: 2 })).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
      message: 'Rate limit exceeded.',
    });
  });

  it('normalizes AbortError and network fetch errors into user-safe ApiErrors', () => {
    const abortErr = new DOMException('The operation was aborted', 'AbortError');
    const normalizedTimeout = normalizeNetworkError(abortErr);
    expect(normalizedTimeout).toBeInstanceOf(ApiError);
    expect(normalizedTimeout.status).toBe(504);
    expect(normalizedTimeout.message).toContain('timed out');

    const netErr = new TypeError('Failed to fetch');
    const normalizedNet = normalizeNetworkError(netErr);
    expect(normalizedNet).toBeInstanceOf(ApiError);
    expect(normalizedNet.message).toContain('Network connection unavailable');
  });

  it('returns fallback health object if /api/health fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Failed to fetch'));
    const health = await fetchHealth();
    expect(health).toEqual({ ok: false, aiConfigured: false });
  });
});
