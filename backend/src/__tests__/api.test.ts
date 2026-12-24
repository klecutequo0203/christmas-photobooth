import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';

// 1x1 transparent PNG
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Christmas Photobooth Backend API', () => {
  let tempDir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'photobooth-test-'));
    app = createApp({ dataDir: tempDir });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('responds ok on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('serves frames spanning 3 to 6 photos on GET /api/frames', async () => {
    const res = await request(app).get('/api/frames');
    expect(res.status).toBe(200);
    expect(res.body.frames.length).toBeGreaterThanOrEqual(5);

    const counts = res.body.frames.map((f: { photoCount: number }) => f.photoCount);
    expect(counts).toContain(3);
    expect(counts).toContain(4);
    expect(counts).toContain(5);
    expect(counts).toContain(6);

    for (const frame of res.body.frames) {
      expect(frame.slots).toHaveLength(frame.photoCount);
    }
  });

  it('serves Y2K extracted transparent PNG stickers on GET /api/stickers and /api/assets/stickers/*', async () => {
    const res = await request(app).get('/api/stickers');
    expect(res.status).toBe(200);
    expect(res.body.stickers.length).toBeGreaterThanOrEqual(20);
    const first = res.body.stickers[0];
    expect(first).toHaveProperty('imageUrl');
    expect(first).toHaveProperty('tintable');

    const assetRes = await request(app).get(first.imageUrl);
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers['content-type']).toContain('image/png');
  });

  it('saves, fetches metadata, and streams PNG image round-trip', async () => {
    const createRes = await request(app).post('/api/prints').send({
      imageDataUrl: VALID_PNG_DATA_URL,
      frameId: 'strip-4',
      paletteId: 'winter-blue',
      exportSize: 'strip',
      caption: 'Happy holidays',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(createRes.body.sharePath).toBe(`/share/${createRes.body.id}`);
    expect(createRes.body.caption).toBe('Happy holidays');

    const metaRes = await request(app).get(`/api/prints/${createRes.body.id}`);
    expect(metaRes.status).toBe(200);
    expect(metaRes.body.frameId).toBe('strip-4');

    const imgRes = await request(app).get(`/api/prints/${createRes.body.id}/image`);
    expect(imgRes.status).toBe(200);
    expect(imgRes.headers['content-type']).toContain('image/png');
    expect(Buffer.isBuffer(imgRes.body)).toBe(true);
    expect(imgRes.body.subarray(0, 4).toString('hex')).toBe('89504e47');

    const dlRes = await request(app).get(`/api/prints/${createRes.body.id}/image?download=1`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['content-disposition']).toContain('attachment;');
  });

  it('rejects non-PNG payloads with 400', async () => {
    const res = await request(app).post('/api/prints').send({
      imageDataUrl: 'data:image/png;base64,aGVsbG8tdGhpcy1pcy1ub3QtYS1wbmc=',
      frameId: 'strip-3',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/PNG/i);
  });

  it('rejects invalid frameId with 400', async () => {
    const res = await request(app).post('/api/prints').send({
      imageDataUrl: VALID_PNG_DATA_URL,
      frameId: 'nonexistent-frame',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/frameId/i);
  });

  it('rejects invalid UUID / path traversal with 400', async () => {
    const res = await request(app).get('/api/prints/not-a-valid-uuid');
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown valid UUID', async () => {
    const res = await request(app).get('/api/prints/11111111-1111-4111-8111-111111111111');
    expect(res.status).toBe(404);
  });
});
