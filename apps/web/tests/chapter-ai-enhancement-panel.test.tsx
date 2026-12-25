/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  GroundedTopicReading,
  ReadingDocumentV2,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../../shared/contracts/index.js';
import { ChapterAiEnhancementPanel } from '../src/components/plain-reading/ChapterAiEnhancementPanel';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type {
  ChapterAiEnhancementApiResponse,
  HydratedReadingEnhancementViewModel,
  WebFullBundle,
} from '../src/types/viewModels';

function makePacket(overrides: Partial<ReadingEvidencePacket> = {}): ReadingEvidencePacket {
  return {
    schemaVersion: '1.0.0',
    topic: 'nghe-nghiep',
    topicLabelVi: 'Nghề nghiệp',
    silo: 'nam-phai',
    hourKnown: true,
    palaceName: 'Quan Lộc',
    facts: [
      {
        factId: 'F-DIR-1',
        system: 'tuvi-nam-phai',
        kind: 'direct_star',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        starName: 'Thái Âm',
        brightnessVi: 'Miếu',
        summaryVi: 'Thái Âm (Miếu) cư cung Quan Lộc tại Thìn.',
      },
    ],
    matchedRules: [
      {
        ruleId: 'TB-II.8.4',
        system: 'tuvi-nam-phai',
        section: 'II.8.4',
        sourceId: 'TB-II.8.4',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên — mục II.8.4',
        palace: 'Quan Lộc',
        term: 'Thái Âm Miếu',
        conditionVi: 'Thái Âm Miếu cư Quan Lộc',
        placementVi: 'Quan Lộc tại Thìn có Thái Âm (Miếu).',
        flipConditionVi: 'Cần xét lại nếu gặp Tuần, Triệt hoặc Hóa Kỵ hội chiếu.',
        meaningVi: 'Công việc thiên về bền bỉ, tích lũy ổn định theo chuyên môn.',
        direction: 'steady',
        status: 'matched',
        factIds: ['F-DIR-1'],
      },
    ],
    blockedOrAbstained: [],
    allowedSourceIds: ['TB-II.8.4', 'ZBZQ-CAREER-01'],
    allowedSourceBySystem: {
      'tuvi-nam-phai': ['TB-II.8.4'],
      'bazi-zbzq': ['ZBZQ-CAREER-01'],
    },
    crossCheck: {
      verdict: 'cung_huong',
      verdictLabelVi: 'Tử Vi và Bát Tự cùng hướng ổn định',
      tuviDirection: 'steady',
      baziDirection: 'steady',
      baziSummaryVi: 'Chính Quan thấu lộ, dụng thần rõ.',
      comparisonSummaryVi: 'Hai hệ thống cùng nghiêng về hướng phát triển vững chắc.',
      practicalShiftVi: 'Ưu tiên xây nền chuyên môn dài hạn.',
      baziSourceId: 'ZBZQ-CAREER-01',
      baziSourceVi: 'Tử Bình Chân Thuyên — Luận Chính Quan',
      flipConditionVi: 'Đổi chiều nếu đại vận xung khắc trụ tháng.',
    },
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      hasMatchedTuViRule: true,
      hasDeterminedBazi: true,
      missingSourceIds: [],
    },
    ...overrides,
  };
}

function makeExcerpts(): SourceExcerpt[] {
  return [
    {
      excerptId: 'EX-TB-II.8.4',
      kind: 'supporting_excerpt',
      system: 'tuvi-nam-phai',
      sourceId: 'TB-II.8.4',
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
      locatorVi: 'Mục II.8.4',
      topic: 'nghe-nghiep',
      excerptVi: 'Thái Âm miếu vượng thủ Quan Lộc chủ thanh danh vững vàng.',
      sanitized: true,
    },
  ];
}

function makeReading(overrides: Partial<GroundedTopicReading> = {}): GroundedTopicReading {
  const packet = overrides.packet ?? makePacket();
  return {
    schemaVersion: '1.0.0',
    topic: packet.topic,
    mode: 'deterministic_fallback',
    verified: true,
    retrieverAdapter: 'local-static',
    modelAdapter: 'deterministic',
    packet,
    draft: {
      topic: packet.topic,
      verdict: 'cung_huong',
      claims: [
        {
          claimId: 'C1',
          system: 'tuvi-nam-phai',
          summaryVi: 'Cung Quan Lộc có nền tảng bền bỉ.',
          explanationVi: 'Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.',
          flipConditionVi: 'Cần xét lại nếu gặp Hóa Kỵ.',
          citedRuleIds: ['TB-II.8.4'],
          citedFactIds: ['F-DIR-1'],
          citedSourceIds: ['TB-II.8.4'],
        },
      ],
      crossCheckSummaryVi: 'Bát Tự cùng hướng ổn định.',
      practicalImplicationVi: 'Nên tập trung tích lũy chiều sâu.',
      supportingExcerptIds: ['EX-TB-II.8.4'],
    },
    supportingExcerpts: makeExcerpts(),
    ...overrides,
  };
}

function makeVerifiedEnhancement(
  overrides: Partial<HydratedReadingEnhancementViewModel> = {},
): HydratedReadingEnhancementViewModel {
  return {
    schemaVersion: '2.0.0',
    topic: 'nghe-nghiep',
    narrativeParagraphVi:
      'Với Thái Âm (Miếu) tại cung Quan Lộc ở Thìn, nhịp phát triển nghề nghiệp nghiêng về sự bền bỉ và rõ lộ trình.',
    practicalImplicationVi:
      'Bạn có lợi thế khi đi sâu vào vai trò cần tính hệ thống, tích lũy uy tín theo từng giai đoạn thay vì đổi hướng đột ngột.',
    crossCheckBridgeVi:
      'Đối chiếu Bát Tự cũng củng cố xu hướng phát triển theo nề nếp và chuyên môn dài hạn.',
    declaredPolarity: 'cung_huong',
    usedHandleIds: ['[[S1]]', '[[P1]]', '[[R1]]'],
    placementVi: 'Quan Lộc tại Thìn có Thái Âm (Miếu).',
    flipConditionVi: 'Cần xét lại nếu gặp Tuần, Triệt hoặc Hóa Kỵ hội chiếu.',
    citedRuleIds: ['TB-II.8.4'],
    citedSourceIds: ['TB-II.8.4', 'ZBZQ-CAREER-01'],
    modelId: 'gemini-2.5-flash',
    cacheStatus: 'miss',
    ...overrides,
  };
}

function makeMinimalBundle(overrides: Partial<WebFullBundle> = {}): WebFullBundle {
  const palaceNames = [
    'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
    'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
  ];
  const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const palacesByBranch = branches.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi,
    stemIndex: idx % 10,
    stemVi: 'Giáp',
    palaceName: palaceNames[idx],
    isMenh: idx === 0,
    isThan: idx === 4,
    tuanTrung: false,
    trietLo: false,
    daiHanStartAge: idx * 10 + 2,
    daiHanEndAge: idx * 10 + 11,
    trangSinhLabel: 'Trường Sinh',
    thaiTueLabel: 'Thái Tuế',
    majorStars: idx === 4
      ? [{ name: 'Thái Âm', brightness: 'Miếu', brightnessCode: 'M', isMajor: true, sihua: null, category: 'major' }]
      : idx === 0
        ? [{ name: 'Thiên Cơ', brightness: 'Vượng', brightnessCode: 'V', isMajor: true, sihua: null, category: 'major' }]
        : [],
    minorStars: [],
    voChinhDieu: idx !== 0 && idx !== 4,
    borrowedMajorStars: [],
    tamKhongTypes: [],
    tuLinhPresent: [],
    luuDongTinh: [],
  }));

  const sheet = {
    silo: 'nam-phai',
    siloLabelVi: 'Nam Phái',
    isInvariantMasked: false,
    menhBranchIndex: 0,
    thanBranchIndex: 4,
    cucNumber: 2,
    cucNameVi: 'Thủy Nhị Cục',
    napAmVi: 'Ốc Thượng Thổ',
    amDuongVi: 'Dương Nam',
    palacesByBranch,
    luuNienSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 21,
      luuNienPalaceBranch: 6,
      tieuHanPalaceBranch: 2,
      activeDaiHanBranch: 2,
      luuNienSihua: [],
    },
  } as unknown as WebFullBundle['activeSheet'];

  return {
    temporal: {
      lunarActive: { lunarYear: 1994, lunarMonth: 4, lunarDay: 8, isLeapMonth: false, effectiveLunarMonth: 4, calendarMode: 'VN_UTC7' },
      pillars: {
        lunarYearPillar: { stemIndex: 0, branchIndex: 10, stemVi: 'Giáp', branchVi: 'Tuất', labelVi: 'Giáp Tuất' },
        baziYearPillar: { stemIndex: 0, branchIndex: 10, stemVi: 'Giáp', branchVi: 'Tuất', labelVi: 'Giáp Tuất' },
        baziMonthPillar: { stemIndex: 5, branchIndex: 5, stemVi: 'Kỷ', branchVi: 'Tỵ', labelVi: 'Kỷ Tỵ' },
        dayPillar: { stemIndex: 0, branchIndex: 4, stemVi: 'Giáp', branchVi: 'Thìn', labelVi: 'Giáp Thìn' },
        hourPillar: { stemIndex: 5, branchIndex: 5, stemVi: 'Kỷ', branchVi: 'Tỵ', labelVi: 'Kỷ Tỵ' },
        lateZiPolicy: 'next-day',
      },
      trueSolarTime: { shichenBranch: 5, shichenBranchVi: 'Tỵ', formattedTime: '09:30' },
    } as unknown as WebFullBundle['temporal'],
    effectiveShichenBranch: 1,
    activeSheet: sheet,
    namPhaiSheet: sheet,
    toanThuSheet: sheet,
    consensusMode: false,
    hasSihuaFork: false,
    forkedStars: [],
    bazi: {
      dayMasterVi: 'Mậu Thổ',
      dayMasterElementVi: 'Thổ',
      strengthVerdictVi: 'Thân trung hòa',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Kim',
      kyThanElementsVi: ['Thổ'],
      pillars: [],
    } as unknown as WebFullBundle['bazi'],
    liuyao: {} as unknown as WebFullBundle['liuyao'],
    domainSections: [],
    allProvenanceChips: [],
    conflicts: [],
    chartSha256: 'abc123',
    solverSha256: 'def456',
    totalKbRulesLoaded: 0,
    totalQuestionsLoaded: 0,
    groundedReadings: {
      'nghe-nghiep': makeReading(),
    },
    readingDocument: {
      schemaVersion: '2.0.0',
      ruleVersion: 'test-v2',
      mode: 'full_6_chapters',
      silo: 'nam-phai',
      targetYear: 2026,
      hero: {
        headlineVi: 'Lá số Thủy Nhị Cục',
        subtitleVi: 'Mệnh Thiên Cơ, Quan Lộc Thái Âm Miếu.',
        keyTakeawaysVi: [
          'Công việc thiên về bền bỉ, tích lũy ổn định.',
          'Bát Tự củng cố hướng phát triển dài hạn.',
        ],
        chartBasisMetaVi: 'Thủy Nhị Cục · Nam Phái',
      },
      chapters: [
        {
          id: 'ban-than',
          titleVi: 'Bản thân & Khí chất',
          topic: 'ban-than',
          hasTuViRules: false,
          hasBaziCrossCheck: false,
          leadParagraphVi: 'Mệnh tại Tý có Thiên Cơ Vượng.',
          practicalImplicationVi: 'Phù hợp việc cần phân tích và tổ chức.',
          provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
          wordCount: 16,
        },
        {
          id: 'nghe',
          titleVi: 'Nghề nghiệp & Định hướng',
          topic: 'nghe-nghiep',
          hasTuViRules: true,
          hasBaziCrossCheck: true,
          leadParagraphVi: 'Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.',
          practicalImplicationVi: 'Nên tập trung tích lũy chiều sâu.',
          provenance: {
            ruleCount: 1,
            rules: [
              {
                ruleId: 'TB-II.8.4',
                section: 'II.8.4',
                sourceId: 'TB-II.8.4',
                sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên — mục II.8.4',
                palace: 'Quan Lộc',
                term: 'Thái Âm Miếu',
                placementVi: 'Quan Lộc tại Thìn có Thái Âm (Miếu).',
                meaningVi: 'Công việc thiên về bền bỉ, tích lũy ổn định theo chuyên môn.',
                flipConditionVi: 'Cần xét lại nếu gặp Tuần, Triệt hoặc Hóa Kỵ hội chiếu.',
                direction: 'steady',
              },
            ],
            supportingExcerpts: makeExcerpts(),
          },
          wordCount: 22,
        },
        {
          id: 'tai-dien',
          titleVi: 'Tài chính & Tài sản',
          topic: 'tai-dien',
          hasTuViRules: false,
          hasBaziCrossCheck: false,
          leadParagraphVi: 'Cung Tài Bạch tại Thân.',
          practicalImplicationVi: 'Giữ kỷ luật dòng tiền.',
          provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
          wordCount: 10,
        },
        {
          id: 'tinh-cam',
          titleVi: 'Tình cảm & Gia đạo',
          topic: 'phu-the',
          hasTuViRules: false,
          hasBaziCrossCheck: false,
          leadParagraphVi: 'Cung Phu Thê tại Tuất.',
          practicalImplicationVi: 'Giao tiếp rõ kỳ vọng chung.',
          provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
          wordCount: 10,
        },
        {
          id: 'tat-ach',
          titleVi: 'Sức khỏe & Khung tham chiếu văn hóa',
          hasTuViRules: false,
          hasBaziCrossCheck: false,
          leadParagraphVi: 'Cung Tật Ách nằm tại chi Mùi trên lá số; đây chỉ là vị trí dữ kiện.',
          practicalImplicationVi: 'Chủ động theo dõi sức khỏe theo khuyến nghị y khoa.',
          culturalScopeNoteVi: 'Đây là khung tham chiếu văn hóa truyền thống; không dùng để chẩn đoán hay xác định bệnh.',
          provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
          wordCount: 20,
        },
        {
          id: 'theo-nam',
          titleVi: 'Vận trình năm 2026',
          topic: 'theo-nam',
          hasTuViRules: false,
          hasBaziCrossCheck: false,
          leadParagraphVi: 'Lưu niên năm Bính Ngọ đi qua cung Ngọ.',
          practicalImplicationVi: 'Giữ nhịp đều qua từng quý.',
          provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
          wordCount: 14,
        },
      ],
      palaceDetailsByBranch: {},
      methodologyFooterVi: 'Đối chiếu từ Tử Vi Đẩu Số Tân Biên và Tứ Trụ Bát Tự độc lập.',
    } satisfies ReadingDocumentV2,
    ...overrides,
  };
}

function makeProfile(): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    fullName: 'Nguyễn Văn Bí Mật',
    hasBirthDate: true,
    hasBirthTime: true,
    year: 1994,
    month: 5,
    day: 18,
    hour: 9,
    minute: 30,
    gender: 'male',
    birthLocation: 'Đà Nẵng',
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ChapterAiEnhancementPanel', () => {
  it('renders nothing (zero DOM footprint) when aiEnhancementAvailable is false, enhanceToken is missing, or packet is missing', () => {
    const reading = makeReading();

    const { container: c1 } = render(
      <ChapterAiEnhancementPanel
        topic="nghe-nghiep"
        reading={reading}
        enhanceToken="tok.sig"
        aiEnhancementAvailable={false}
      />,
    );
    expect(c1.innerHTML).toBe('');

    const { container: c2 } = render(
      <ChapterAiEnhancementPanel
        topic="nghe-nghiep"
        reading={reading}
        enhanceToken={undefined}
        aiEnhancementAvailable={true}
      />,
    );
    expect(c2.innerHTML).toBe('');

    const { container: c3 } = render(
      <ChapterAiEnhancementPanel
        topic="nghe-nghiep"
        reading={undefined}
        enhanceToken="tok.sig"
        aiEnhancementAvailable={true}
      />,
    );
    expect(c3.innerHTML).toBe('');
  });

  it('renders accessible opt-in button with aria-expanded and aria-controls when flag, token, and packet are present', () => {
    render(
      <ChapterAiEnhancementPanel
        topic="nghe-nghiep"
        reading={makeReading()}
        enhanceToken="signed.hmac.token"
        aiEnhancementAvailable={true}
      />,
    );

    const btn = screen.getByRole('button', { name: /Diễn giải sâu bằng AI/i });
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    const controlsId = btn.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    expect(document.getElementById(controlsId!)).not.toBeNull();
    expect(screen.queryByText(/Bản diễn giải AI \(đã kiểm chứng\)/i)).toBeNull();
  });

  it('calls POST /api/expert/reading-agent with Zero-PII payload & enhanceToken (no Turnstile), preserves deterministic DOM intact, and toggles without re-fetching', async () => {
    let resolveFetch!: (res: Response) => void;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    const reading = makeReading();
    render(
      <section>
        <p data-testid="deterministic-prose">Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.</p>
        <ChapterAiEnhancementPanel
          topic="nghe-nghiep"
          reading={reading}
          enhanceToken="v2payload.hmacsig"
          aiEnhancementAvailable={true}
        />
      </section>,
    );

    const btn = screen.getByRole('button', { name: /Diễn giải sâu bằng AI/i });
    btn.focus();
    fireEvent.click(btn);

    expect(btn.getAttribute('aria-busy')).toBe('true');
    const liveStatus = screen.getByRole('status');
    expect(liveStatus.getAttribute('aria-live')).toBe('polite');
    expect(liveStatus.textContent).toMatch(/Đang/i);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/expert/reading-agent');
    expect(init.method).toBe('POST');
    const headers = (init.headers ?? {}) as Record<string, string>;
    expect(headers['X-Turnstile-Token']).toBeUndefined();

    const sentBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(Object.keys(sentBody).sort()).toEqual([
      'enhanceToken',
      'packet',
      'topic',
    ]);
    expect(sentBody.supportingExcerpts).toBeUndefined();
    expect(sentBody.topic).toBe('nghe-nghiep');
    expect(sentBody.enhanceToken).toBe('v2payload.hmacsig');
    expect(JSON.stringify(sentBody)).not.toContain('Nguyễn Văn Bí Mật');
    expect(JSON.stringify(sentBody)).not.toContain('fullName');
    expect(JSON.stringify(sentBody)).not.toContain('birthLocation');

    const apiResponse: ChapterAiEnhancementApiResponse = {
      ok: true,
      topic: 'nghe-nghiep',
      mode: 'verified_model',
      verified: true,
      cacheStatus: 'miss',
      enhancement: makeVerifiedEnhancement(),
    };
    resolveFetch(
      new Response(JSON.stringify(apiResponse), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('Bản diễn giải AI (đã kiểm chứng)')).toBeTruthy();
    });

    // Deterministic prose stays 100% untouched in DOM!
    expect(screen.getByTestId('deterministic-prose').textContent).toBe(
      'Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.',
    );

    const panel = screen.getByTestId('chapter-ai-enhance-panel-nghe-nghiep');
    expect(within(panel).getByText(/Thái Âm \(Miếu\) tại cung Quan Lộc ở Thìn/)).toBeTruthy();
    expect(within(panel).getByText(/vai trò cần tính hệ thống/)).toBeTruthy();
    expect(within(panel).getByText(/Đối chiếu Bát Tự cũng củng cố/)).toBeTruthy();

    // Citation metadata uses collapsible Tier 1 progressive disclosure (<details class="pr-ai-basis-details">)
    const basisDetails = panel.querySelector('details.pr-ai-basis-details') as HTMLDetailsElement | null;
    expect(basisDetails).not.toBeNull();
    expect(basisDetails!.open).toBe(false);
    expect(within(basisDetails!).getByText('Cơ sở kiểm chứng')).toBeTruthy();
    expect(within(basisDetails!).getByText(/Quan Lộc tại Thìn có Thái Âm \(Miếu\)\./)).toBeTruthy();
    expect(within(basisDetails!).getByText(/Cần xét lại nếu gặp Tuần, Triệt hoặc Hóa Kỵ hội chiếu\./)).toBeTruthy();
    expect(within(basisDetails!).getByText(/TB-II\.8\.4/)).toBeTruthy();
    expect(within(basisDetails!).getByText(/ZBZQ-CAREER-01/)).toBeTruthy();

    // Panel renders BELOW the trigger button and does not jump focus or scroll
    expect(btn.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.activeElement).toBe(btn);
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(btn.getAttribute('aria-busy')).toBeNull();

    // Collapse & re-expand cleanly without triggering a second network request
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    expect(screen.getByTestId('deterministic-prose')).toBeTruthy();

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows concise polite status and keeps deterministic prose untouched on deterministic fallback', async () => {
    const fallbackResponse: ChapterAiEnhancementApiResponse = {
      ok: true,
      topic: 'nghe-nghiep',
      mode: 'deterministic_fallback',
      verified: false,
      fallbackReason: 'quota_exceeded',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(fallbackResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    render(
      <section>
        <p data-testid="deterministic-prose">Nội dung chuẩn tất định vẫn còn nguyên.</p>
        <ChapterAiEnhancementPanel
          topic="nghe-nghiep"
          reading={makeReading()}
          enhanceToken="v2payload.hmacsig"
          aiEnhancementAvailable={true}
        />
      </section>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Diễn giải sâu bằng AI/i }));

    await waitFor(() => {
      const status = screen.getByRole('status');
      expect(status.getAttribute('aria-live')).toBe('polite');
      expect(status.textContent).toMatch(/giữ nguyên/i);
    });

    expect(screen.getByTestId('deterministic-prose').textContent).toBe(
      'Nội dung chuẩn tất định vẫn còn nguyên.',
    );
    expect(screen.queryByText('Bản diễn giải AI (đã kiểm chứng)')).toBeNull();
  });

  it('shows concise polite status and keeps deterministic prose untouched on network/server error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Token hết hạn.' } }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    render(
      <section>
        <p data-testid="deterministic-prose">Nội dung chuẩn tất định không bị xóa khi lỗi.</p>
        <ChapterAiEnhancementPanel
          topic="nghe-nghiep"
          reading={makeReading()}
          enhanceToken="expired.token"
          aiEnhancementAvailable={true}
        />
      </section>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Diễn giải sâu bằng AI/i }));

    await waitFor(() => {
      const status = screen.getByRole('status');
      expect(status.getAttribute('aria-live')).toBe('polite');
      expect(status.textContent).toMatch(/giữ nguyên/i);
    });

    expect(screen.getByTestId('deterministic-prose').textContent).toBe(
      'Nội dung chuẩn tất định không bị xóa khi lỗi.',
    );
    expect(screen.queryByText('Bản diễn giải AI (đã kiểm chứng)')).toBeNull();
  });

  it('integrates cleanly in PlainReadingView: hidden when flag off, additive per eligible chapter when flag on, never in tat-ach', async () => {
    const profile = makeProfile();
    const baseBundle = makeMinimalBundle({
      aiEnhancementAvailable: false,
      enhanceToken: undefined,
    });

    const { rerender } = render(
      <PlainReadingView
        profile={profile}
        bundle={baseBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /Diễn giải sâu bằng AI/i })).toBeNull();

    const enabledBundle = makeMinimalBundle({
      aiEnhancementAvailable: true,
      enhanceToken: 'valid.hmac.token',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ok: true,
            topic: 'nghe-nghiep',
            mode: 'verified_model',
            verified: true,
            enhancement: makeVerifiedEnhancement(),
          } satisfies ChapterAiEnhancementApiResponse),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    rerender(
      <PlainReadingView
        profile={profile}
        bundle={enabledBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    const careerSection = screen.getByTestId('continuous-chapter-nghe');
    const healthSection = screen.getByTestId('continuous-chapter-tat-ach');
    expect(within(healthSection).queryByRole('button', { name: /Diễn giải sâu bằng AI/i })).toBeNull();

    const careerBtn = within(careerSection).getByRole('button', { name: /Diễn giải sâu bằng AI/i });
    const deterministicSnapshot = careerSection.textContent ?? '';
    expect(deterministicSnapshot).toContain('Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.');

    fireEvent.click(careerBtn);

    await waitFor(() => {
      expect(within(careerSection).getByText('Bản diễn giải AI (đã kiểm chứng)')).toBeTruthy();
    });

    // Original chapter content & provenance drawer remain intact after AI enhancement renders
    expect(within(careerSection).getByText('Bài đọc tất định gốc về công việc luôn giữ nguyên ở đây.')).toBeTruthy();
    expect(within(careerSection).getByTestId('chapter-provenance-nghe')).toBeTruthy();

    // Switching profile (new enhanceToken) immediately resets panel via key without stale prose flash
    const nextProfileBundle = makeMinimalBundle({
      aiEnhancementAvailable: true,
      enhanceToken: 'next.profile.hmac.token',
    });
    rerender(
      <PlainReadingView
        profile={profile}
        bundle={nextProfileBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    expect(within(careerSection).queryByText('Bản diễn giải AI (đã kiểm chứng)')).toBeNull();
    expect(
      within(careerSection).getByRole('button', { name: /Diễn giải sâu bằng AI/i }).getAttribute('aria-expanded'),
    ).toBe('false');
  });
});
