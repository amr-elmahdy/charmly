import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { fetchImageAsDataUri } from '../src/modules/cards/image-fetcher.js';

// ============================================================
// Helpers
// ============================================================

function makeStream(chunks, { onCancel } = {}) {
  let index = 0;
  return new ReadableStream({
    pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(chunks[index++]);
      } else {
        controller.close();
      }
    },
    cancel() {
      if (onCancel) onCancel();
    },
  });
}

function makeResponse({ ok = true, contentType = 'image/png', contentLength = null, body = null } = {}) {
  const headers = new Map();
  if (contentType) headers.set('content-type', contentType);
  if (contentLength !== null) headers.set('content-length', String(contentLength));
  return {
    ok,
    headers: { get: (key) => headers.get(key.toLowerCase()) || null },
    body,
  };
}

const originalFetch = globalThis.fetch;

function stubFetch(implementation) {
  globalThis.fetch = implementation;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

// ============================================================
// Tests
// ============================================================

describe('fetchImageAsDataUri', () => {
  test('returns null for invalid URL', async () => {
    const result = await fetchImageAsDataUri('not-a-url');
    assert.equal(result, null);
  });

  test('returns null for non-http(s) protocol', async () => {
    const result = await fetchImageAsDataUri('ftp://example.com/a.png');
    assert.equal(result, null);
  });

  test('returns null when fetch throws (network error)', async () => {
    stubFetch(async () => {
      throw new Error('network');
    });
    const result = await fetchImageAsDataUri('https://example.com/a.png');
    assert.equal(result, null);
  });

  test('returns null when response is not ok', async () => {
    stubFetch(async () => makeResponse({ ok: false }));
    const result = await fetchImageAsDataUri('https://example.com/a.png');
    assert.equal(result, null);
  });

  test('returns null for unsupported content-type', async () => {
    stubFetch(async () => makeResponse({
      contentType: 'text/plain',
      body: makeStream([new Uint8Array([1, 2, 3])]),
    }));
    const result = await fetchImageAsDataUri('https://example.com/a.png');
    assert.equal(result, null);
  });

  test('rejects early when Content-Length exceeds limit (getReader never called)', async () => {
    let getReaderCalled = false;
    const fakeBody = {
      getReader() {
        getReaderCalled = true;
        throw new Error('getReader should not be called on early rejection');
      },
    };

    let fetchCalls = 0;
    stubFetch(async () => {
      fetchCalls++;
      return makeResponse({ contentLength: 300 * 1024, body: fakeBody });
    });

    const result = await fetchImageAsDataUri('https://example.com/a.png');

    assert.equal(result, null);
    assert.equal(fetchCalls, 1);
    assert.equal(getReaderCalled, false, 'getReader should not be called');
  });

  test('cancels reader as soon as byte limit is exceeded', async () => {
    const chunks = [
      new Uint8Array(64 * 1024),
      new Uint8Array(64 * 1024),
      new Uint8Array(64 * 1024),
      new Uint8Array(64 * 1024),
    ];

    let cancelCalled = false;
    const fakeReader = {
      async read() {
        if (chunks.length === 0) return { done: true };
        return { done: false, value: chunks.shift() };
      },
      async cancel() {
        cancelCalled = true;
      },
    };

    stubFetch(async () => makeResponse({
      body: {
        getReader() {
          return fakeReader;
        },
      },
    }));

    const result = await fetchImageAsDataUri('https://example.com/a.png');

    assert.equal(result, null);
    assert.equal(cancelCalled, true, 'reader.cancel() should be called');
  });

  test('returns null when body is empty', async () => {
    stubFetch(async () => makeResponse({ body: makeStream([]) }));
    const result = await fetchImageAsDataUri('https://example.com/a.png');
    assert.equal(result, null);
  });

  test('returns a data URI for a valid small image', async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

    stubFetch(async () => makeResponse({ body: makeStream([bytes]) }));

    const result = await fetchImageAsDataUri('https://example.com/a.png');

    assert.ok(result.startsWith('data:image/png;base64,'));
    const decoded = Buffer.from(result.split(',')[1], 'base64');
    assert.deepEqual([...decoded], [...bytes]);
  });

  test('aborts on timeout and returns null', async () => {
    stubFetch((url, options) => new Promise((_, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('aborted')));
    }));

    const start = Date.now();
    const result = await fetchImageAsDataUri('https://example.com/a.png', { timeoutMs: 50 });
    const elapsed = Date.now() - start;

    assert.equal(result, null);
    assert.ok(elapsed < 2000, `expected abort within 2s, got ${elapsed}ms`);
  });
});
