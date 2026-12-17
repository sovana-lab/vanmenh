import { describe, expect, it } from 'vitest';
import { findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import {
  isBlockedResourceId,
  listStaticResources,
  readCuratedResource,
} from '../../api/_lib/mcp/resources.js';

describe('Task 2: Static Curated vanmenh:// Resources & Security Blocklist', () => {
  it('resolves valid curated vanmenh://excerpts/{id} entries with verified classical metadata and zero PII', () => {
    const validExcerptUris = [
      'vanmenh://excerpts/EX-TB-II.14.1',
      'vanmenh://excerpts/EX-TB-II.4.1.2',
      'vanmenh://excerpts/EX-ZBZQ-LUAN-TAI',
      'vanmenh://excerpts/EX-CTBG-DIEU-HAU',
    ];

    for (const uri of validExcerptUris) {
      const res = readCuratedResource(uri);
      expect(res.ok, `expected ${uri} to resolve`).toBe(true);
      if (!res.ok) continue;
      expect(res.contents).toHaveLength(1);
      expect(res.contents[0]!.uri).toBe(uri);
      expect(res.contents[0]!.mimeType).toBe('application/json');

      const parsed = JSON.parse(res.contents[0]!.text) as Record<string, unknown>;
      expect(parsed.kind).toBe('excerpt');
      expect(parsed.verified).toBe(true);
      expect(typeof parsed.sourceLabelVi).toBe('string');
      expect(typeof parsed.locatorVi).toBe('string');
      expect(typeof parsed.excerptVi).toBe('string');
      expect((parsed.excerptVi as string).length).toBeGreaterThan(20);
      expect(findForbiddenPiiKeys(parsed)).toEqual([]);
    }
  });

  it('resolves valid curated vanmenh://rules/{id} entries from clean catalogs with zero PII', () => {
    const validRuleUris = [
      'vanmenh://rules/II.8.17',
      'vanmenh://rules/TB-II.4.1.2',
      'vanmenh://rules/TB01',
      'vanmenh://rules/TB-II.14.1',
    ];

    for (const uri of validRuleUris) {
      const res = readCuratedResource(uri);
      expect(res.ok, `expected ${uri} to resolve`).toBe(true);
      if (!res.ok) continue;
      expect(res.contents[0]!.mimeType).toBe('application/json');
      const parsed = JSON.parse(res.contents[0]!.text) as Record<string, unknown>;
      expect(parsed.kind).toBe('rule');
      expect(parsed.verified).toBe(true);
      expect(typeof parsed.sourceLabelVi).toBe('string');
      expect(typeof parsed.locatorVi).toBe('string');
      expect(typeof parsed.textVi).toBe('string');
      expect((parsed.textVi as string).length).toBeGreaterThan(10);
      expect(findForbiddenPiiKeys(parsed)).toEqual([]);
    }
  });

  it('hard-blocks medical II.11.*, II.13.3.46, missing III.3.2.16-18, II.7.31, and raw VM-* KB entries', () => {
    const forbiddenUris = [
      'vanmenh://rules/II.11.2',
      'vanmenh://rules/TB-II.11.2',
      'vanmenh://rules/II.11',
      'vanmenh://excerpts/EX-TB-II.11.2',
      'vanmenh://rules/II.13.3.46',
      'vanmenh://rules/TB-II.13.3.46',
      'vanmenh://rules/III.3.2.16',
      'vanmenh://rules/III.3.2.17',
      'vanmenh://rules/III.3.2.18',
      'vanmenh://rules/TB-III.3.2.16',
      'vanmenh://excerpts/EX-TB-III.3.2.18',
      'vanmenh://rules/II.7.31',
      'vanmenh://rules/VM-CT-001',
      'vanmenh://rules/VM-PT-010',
      'vanmenh://rules/VM-CC-003',
      'vanmenh://rules/KBR-CT-001',
      'vanmenh://excerpts/VM-CT-001',
    ];

    for (const uri of forbiddenUris) {
      const res = readCuratedResource(uri);
      expect(res.ok, `expected ${uri} to be blocked`).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('FORBIDDEN_RESOURCE');
        expect(res.rpcCode).toBe(-32602);
      }
    }

    expect(isBlockedResourceId('II.11.2')).toBe(true);
    expect(isBlockedResourceId('II.13.3.46')).toBe(true);
    expect(isBlockedResourceId('III.3.2.17')).toBe(true);
    expect(isBlockedResourceId('VM-CT-001')).toBe(true);
    expect(isBlockedResourceId('TB-II.14.1')).toBe(false);
  });

  it('rejects URIs with query params, fragments, path traversal, or birth-date segments', () => {
    const invalidUris = [
      'vanmenh://excerpts/EX-TB-II.14.1?date=1990-06-15',
      'vanmenh://rules/TB01?foo=bar',
      'vanmenh://excerpts/EX-TB-II.14.1#frag',
      'vanmenh://rules/../kb/vanmenh_rules.json',
      'vanmenh://rules/1990-06-15',
      'vanmenh://rules/2100-01-01',
      'vanmenh://excerpts/1994-04-18',
      'vanmenh://chart/1994-04-18',
      'https://vanmenh-tuvi.vercel.app/api/mcp',
      'vanmenh://rules/',
    ];

    for (const uri of invalidUris) {
      const res = readCuratedResource(uri);
      expect(res.ok, `expected ${uri} to be rejected`).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('INVALID_URI');
      }
    }

    const notFound = readCuratedResource('vanmenh://rules/NON_EXISTENT_ID_999');
    expect(notFound.ok).toBe(false);
    if (!notFound.ok) {
      expect(notFound.code).toBe('NOT_FOUND');
    }
  });

  it('lists static resources cleanly with zero blocked IDs, zero VM-* IDs, and zero PII', () => {
    const listed = listStaticResources();
    expect(listed.length).toBeGreaterThan(20);
    for (const entry of listed) {
      expect(entry.uri).toMatch(/^vanmenh:\/\/(?:excerpts|rules)\/[A-Za-z0-9._-]+$/);
      expect(entry.mimeType).toBe('application/json');
      const id = entry.uri.split('/').pop()!;
      expect(isBlockedResourceId(id), `listed URI must not be blocked: ${entry.uri}`).toBe(false);
      expect(entry.uri).not.toMatch(/VM-|KBR-|II\.11|II\.13\.3\.46|III\.3\.2\.1[678]/i);
    }
  });
});
