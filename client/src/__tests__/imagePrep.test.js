import { describe, expect, test, vi } from 'vitest';
import { prepareImage } from '../lib/imagePrep';

// jsdom has no canvas / image decoding, so the browser APIs are stubbed: what is verified is the sizing and naming logic.
describe('prepareImage', () => {
  test('shrinks a large photo to at most 2400px on the long side and returns a .jpg File', async () => {
    const realCreate = document.createElement.bind(document);
    globalThis.createImageBitmap = vi.fn().mockResolvedValue({ width: 6000, height: 4000, close: vi.fn() });
    const canvas = { getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn(), set fillStyle(v) {} }), toBlob: (cb) => cb(new Blob(['x'], { type: 'image/jpeg' })) };
    vi.spyOn(document, 'createElement').mockImplementation((tag) => (tag === 'canvas' ? canvas : realCreate(tag)));
    const out = await prepareImage(new File(['x'], 'IMG_0001.HEIC', { type: 'image/heic' }));
    expect(canvas.width).toBe(2400);
    expect(canvas.height).toBe(1600);
    expect(out.name).toBe('IMG_0001.jpg');
    expect(out.type).toBe('image/jpeg');
    vi.restoreAllMocks();
  });
});
