import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  compressChartImage,
  resolveScannedBirthProfile,
  scanChartImage,
  type ChartScanResult,
} from '../lib/chartScannerClient';

const TINY_JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

function mockCanvasAndBitmap(opts: {
  width: number;
  height: number;
  primaryBase64?: string;
  fallbackBase64?: string;
}) {
  const close = vi.fn();
  const drawImage = vi.fn();
  const fillRect = vi.fn();
  const toDataURL = vi.fn((_mime: string, quality: number) => {
    const b64 =
      quality < 0.75
        ? (opts.fallbackBase64 ?? TINY_JPEG_B64)
        : (opts.primaryBase64 ?? TINY_JPEG_B64);
    return `data:image/jpeg;base64,${b64}`;
  });

  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: opts.width, height: opts.height, close }),
  );

  const origCreateElement = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
    if (tagName.toLowerCase() === 'canvas') {
      return {
        width: 0,
        height: 0,
        getContext: () => ({ fillStyle: '', fillRect, drawImage }),
        toDataURL,
      } as unknown as HTMLCanvasElement;
    }
    return origCreateElement(tagName);
  }) as typeof document.createElement);

  return { close, drawImage, fillRect, toDataURL };
}

describe('chartScannerClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('compressChartImage', () => {
    it('rejects non-image files with a clear Vietnamese message', async () => {
      const pdf = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
      await expect(compressChartImage(pdf)).rejects.toThrow(/ảnh hợp lệ/i);
    });

    it('resizes oversized images to <= 1280px preserving aspect ratio', async () => {
      const { toDataURL, close } = mockCanvasAndBitmap({ width: 2560, height: 1920 });
      const imgFile = new File(['abc'], 'chart.png', { type: 'image/png' });
      const res = await compressChartImage(imgFile);

      expect(res.mimeType).toBe('image/jpeg');
      expect(res.width).toBe(1280);
      expect(res.height).toBe(960);
      expect(res.imageBase64).toBe(TINY_JPEG_B64);
      expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.82);
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('retries compression at quality 0.70 when JPEG exceeds 650 KB', async () => {
      const hugeB64 = 'A'.repeat(920_000); // ~690 KB decoded
      const { toDataURL } = mockCanvasAndBitmap({
        width: 1200,
        height: 1600,
        primaryBase64: hugeB64,
        fallbackBase64: TINY_JPEG_B64,
      });
      const imgFile = new File(['abc'], 'big.jpg', { type: 'image/jpeg' });
      const res = await compressChartImage(imgFile);

      expect(toDataURL).toHaveBeenNthCalledWith(1, 'image/jpeg', 0.82);
      expect(toDataURL).toHaveBeenNthCalledWith(2, 'image/jpeg', 0.7);
      expect(res.approxBytes).toBeLessThan(650 * 1024);
    });
  });

  describe('scanChartImage', () => {
    it('posts compressed base64 to worker /ai/scan-chart and returns typed result', async () => {
      mockCanvasAndBitmap({ width: 800, height: 1000 });
      const expected: ChartScanResult = {
        ok: true,
        mode: 'full_birth_data',
        confidence: 'high',
        provider: 'gemini-2.5-flash',
        birthData: {
          calendarMode: 'solar',
          year: 1997,
          month: 3,
          day: 21,
          hour: 8,
          minute: 15,
          gender: 'male',
          hourCertaintyMode: 'EXACT',
        },
        warnings: [],
      };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(expected));
      vi.stubGlobal('fetch', fetchMock);

      const file = new File(['x'], 'la-so.webp', { type: 'image/webp' });
      const result = await scanChartImage(file);

      expect(result).toEqual(expected);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url.endsWith('/ai/scan-chart')).toBe(true);
      expect(init.method).toBe('POST');
      const sent = JSON.parse(String(init.body)) as { imageBase64: string; mimeType: string };
      expect(sent.imageBase64).toBe(TINY_JPEG_B64);
      expect(sent.mimeType).toBe('image/jpeg');
    });

    it('surfaces clear Vietnamese error on HTTP 413', async () => {
      mockCanvasAndBitmap({ width: 800, height: 1000 });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: false }), { status: 413 })),
      );
      const file = new File(['x'], 'la-so.png', { type: 'image/png' });
      await expect(scanChartImage(file)).rejects.toThrow(/quá lớn/i);
    });
  });

  describe('resolveScannedBirthProfile', () => {
    it('returns Solar birth profile directly without calling /api/calendar/convert', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);

      const scan: ChartScanResult = {
        ok: true,
        mode: 'full_birth_data',
        confidence: 'high',
        birthData: {
          fullName: 'Khách Mẫu',
          gender: 'female',
          calendarMode: 'solar',
          year: 1999,
          month: 11,
          day: 5,
          hour: 6,
          minute: 20,
          hourCertaintyMode: 'EXACT',
        },
        warnings: [],
      };
      const resolved = await resolveScannedBirthProfile(scan);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(resolved).toMatchObject({
        calendarMode: 'solar',
        year: 1999,
        month: 11,
        day: 5,
        hour: 6,
        minute: 20,
        gender: 'female',
        fullName: 'Khách Mẫu',
        isLeapMonth: false,
        birthTimeMode: 'EXACT',
      });
    });

    it('converts Lunar-only birth data to Solar via /api/calendar/convert and maps Shichen', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        Response.json({
          solar: { year: 1995, month: 9, day: 9, isoDate: '1995-09-09' },
          lunar: { lunarYear: 1995, lunarMonth: 8, lunarDay: 15, isLeapMonth: false },
          leapInfo: { hasLeap: false, leapMonth: null },
          monthDays: 30,
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const scan: ChartScanResult = {
        ok: true,
        mode: 'full_birth_data',
        confidence: 'medium',
        birthData: {
          gender: 'male',
          calendarMode: 'lunar',
          year: 1995,
          month: 8,
          day: 15,
          shichenBranch: 6,
          hourCertaintyMode: 'SHICHEN',
        },
        warnings: [],
      };
      const resolved = await resolveScannedBirthProfile(scan);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/calendar/convert');
      expect(JSON.parse(String(init.body))).toMatchObject({
        mode: 'lunar-to-solar',
        year: 1995,
        month: 8,
        day: 15,
      });
      expect(resolved).toMatchObject({
        calendarMode: 'solar',
        year: 1995,
        month: 9,
        day: 9,
        hour: 12,
        minute: 0,
        birthTimeMode: 'SHICHEN',
        isLeapMonth: false,
      });
    });

    it('preserves Lunar date and warning when /api/calendar/convert fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
      const scan: ChartScanResult = {
        ok: true,
        mode: 'full_birth_data',
        confidence: 'medium',
        birthData: {
          calendarMode: 'lunar',
          year: 1995,
          month: 8,
          day: 15,
          hourCertaintyMode: 'UNKNOWN',
        },
        warnings: [],
      };
      const resolved = await resolveScannedBirthProfile(scan);
      expect(resolved.calendarMode).toBe('lunar');
      expect(resolved.year).toBe(1995);
      expect(resolved.month).toBe(8);
      expect(resolved.day).toBe(15);
      expect(resolved.birthTimeMode).toBe('UNKNOWN');
      expect(resolved.warnings.some((w) => w.includes('Âm lịch'))).toBe(true);
    });
  });
});
