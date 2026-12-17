import { tierFromScore } from '../../lib/classicalPulseLabels';
import type { WebExpertChapter, WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';

const TOPICS = ['Mệnh', 'Quan Lộc', 'Tài Bạch', 'Phu Thê', 'Tật Ách'] as const;
const CHAPTER_IDS = ['ban-than', 'nghe', 'tai-dien', 'tinh-cam', 'tat-ach', 'theo-nam'] as const;

export function ReadingGuide({
  report,
  bundle,
  chapter,
  plain,
}: {
  report: WebExpertReportViewModel;
  bundle: WebFullBundle;
  chapter: WebExpertChapter;
  plain: boolean;
}) {
  const palaces = bundle.activeSheet.palacesByBranch;
  const doc = bundle.readingDocument;
  const n = chapter.number;
  const docChapter = doc?.chapters.find((c) => c.id === CHAPTER_IDS[n - 1]);

  if (n !== 6) {
    const palace = palaces.find((p) => p.palaceName === TOPICS[n - 1]);
    if (!plain || !palace) return null;
    const palaceDetail = doc?.palaceDetailsByBranch[palace.branchIndex];
    const lead =
      docChapter?.leadParagraphVi ||
      palaceDetail?.summaryVi ||
      chapter.layer1Practical.bottomLineVi;
    const implication = docChapter?.practicalImplicationVi || '';
    const lines = chapter.layer1Practical.paragraphsVi;
    const details = n === 1 ? lines.filter((_, i) => i === 0 || i >= 4) : lines;

    return (
      <section className="space-y-3 text-base leading-relaxed">
        <strong>{lead}</strong>
        {implication && <p>{implication}</p>}
        {n === 1 &&
          palace.majorStars.length === 0 &&
          palace.borrowedMajorStars.length > 0 && (
            <p>
              Cung Mệnh không có chính tinh. Phần này tham khảo sao ở cung đối diện, nên bạn hãy đối
              chiếu với cả cách mình ứng xử khi ra ngoài.
            </p>
          )}
        <details>
          <summary className="cursor-pointer py-3">Căn cứ và lời luận chi tiết</summary>
          {docChapter && docChapter.provenance.rules.length > 0 && (
            <ul className="my-2 list-disc pl-5 space-y-1">
              {docChapter.provenance.rules.map((r) => (
                <li key={r.ruleId}>
                  <strong>{r.term}</strong> ({r.section}, {r.sourceLabelVi}): {r.meaningVi}
                </li>
              ))}
            </ul>
          )}
          {details.map((line, i) => (
            <p key={i} className="my-3">
              {line}
            </p>
          ))}
        </details>
      </section>
    );
  }

  const year = bundle.activeSheet.luuNienSummary;
  const annual =
    year?.targetYear === report.targetYear
      ? palaces.find((p) => p.branchIndex === year.luuNienPalaceBranch)
      : undefined;
  const minor =
    year?.targetYear === report.targetYear
      ? palaces.find((p) => p.branchIndex === year.tieuHanPalaceBranch)
      : undefined;
  const cycles = report.daiHanRoadmap;
  const index = cycles.findIndex((d) => d.isCurrent);
  const active = cycles[index];
  const annualDetail = annual ? doc?.palaceDetailsByBranch[annual.branchIndex] : undefined;

  return (
    <section className="space-y-3 text-base leading-relaxed">
      {active ? (
        <>
          <h4 className="font-bold">
            Năm {report.targetYear} · {report.nominalAge} tuổi âm
          </h4>
          <p>
            Đây là năm thứ {report.targetYear - active.startYear + 1} trong 10 năm của cung{' '}
            {active.palaceName}.
          </p>
          {annual && minor && (
            <p>
              Lưu niên {year?.yearCanChiVi} ở cung {annual.palaceName}, tiểu hạn{' '}
              {minor === annual ? 'cũng ở cung này' : 'ở cung ' + minor.palaceName}.
              {annualDetail?.summaryVi ? ` ${annualDetail.summaryVi}` : ''}
            </p>
          )}
          {cycles.slice(Math.max(0, index - 1), index + 2).map((d) => {
            const palace = palaces.find((p) => p.palaceName === d.palaceName);
            const detail = palace ? doc?.palaceDetailsByBranch[palace.branchIndex] : undefined;
            return (
              <div key={d.index} className={d.isCurrent ? 'border-l-2 border-current pl-3' : ''}>
                <strong>
                  {d.isCurrent
                    ? 'ĐANG ĐI QUA · Theo năm ' + report.targetYear
                    : d.index < active.index
                      ? 'Vận trước'
                      : 'Vận tiếp theo'}{' '}
                  · {d.startYear}–{d.endYear} · {d.palaceName}
                </strong>
                <p>
                  {d.startAge}–{d.endAge} tuổi âm · {d.verdictVi}
                </p>
                {detail?.summaryVi && <p>{detail.summaryVi}</p>}
              </div>
            );
          })}
        </>
      ) : (
        <p>Năm {report.targetYear} nằm ngoài các đại vận đang hiển thị.</p>
      )}
      <p>Mỗi đại vận kéo dài 10 năm. Các mốc tuổi không dự báo tuổi thọ.</p>
      <details>
        <summary className="cursor-pointer py-3">Xem {cycles.length} đại vận và căn cứ tính hạn</summary>
        <p>
          Tiểu hạn là cung hạn từng năm. Lưu niên xét các yếu tố thay đổi theo năm, lưu nguyệt xét
          theo tháng.
        </p>
        <p>
          Tử Vi Đẩu Số Tân Biên, phần I mục 10.3 và phần III trang 248. Cần xét cung nhập hạn,
          Mệnh, sao hội hợp và sao lưu. Nhãn phân bậc do ứng dụng tổng hợp, không phải xác suất.
        </p>
        {cycles.map((d) => (
          <details key={d.index}>
            <summary className="cursor-pointer py-3">
              {d.startYear}–{d.endYear} · {d.startAge}–{d.endAge} tuổi âm · {d.palaceName}
            </summary>
            <p>
              {!plain && (
                <strong>
                  {tierFromScore(d.score)} · {d.verdictVi} ·{' '}
                </strong>
              )}
              {d.summaryVi}
            </p>
          </details>
        ))}
      </details>
    </section>
  );
}
