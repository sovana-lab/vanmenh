import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MethodologyPage } from '../src/components/MethodologyPage';
import {
  Step2Rectification,
  type ExtendedRectificationViewModel,
} from '../src/components/Step2Rectification';
import { createMockRectification } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

function mountElement(ui: React.ReactElement): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  mountedContainer = container;
  mountedRoot = createRoot(container);
  act(() => {
    mountedRoot!.render(ui);
  });
  return container;
}

afterEach(() => {
  if (mountedRoot) {
    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
  }
  if (mountedContainer) {
    mountedContainer.remove();
    mountedContainer = null;
  }
  vi.restoreAllMocks();
});

describe('MethodologyPage & Upgraded Step2Rectification UI', () => {
  it('renders all 4 verifiable academic methodology sections cleanly', () => {
    const onClose = vi.fn();
    const container = mountElement(<MethodologyPage onClose={onClose} />);
    const text = container.textContent ?? '';

    expect(text).toContain('Phương pháp luận & Kiểm chứng Học thuật');

    // Section 1: Sovana GeoTime / Astronomy
    expect(container.querySelector('[data-testid="methodology-section-astronomy-calendar"]')).not.toBeNull();
    expect(text).toContain('Sovana GeoTime');
    expect(text).toContain('Giờ Đồng Hồ vs Giờ Mặt Trời thật');
    expect(text).toContain('JPL DE440s');

    // Section 2: sovana-east
    expect(container.querySelector('[data-testid="methodology-section-bazi-quantitative"]')).not.toBeNull();
    expect(text).toContain('sovana-east');
    expect(text).toContain('Đắc Lệnh');
    expect(text).toContain('Đắc Địa');
    expect(text).toContain('46%–54%');

    // Section 3: Zero-Fake-Citation
    expect(container.querySelector('[data-testid="methodology-section-zero-fake-citation"]')).not.toBeNull();
    expect(text).toContain('Zero-Fake-Citation');
    expect(text).toContain('Đã kiểm chứng cổ thư');
    expect(text).toContain('Tổng hợp kỹ thuật');

    // Section 4: Dynamic 12-chart rectification
    expect(container.querySelector('[data-testid="methodology-section-dynamic-rectification"]')).not.toBeNull();
    expect(text).toContain('Khảo Giờ Sinh Động 12 Lá Số');
    expect(text).toContain('Loại bỏ 100% câu hỏi nhịp sinh học');

    // Section 5: Empirical Benchmark Scoreboard (172 cases)
    const scoreboard = container.querySelector('[data-testid="methodology-benchmark-scoreboard"]');
    expect(scoreboard).not.toBeNull();
    const scoreboardText = scoreboard?.textContent ?? '';
    expect(scoreboardText).toContain('Bảng Điểm Kiểm Định Thực Nghiệm (172 Ca Cổ Thư & Thực Tế)');
    expect(scoreboardText).toContain('Sovana v0.7.0');

    // Bazi 116-case benchmark card
    const baziCard = container.querySelector('[data-testid="benchmark-card-bazi"]');
    expect(baziCard).not.toBeNull();
    expect(baziCard?.textContent).toContain('94.23% (49/52)');
    expect(baziCard?.textContent).toContain('Tòng Nhi 100% (11/11)');
    expect(baziCard?.textContent).toContain('93.41% không đảo chiều (85/91)');
    expect(baziCard?.textContent).toContain('85.71% khớp chính xác (78/91)');
    expect(baziCard?.textContent).toContain('4400..5400 bps');

    // Rectification 56-case benchmark card
    const rectCard = container.querySelector('[data-testid="benchmark-card-rectification"]');
    expect(rectCard).not.toBeNull();
    expect(rectCard?.textContent).toContain('100% (56/56)');
    expect(rectCard?.textContent).toContain('3.30 câu hỏi');
    expect(rectCard?.textContent).toContain('0% câu hỏi nhịp sinh học (shichen_in)');

    // KB & Zero-Fake-Citation CI gate card
    const kbCard = container.querySelector('[data-testid="benchmark-card-kb"]');
    expect(kbCard).not.toBeNull();
    expect(kbCard?.textContent).toContain('34 tác phẩm cổ thư');
    expect(kbCard?.textContent).toContain('1,723 quy tắc xác định');
    expect(kbCard?.textContent).toContain('1,069 trích dẫn verified');
    expect(kbCard?.textContent).toContain('40/40 tổ hợp Tứ Hóa Tam Hợp Phái');
    expect(kbCard?.textContent).toContain('120/120 Điều Hậu Cùng Thông Bảo Giám');

    const closeBtn = container.querySelector('button[aria-label*="Đóng"]') as HTMLButtonElement;
    expect(closeBtn).not.toBeNull();
    act(() => {
      closeBtn.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('distinguishes civil vs true-solar timeMode in Step2Rectification HOSPITAL_VERIFIED state', () => {
    const verifiedBase = createMockRectification('HOSPITAL_VERIFIED', 'EXACT_TIME');

    const civilDom = mountElement(
      <Step2Rectification
        rectification={verifiedBase}
        userAge={28}
        birthInputBranch={0}
        hourCertaintyMode="EXACT_TIME"
        timeMode="civil"
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );
    expect(civilDom.textContent).toContain('Giờ Đồng Hồ');
    expect(civilDom.textContent).not.toContain('đã quy đổi theo Giờ Mặt Trời thật');

    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
    mountedContainer!.remove();
    mountedContainer = null;

    const solarDom = mountElement(
      <Step2Rectification
        rectification={verifiedBase}
        userAge={28}
        birthInputBranch={0}
        hourCertaintyMode="EXACT_TIME"
        timeMode="true-solar"
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );
    expect(solarDom.textContent).toContain('Giờ Mặt Trời thật');
    expect(solarDom.textContent).not.toContain('Giờ Đồng Hồ');
  });

  it('keeps the evidence hidden until the result, then explains why a decision is uncertain', () => {
    const base = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    const upgraded: ExtendedRectificationViewModel = {
      ...base,
      askedCount: 3,
      top1ToTop2Ratio: 1.22,
      isInconclusive: true,
      nextQuestion: {
        id: 'PS_01',
        category: 'PERSONALITY_SHADOW',
        categoryLabelVi: 'Tính cách & Điểm yếu cốt lõi',
        promptVi: 'Khi chịu áp lực lớn kéo dài, phản xạ tự nhiên của bạn nghiêng về hướng nào?',
        options: [
          { id: 'A', labelVi: 'Thu mình phân tích kỹ lưỡng rồi mới quyết' },
          { id: 'B', labelVi: 'Hành động dứt khoát ngay để phá thế bế tắc' },
        ],
      },
      evidenceTrace: [
        {
          questionId: 'KO_01',
          answerLabelVi: 'Ít chia sẻ với gia đình từ nhỏ',
          favoredBranches: ['Tý', 'Dần'],
          disfavoredBranches: ['Ngọ', 'Hợi'],
          reasonVi: 'Cung Phụ Mẫu và Phúc Đức ở giờ Tý/Dần có cách cục tự lập sớm.',
        },
      ],
    };

    const container = mountElement(
      <Step2Rectification
        rectification={upgraded}
        userAge={22}
        birthInputBranch={0}
        hourCertaintyMode="UNKNOWN"
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );

    expect(container.textContent).not.toContain('Tính cách & Điểm yếu cốt lõi');
    expect(container.textContent).not.toContain('Cung Phụ Mẫu');
    const click = (label: string) => {
      const button = Array.from(container.querySelectorAll('button')).find((node) => node.textContent === label);
      act(() => button!.click());
    };
    click('Xem kết quả');
    expect(container.querySelector('[data-testid="rectification-inconclusive-notice"]')).not.toBeNull();
    expect(container.textContent).not.toContain('1,22');
    click('Xem chi tiết đối chiếu');
    const traceDetails = container.querySelector('[data-testid="rectification-evidence-trace"]');
    expect(traceDetails?.textContent).toContain('1,22');
    expect(traceDetails?.textContent).toContain('Cung Phụ Mẫu và Phúc Đức ở giờ Tý/Dần có cách cục tự lập sớm.');
    expect(traceDetails?.textContent).toContain('Tăng điểm: Tý, Dần');
    expect(traceDetails?.textContent).toContain('Giảm điểm: Ngọ, Hợi');
  });
  it('adds and removes up to 3 life-event anchors and notifies parent callback', () => {
    const base = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    base.askedCount = 3;
    const onLifeEventsChange = vi.fn();

    const container = mountElement(
      <Step2Rectification
        rectification={base}
        userAge={30}
        birthInputBranch={0}
        hourCertaintyMode="UNKNOWN"
        onLifeEventsChange={onLifeEventsChange}
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );

    openRefinement(container);
    const details = container.querySelector('[data-testid="rectification-life-events-details"]');
    expect(details).not.toBeNull();
    expect(details?.textContent).toContain(
      'tối đa 3 mốc',
    );

    const yearInput = container.querySelector('[data-testid="life-event-year-input"]') as HTMLInputElement;
    const categorySelect = container.querySelector(
      '[data-testid="life-event-category-select"]',
    ) as HTMLSelectElement;
    const addBtn = container.querySelector('[data-testid="life-event-add-btn"]') as HTMLButtonElement;

    const setNativeValue = (el: HTMLInputElement | HTMLSelectElement, value: string) => {
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      setter?.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    // Add anchor 1: 2019 RELOCATION
    act(() => {
      setNativeValue(yearInput, '2019');
      setNativeValue(categorySelect, 'RELOCATION');
    });
    act(() => {
      addBtn.click();
    });

    // Add anchor 2: 2021 FINANCE_LOSS
    act(() => {
      setNativeValue(yearInput, '2021');
      setNativeValue(categorySelect, 'FINANCE_LOSS');
    });
    act(() => {
      addBtn.click();
    });

    // Add anchor 3: 2023 HEALTH_ACCIDENT
    act(() => {
      setNativeValue(yearInput, '2023');
      setNativeValue(categorySelect, 'HEALTH_ACCIDENT');
    });
    act(() => {
      addBtn.click();
    });

    expect(container.querySelectorAll('[data-testid="life-event-item"]')).toHaveLength(3);
    expect(addBtn.disabled).toBe(true);
    expect(onLifeEventsChange).toHaveBeenLastCalledWith([
      { year: 2019, category: 'RELOCATION' },
      { year: 2021, category: 'FINANCE_LOSS' },
      { year: 2023, category: 'HEALTH_ACCIDENT' },
    ]);

    // Remove the second anchor (2021 FINANCE_LOSS)
    const removeButtons = container.querySelectorAll('[data-testid="life-event-remove-btn"]');
    act(() => {
      (removeButtons[1] as HTMLButtonElement).click();
    });

    expect(container.querySelectorAll('[data-testid="life-event-item"]')).toHaveLength(2);
    act(() => setNativeValue(yearInput, '2023'));
    expect(addBtn.disabled).toBe(true); // Duplicate event.
    act(() => setNativeValue(yearInput, '1900'));
    expect(addBtn.disabled).toBe(true); // Before birth.
    act(() => setNativeValue(yearInput, '2022'));
    expect(addBtn.disabled).toBe(false);
    expect(onLifeEventsChange).toHaveBeenLastCalledWith([
      { year: 2019, category: 'RELOCATION' },
      { year: 2023, category: 'HEALTH_ACCIDENT' },
    ]);
  });

  it.each(['A', 'B', 'UNSURE'])('keeps portraits blind and submits %s with its challenge id', (choice) => {
    const base = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    base.askedCount = 3;
    const onHeadToHeadChoice = vi.fn();

    const withHeadToHead: ExtendedRectificationViewModel = {
      ...base,
      headToHeadChallenge: {
        id: 'H2H_01',
        promptVi: 'Hai chân dung dưới đây tương ứng 2 khung giờ dẫn đầu. Chân dung nào giống bạn hơn?',
        optionA: {
          label: 'A',
          strengthsVi: ['Tư duy hệ thống sắc bén, tự lập sớm'],
          shadowWeaknessesVi: ['Dễ cô độc khi chịu áp lực tài chính kéo dài'],
          lifeContextVi: 'Ít nhờ cậy gia đình gốc, thể chất dễ mất ngủ',
        },
        optionB: {
          label: 'B',
          strengthsVi: ['Giao tiếp linh hoạt, xoay chuyển tình thế nhanh'],
          shadowWeaknessesVi: ['Hay ôm đồm quá sức dẫn tới phân tán mục tiêu'],
          lifeContextVi: 'Gắn bó họ hàng, hệ tiêu hóa nhạy cảm khi căng thẳng',
        },
      },
    };

    const container = mountElement(
      <Step2Rectification
        rectification={withHeadToHead}
        userAge={28}
        birthInputBranch={0}
        hourCertaintyMode="UNKNOWN"
        onHeadToHeadChoice={onHeadToHeadChoice}
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );

    openRefinement(container);
    const h2h = container.querySelector('[data-testid="rectification-head-to-head"]');
    expect(h2h).not.toBeNull();

    const cardA = container.querySelector('[data-testid="head-to-head-card-A"]');
    const cardB = container.querySelector('[data-testid="head-to-head-card-B"]');
    expect(cardA?.textContent).toContain('Chân dung A');
    expect(cardA?.textContent).toContain('Tư duy hệ thống sắc bén');
    expect(cardA?.textContent).not.toContain('chí mạng');
    expect(cardA?.textContent).toContain('Ít nhờ cậy gia đình gốc');
    expect(cardA?.textContent).toContain('Dễ cô độc khi chịu áp lực tài chính kéo dài');

    expect(cardB?.textContent).toContain('Chân dung B');
    expect(cardB?.textContent).toContain('Hay ôm đồm quá sức dẫn tới phân tán mục tiêu');

    // Zero branch/hour leakage inside the Blind A/B comparison block
    const h2hText = h2h?.textContent ?? '';
    for (const leakedToken of ['Giờ Tý', 'Giờ Sửu', 'Giờ Dần', 'Giờ Mão', '23:00', '01:00']) {
      expect(h2hText).not.toContain(leakedToken);
    }

    const button = container.querySelector(`[data-testid="head-to-head-choose-${choice}"]`) as HTMLButtonElement;
    act(() => button.click());
    expect(onHeadToHeadChoice).toHaveBeenCalledOnce();
    expect(onHeadToHeadChoice).toHaveBeenCalledWith(choice, 'H2H_01');
  });
});

function openRefinement(container: HTMLDivElement) {
  const button = Array.from(container.querySelectorAll('button')).find((node) => node.textContent === 'Đối chiếu thêm');
  act(() => button!.click());
}
