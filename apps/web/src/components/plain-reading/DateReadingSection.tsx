import { useMemo } from 'react';
import { BookOpen, Compass, Layers } from 'lucide-react';
import type { ReadingDocumentV2 } from '../../../../../shared/contracts/index.js';
import type { WebFullBundle } from '../../types/viewModels';
import { emitTienSinhMood } from '../companion/tienSinhBus';
import {
  ReadingAudioPlayer,
  buildDateReadingSpeechText,
} from './ReadingAudioPlayer';
import {
  COLUMN_CLASS,
  EYEBROW_CLASS,
  TanBienBirthContextBlock,
  buildFallbackDateReading,
  buildFallbackDateSpeechText,
  formatHeroCalendarBasis,
  playPaperTurnSafe,
} from './plainReadingHelpers';

export function DateReadingSection({
  bundle,
  doc,
  activeAudioId,
  onActiveAudioChange,
  audioResetKey,
  onOpenRectification,
  onOpenBaziLiuyao,
}: {
  bundle: WebFullBundle;
  doc?: ReadingDocumentV2;
  activeAudioId: string | null;
  onActiveAudioChange: (id: string | null) => void;
  audioResetKey: string;
  onOpenRectification: () => void;
  onOpenBaziLiuyao: () => void;
}) {
  const dateReading = doc?.dateReading ?? buildFallbackDateReading(bundle);
  const calendarBasis = useMemo(
    () => formatHeroCalendarBasis(bundle.temporal, false),
    [bundle.temporal],
  );
  const dateSpeechText = useMemo(() => {
    if (doc?.dateReading) {
      return buildDateReadingSpeechText(doc);
    }
    return buildFallbackDateSpeechText(dateReading);
  }, [doc, dateReading]);

  return (
    <article data-testid="plain-reading-view" aria-label="Đọc theo ngày sinh" className={COLUMN_CLASS}>
      <header data-testid="date-reading-hero" className="space-y-3">
        <span className={EYEBROW_CLASS}>Khi chưa rõ giờ sinh</span>
        {calendarBasis && (
          <p
            data-testid="plain-hero-calendar-basis"
            className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
          >
            {calendarBasis}
          </p>
        )}
        <h1 className="vm-plain-heading">{dateReading.headlineVi}</h1>
        <p className="vm-plain-prose text-[var(--ink-secondary)]">{dateReading.explanationVi}</p>
      </header>

      <ReadingAudioPlayer
        id="date-reading"
        label="Nghe bài đọc theo ngày sinh"
        text={dateSpeechText}
        variant="bar"
        activeAudioId={activeAudioId}
        onActiveAudioChange={onActiveAudioChange}
        resetKey={audioResetKey}
        testId="reading-audio-date"
      />

      <section data-testid="plain-three-pillars" className="vm-plain-action space-y-2">
        {dateReading.pillars.length > 0 ? (
          <dl className="vm-date-pillar-grid vm-plain-prose m-0">
            {dateReading.pillars.map((pillar) => (
              <div key={pillar.roleVi} className="vm-date-pillar-card">
                <dt className="font-semibold text-[var(--ink-deep)]">
                  {pillar.roleVi}
                </dt>
                <dd className="m-0 text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink-deep)]">{pillar.labelVi}</span>
                  {pillar.napAmVi ? ` · ${pillar.napAmVi}` : ''}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="vm-plain-prose m-0">
            Chưa đủ dữ liệu để đọc cả ba mốc. Bạn có thể kiểm tra lại ngày sinh trong hồ sơ.
          </p>
        )}
        {!dateReading.explanationVi.includes('12 giờ làm mốc tính tham khảo') && (
          <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-muted)]">
            Giờ sinh chưa được xác nhận nên 3 trụ trên dùng 12 giờ làm mốc tính tham khảo; nếu sinh
            sát thời điểm chuyển tiết khí hoặc gần 23 giờ, trụ tháng hoặc trụ ngày có thể khác.
          </p>
        )}
      </section>

      {(dateReading.dayOnlyBaziNotesVi.length > 0 || dateReading.dieuHauNoteVi) && (
        <section
          data-testid="date-only-bazi-observations"
          className="vm-bazi-crosscheck-card"
        >
          <h2 className="m-0 font-display text-base font-bold leading-[1.38] text-[var(--ink-deep)]">
            Quan sát Bát Tự từ 3 trụ đã biết
          </h2>
          {dateReading.dayOnlyBaziNotesVi.length > 0 && (
            <ul className="m-0 list-disc space-y-2 pl-5">
              {dateReading.dayOnlyBaziNotesVi.map((note, idx) => (
                <li key={`day-bazi-${idx}`} className="vm-plain-prose text-[var(--ink-secondary)]">
                  {note}
                </li>
              ))}
            </ul>
          )}
          {dateReading.dieuHauNoteVi &&
            !dateReading.dayOnlyBaziNotesVi.some((n) =>
              n.includes(dateReading.dieuHauNoteVi!),
            ) && (
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-deep)]">
                Cân bằng khí hậu ngũ hành:{' '}
              </span>
              {dateReading.dieuHauNoteVi}
            </p>
          )}
          {dateReading.dayMasterVi && (
            <details className="vm-provenance-drawer">
              <summary className="vm-plain-link">
                <BookOpen size={15} aria-hidden="true" className="shrink-0" />
                <span>Cơ sở học thuật Bát Tự (3 trụ)</span>
              </summary>
              <div className="space-y-1 pt-2 pb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                <p className="m-0">
                  <strong className="text-[var(--ink-deep)]">Nhật Chủ:</strong> {dateReading.dayMasterVi}
                </p>
                <p className="m-0 text-[var(--ink-muted)]">
                  Nguồn tham chiếu: Tử Bình Chân Thuyên · Cùng Thông Bảo Giám (chế độ 3 trụ chưa khóa giờ).
                </p>
              </div>
            </details>
          )}
        </section>
      )}

      {dateReading.tanBienBirthContext && (
        <TanBienBirthContextBlock
          context={dateReading.tanBienBirthContext}
          testId="date-only-tan-bien-context"
        />
      )}

      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        {dateReading.hourRectificationHintVi}
      </p>

      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={onOpenRectification} className="vm-plain-link min-h-[44px] min-w-[44px]">
          <Compass size={17} aria-hidden="true" />
          <span>Đối chiếu giờ sinh</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playPaperTurnSafe();
            emitTienSinhMood(
              'explaining',
              'Đối chiếu thêm Bát Tự 3 trụ từ ngày sinh để xem ngũ hành cân bằng.',
              6000,
            );
            onOpenBaziLiuyao();
          }}
          className="vm-plain-link"
        >
          <Layers size={16} aria-hidden="true" />
          <span>Xem Bát Tự theo ngày sinh</span>
        </button>
      </div>

      {doc?.methodologyFooterVi && (
        <footer
          data-testid="plain-methodology-footer"
          className="border-t border-[var(--border-fine)] pt-4 text-[13px] leading-relaxed text-[var(--ink-muted)]"
        >
          {doc.methodologyFooterVi}
        </footer>
      )}
    </article>
  );
}
