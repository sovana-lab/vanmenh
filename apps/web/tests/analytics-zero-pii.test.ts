import { afterEach, describe, expect, it } from 'vitest';
import {
  beforeSendAnalyticsEvent,
  classifyAnonymousErrorCode,
  initZeroPiiAnalytics,
  resetAnalyticsSessionForTests,
  sanitizeAnalyticsPath,
  sanitizeAnalyticsUrl,
  trackAnonymousError,
} from '../src/lib/analytics';

describe('Zero-PII Analytics & Anonymous Error Beacon', () => {
  afterEach(() => {
    resetAnalyticsSessionForTests();
    document.querySelectorAll('script[src="/_vercel/insights/script.js"]').forEach((el) => el.remove());
    const win = window as unknown as { va?: unknown; vaq?: unknown };
    delete win.va;
    delete win.vaq;
  });

  it('strips all query parameters, hashes, birth date/time, name, and coordinates from URLs', () => {
    const piiUrls = [
      'https://vanmenh.app/vi/east?y=2006&m=8&d=31&h=1&min=45&name=Nguyen%20Thanh%20The&lat=20.4461&lon=106.3422#step=2&loc=ThaiBinh',
      'https://vanmenh.app/vi/east/tu-vi/chart-1996-05-15?gender=male&birth=1996-05-15T14:30',
      'https://vanmenh.app/app/?name=Secret+User&y=1990',
    ];

    for (const url of piiUrls) {
      const sanitized = sanitizeAnalyticsUrl(url);
      expect(sanitized).toBe('https://vanmenh.app/vi/east');
      expect(sanitized).not.toContain('?');
      expect(sanitized).not.toContain('#');
      expect(sanitized).not.toMatch(/2006|1996|1990|Nguyen|Secret|20\.4461|106\.3422/i);
    }

    expect(
      sanitizeAnalyticsUrl('https://vanmenh.app/en/west/natal?dob=1995-03-21&lat=40.71&lon=-74.00#secret'),
    ).toBe('https://vanmenh.app/en/west');
    expect(sanitizeAnalyticsUrl('https://vanmenh.app/agents?token=abc123#frag')).toBe(
      'https://vanmenh.app/agents',
    );
    expect(sanitizeAnalyticsUrl('https://vanmenh.app/unknown-user-slug?name=Alice')).toBe(
      'https://vanmenh.app/',
    );
    expect(sanitizeAnalyticsPath('/vi/east/khao-gio?y=1988#name=Bob')).toBe('/vi/east');
  });

  it('beforeSendAnalyticsEvent enforces Zero-PII URLs on pageview and event payloads', () => {
    const pv = beforeSendAnalyticsEvent({
      type: 'pageview',
      url: 'https://vanmenh.app/vi/east?name=Tran+Van+A&y=1992&m=11&d=4&h=9&loc=Ha+Noi',
    });
    expect(pv).toEqual({
      type: 'pageview',
      url: 'https://vanmenh.app/vi/east',
    });
  });

  it('classifies errors into anonymous non-PII error codes without leaking messages or stacks', () => {
    const piiTypeErr = new TypeError('Failed to fetch chart for Nguyen Van A 1990-01-01');
    expect(classifyAnonymousErrorCode(piiTypeErr)).toBe('NETWORK_ERROR');

    const chunkErr = new Error('Failed to fetch dynamically imported module: /assets/chunk.js?user=123');
    expect(classifyAnonymousErrorCode(chunkErr)).toBe('CHUNK_PRELOAD_ERROR');

    const abortErr = new DOMException('Aborted for 1999-09-09', 'AbortError');
    expect(classifyAnonymousErrorCode(abortErr)).toBe('TIMEOUT_ERROR');

    const genericErr = new Error('Sensitive birth input 2006-08-31 01:45');
    expect(classifyAnonymousErrorCode(genericErr)).toBe('RUNTIME_ERROR');
    expect(classifyAnonymousErrorCode('raw string PII')).toBe('RUNTIME_ERROR');
  });

  it('initializes Vercel Web Analytics queue with beforeSend and emits sanitized anonymous error beacons', () => {
    const cleanup = initZeroPiiAnalytics({ forceEnable: true });
    const win = window as unknown as { vaq?: unknown[][] };
    expect(Array.isArray(win.vaq)).toBe(true);
    expect(win.vaq?.[0]?.[0]).toBe('beforeSend');
    expect(typeof win.vaq?.[0]?.[1]).toBe('function');

    const script = document.querySelector('script[src="/_vercel/insights/script.js"]');
    expect(script).not.toBeNull();

    trackAnonymousError('NETWORK_ERROR', '/vi/east?name=Le+Thi+B&y=1998');
    trackAnonymousError('invalid-pii-code:1998-01-01', '/en/west/synastry?a=1990&b=1991');

    expect(win.vaq?.[1]).toEqual([
      'event',
      { name: 'app_error', data: { code: 'NETWORK_ERROR', route: '/vi/east' } },
    ]);
    expect(win.vaq?.[2]).toEqual([
      'event',
      { name: 'app_error', data: { code: 'RUNTIME_ERROR', route: '/en/west' } },
    ]);

    cleanup();
  });
});
