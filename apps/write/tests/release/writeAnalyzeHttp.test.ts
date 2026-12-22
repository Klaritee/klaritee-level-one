/**
 * Release tests for the HTTP adapter behind POST /api/write-analyze.
 * Each documented status and error shape is exercised here.
 */
import { handleWriteAnalyzeRequest, MAX_BODY_BYTES } from '../../lib/writeAnalyzeHttp';
import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';

const CLAIMABLE_TEXT =
  'Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday.';

function post(body: string, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/write-analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
}

describe('POST /api/write-analyze adapter', () => {
  it('returns 200 and the engine response, unchanged, for claimable text', async () => {
    const res = await handleWriteAnalyzeRequest(post(JSON.stringify({ text: CLAIMABLE_TEXT })), {});
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toBe(JSON.stringify(handleWriteAnalyze(CLAIMABLE_TEXT)));
    expect((res.body as { claimability: string }).claimability).toBe('CLAIMABLE');
  });

  it('returns 200 and the non-claimable decision for an acknowledgment', async () => {
    const res = await handleWriteAnalyzeRequest(post(JSON.stringify({ text: 'ok' })), {});
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toBe(JSON.stringify(handleWriteAnalyze('ok')));
    expect((res.body as { claimability: string }).claimability).toBe('NON_CLAIMABLE');
  });

  it.each([
    ['empty text', JSON.stringify({ text: '' })],
    ['whitespace text', JSON.stringify({ text: '   ' })],
    ['missing text field', JSON.stringify({})],
    ['non-string text', JSON.stringify({ text: 42 })],
    ['JSON array body', JSON.stringify([CLAIMABLE_TEXT])],
    ['JSON null body', 'null'],
  ])('returns 400 Missing required field for %s', async (_name, body) => {
    const res = await handleWriteAnalyzeRequest(post(body), {});
    expect(res).toEqual({ status: 400, body: { success: false, error: 'Missing required field: text' } });
  });

  it.each([
    ['malformed JSON', '{bad'],
    ['empty body', ''],
  ])('returns 400 Invalid JSON body for %s', async (_name, body) => {
    const res = await handleWriteAnalyzeRequest(post(body), {});
    expect(res).toEqual({ status: 400, body: { success: false, error: 'Invalid JSON body' } });
  });

  it('returns 400 Invalid JSON body for bytes that are not UTF-8', async () => {
    const request = new Request('http://localhost/api/write-analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: new Uint8Array([0x7b, 0x22, 0xff, 0xfe, 0x22, 0x7d]),
    });
    const res = await handleWriteAnalyzeRequest(request, {});
    expect(res).toEqual({ status: 400, body: { success: false, error: 'Invalid JSON body' } });
  });

  it('returns 413 when the body exceeds 1 MB', async () => {
    const body = JSON.stringify({ text: 'a'.repeat(MAX_BODY_BYTES) });
    const res = await handleWriteAnalyzeRequest(post(body), {});
    expect(res).toEqual({ status: 413, body: { success: false, error: 'Request body exceeds 1 MB' } });
  });

  it('accepts a body of exactly 1 MB', async () => {
    const overhead = JSON.stringify({ text: '' }).length;
    const body = JSON.stringify({ text: 'a'.repeat(MAX_BODY_BYTES - overhead) });
    expect(Buffer.byteLength(body)).toBe(MAX_BODY_BYTES);
    const res = await handleWriteAnalyzeRequest(post(body), {});
    expect(res.status).not.toBe(413);
  });

  describe('optional bearer gate', () => {
    const env = { WRITE_ENGINE_KEY: 'release-test-key' };

    it('returns 401 without a token when WRITE_ENGINE_KEY is set', async () => {
      const res = await handleWriteAnalyzeRequest(post(JSON.stringify({ text: CLAIMABLE_TEXT })), env);
      expect(res).toEqual({ status: 401, body: { success: false, error: 'Unauthorized' } });
    });

    it('returns 401 with a wrong token', async () => {
      const res = await handleWriteAnalyzeRequest(
        post(JSON.stringify({ text: CLAIMABLE_TEXT }), { authorization: 'Bearer wrong' }),
        env,
      );
      expect(res).toEqual({ status: 401, body: { success: false, error: 'Unauthorized' } });
    });

    it('checks the token before reading the body', async () => {
      const res = await handleWriteAnalyzeRequest(post('{bad'), env);
      expect(res.status).toBe(401);
    });

    it('returns the engine response with the correct token', async () => {
      const res = await handleWriteAnalyzeRequest(
        post(JSON.stringify({ text: CLAIMABLE_TEXT }), { authorization: 'Bearer release-test-key' }),
        env,
      );
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).toBe(JSON.stringify(handleWriteAnalyze(CLAIMABLE_TEXT)));
    });

    it('is off when WRITE_ENGINE_KEY is empty', async () => {
      const res = await handleWriteAnalyzeRequest(post(JSON.stringify({ text: CLAIMABLE_TEXT })), { WRITE_ENGINE_KEY: '' });
      expect(res.status).toBe(200);
    });
  });
});

describe('POST /api/write-analyze adapter failure paths', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  afterEach(() => {
    jest.resetModules();
    jest.dontMock('../../src/application/handleWriteAnalyze');
  });

  it('returns 500 with the engine error when the relay reports a failure', async () => {
    jest.doMock('../../src/application/handleWriteAnalyze', () => ({
      handleWriteAnalyze: () => ({ success: false, error: 'Relay execution failed: simulated' }),
    }));
    const { handleWriteAnalyzeRequest: isolated } = await import('../../lib/writeAnalyzeHttp');
    const res = await isolated(post(JSON.stringify({ text: CLAIMABLE_TEXT })), {});
    expect(res).toEqual({ status: 500, body: { success: false, error: 'Relay execution failed: simulated' } });
  });

  it('returns 500 Internal engine failure when the engine throws', async () => {
    jest.doMock('../../src/application/handleWriteAnalyze', () => ({
      handleWriteAnalyze: () => {
        throw new Error('simulated');
      },
    }));
    const { handleWriteAnalyzeRequest: isolated } = await import('../../lib/writeAnalyzeHttp');
    const res = await isolated(post(JSON.stringify({ text: CLAIMABLE_TEXT })), {});
    expect(res).toEqual({ status: 500, body: { success: false, error: 'Internal engine failure' } });
  });
});
