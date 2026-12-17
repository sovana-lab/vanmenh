import { useMemo } from 'react';
import { isRestrictedMedicalChip, isRestrictedMedicalConflict } from '../../lib/textDossier';
import type { WebFullBundle, WebProvenanceChip } from '../../types/viewModels';

const topics: Record<string, string> = {
  menh: 'Mệnh', phuc: 'Phúc Đức', phu_mau: 'Phụ Mẫu', dien: 'Điền Trạch',
  quan: 'Quan Lộc', no_boc: 'Nô Bộc', thien_di: 'Thiên Di', tat_ach: 'Tật Ách',
  tai: 'Tài Bạch', tu_tuc: 'Tử Tức', phu_the: 'Phu Thê', huynh_de: 'Huynh Đệ',
};
const schools: Record<string, string> = {
  'nam-phai': 'Nam Phái', 'toan-thu': 'Toàn Thư', 'bac-phai-phi-tinh': 'Bắc Phái Phi Tinh',
  bazi: 'Bát Tự', liuyao: 'Lục Hào', cross: 'Tổng hợp nhiều nguồn',
};

export function groupedEvidence(bundle: WebFullBundle) {
  const chips = new Map(
    (bundle.allProvenanceChips ?? [])
      .filter(c => !isRestrictedMedicalChip(c))
      .map(c => [c.nodeId, c]),
  );
  const active = bundle.activeSheet.silo;
  return (bundle.conflicts ?? [])
    .filter(conflict => !isRestrictedMedicalConflict(conflict))
    .map(conflict => {
      function resolve(ids: string[], polarity: WebProvenanceChip['polarity']) {
        return [...new Set(ids)].flatMap(id => {
          const chip = chips.get(id);
          return chip && chip.classicalStatus !== 'disputed' && chip.classicalStatus !== 'unreachable' && chip.domain === conflict.domain && chip.polarity === polarity ? [chip] : [];
        }).sort((a,b) => Number(b.silo === active) - Number(a.silo === active));
      }
      const positive = resolve(conflict.positiveNodeIds, 'CAT');
      const negative = resolve(conflict.negativeNodeIds, 'HUNG');
      const both = positive.some(x => x.silo === active) && negative.some(x => x.silo === active);
      const message = !positive.length || !negative.length
        ? 'Chưa đủ dữ kiện cho cả hai phía. Tạm giữ kết luận mở.'
        : both ? 'Ngay trong trường phái đang xem có cả thuận lợi và trở ngại. Cần xét điều kiện của từng nhận định.'
        : 'Xem riêng từng nguồn. Không dùng nhận định từ một hệ khác để phủ định kết luận của hệ đang chọn.';
      return { ...conflict, positive, negative, message };
    });
}

export function ReadingEvidence({bundle}: {bundle: WebFullBundle}) {
  const groups = useMemo(() => groupedEvidence(bundle), [bundle]);
  const variants = useMemo(
    () => [
      ...new Map(
        (bundle.allProvenanceChips ?? [])
          .filter(
            (c) =>
              c.classicalStatus === 'disputed' &&
              c.domain !== 'tat_ach' &&
              !isRestrictedMedicalChip(c) &&
              c.claimVi,
          )
          .map((c) => [c.claimVi, c]),
      ).values(),
    ],
    [bundle],
  );
  if (!groups.length && !variants.length) return null;
  return <details className="my-4 leading-relaxed">
    <summary className="cursor-pointer py-3">Vì sao có những nhận định khác nhau?</summary>
    <p>Đang xem {bundle.activeSheet.siloLabelVi}. Nguồn thuộc trường phái này được xếp trước trong từng nhóm. Các ý dưới đây là diễn giải của ứng dụng.</p>
    {variants.length > 0 && <section className="my-3 space-y-3">
      <strong>Cách luận còn tranh luận</strong>
      <p>Các dấu hiệu này cần thêm điều kiện hoặc có cách hiểu khác nhau giữa các sách. Tạm để riêng khi cân nhắc thuận lợi và trở ngại.</p>
      {variants.map(c => <details key={c.nodeId}>
        <summary className="cursor-pointer py-3">{c.claimVi}</summary>
        <p>{c.classicalSource}</p>
      </details>)}
    </section>}
    {groups.map(g => <details key={g.conflictId} className="border-b border-[var(--border-fine)]">
      <summary className="cursor-pointer py-3">{topics[g.domain] ?? 'Chủ đề khác'} · {g.kind === 'CROSS_SILO' ? 'Giữa các hệ' : 'Trong cùng hệ'}</summary>
      <p>{g.message}</p>
      {[g.positive, g.negative].map((items,i) => <section key={i} className="my-3">
        <strong>{i ? 'Điều cần lưu ý' : 'Điểm thuận'}</strong>
        {items.map(c => <details key={c.nodeId}>
          <summary className="cursor-pointer py-3">{c.classicalStatus === 'editorial_synthesis' && 'Diễn giải · '}{schools[c.silo] ?? c.silo} · {c.classicalSource || 'Chưa rõ nguồn'}</summary>
          <p>{c.premisesSummaryVi}</p>
          {c.classicalSource && c.premisesSummaryVi && g.domain !== 'tat_ach' && !isRestrictedMedicalChip(c) && <p>{c.claimVi}</p>}
        </details>)}
      </section>)}
    </details>)}
  </details>;
}
