import type { WebBaziViewModel, WebLiuyaoViewModel } from '../../types/viewModels';

export const PHU_UC_METHOD_LABEL: Record<
  NonNullable<WebBaziViewModel['phuUcDungThan']>['method'],
  string
> = {
  THONG_QUAN: 'Thông Quan Phù Ức',
  PHU_UC: 'Phù Ức Cân Bằng',
  CAN_BANG_DIEU_TIET: 'Trung Hòa Điều Tiết',
};

export const PILLAR_POS_LABEL: Record<'year' | 'month' | 'day' | 'hour', string> = {
  year: 'Năm',
  month: 'Tháng',
  day: 'Ngày',
  hour: 'Giờ',
};

export const BRANCH_INTERACTION_LABEL: Record<string, string> = {
  LUC_HOP: 'Lục Hợp',
  LUC_XUNG: 'Lục Xung',
  TAM_HOP: 'Tam Hợp',
  BAN_TAM_HOP: 'Bán Tam Hợp',
  TAM_HOI: 'Tam Hội',
  TAM_HINH: 'Tam Hình',
  LUC_HAI: 'Lục Hại',
  TUONG_PHA: 'Tương Phá',
};

export const STEM_INTERACTION_LABEL: Record<string, string> = {
  NGU_HOP: 'Ngũ Hợp',
  THIEN_CAN_XUNG: 'Thiên Can Xung',
};

export const SYNTHESIS_MODE_LABEL: Record<string, string> = {
  CONVERGENT: 'Phù Ức & Điều Hậu Đồng Quy',
  DIEU_HAU_PRIMARY: 'Ưu tiên Điều Hậu',
  PHU_UC_PRIMARY: 'Ưu tiên Phù Ức',
  TONG_CACH: 'Tòng Cách / Chuyên Vượng',
};

export const LIUYAO_SUMMARY_TAG_LABEL: Record<string, string> = {
  QUE_LUC_HOP: 'Quẻ Lục Hợp',
  QUE_LUC_XUNG: 'Quẻ Lục Xung',
  HOA_LUC_HOP: 'Quẻ Biến Lục Hợp',
  HOA_LUC_XUNG: 'Quẻ Biến Lục Xung',
  XUNG_HOA_HOP: 'Xung Phùng Hợp',
  HOP_HOA_XUNG: 'Hợp Phùng Xung',
  PHAN_NGAM: 'Phản Ngâm',
  PHUC_NGAM: 'Phục Ngâm',
  DU_HON: 'Quẻ Du Hồn',
  QUY_HON: 'Quẻ Quy Hồn',
  TINH_QUAI: 'Quẻ Tĩnh',
};

export type LiuyaoMovingTaxonomyCode =
  | 'TINH_QUAI'
  | 'DOC_PHAT'
  | 'LUONG_HAO_DONG'
  | 'TAM_HAO_DONG'
  | 'LOAN_DONG'
  | 'TOAN_DONG';

export interface LiuyaoMovingTaxonomy {
  readonly code: LiuyaoMovingTaxonomyCode;
  readonly count: number;
  readonly labelVi: string;
  readonly badgeVi: string;
  readonly shortDescVi: string;
}

export function classifyMovingLineTaxonomy(movingCount: number): LiuyaoMovingTaxonomy {
  const count = Math.max(0, Math.min(6, Math.trunc(movingCount)));
  if (count === 0) {
    return {
      code: 'TINH_QUAI',
      count: 0,
      labelVi: 'Tĩnh Quái',
      badgeVi: 'Tĩnh Quái · 0 hào động',
      shortDescVi: 'Thế quẻ ổn định, không có hào động',
    };
  }
  if (count === 1) {
    return {
      code: 'DOC_PHAT',
      count: 1,
      labelVi: 'Độc Phát',
      badgeVi: 'Độc Phát · 1 hào động',
      shortDescVi: '1 hào động chuyên chú — điểm chuyển hóa sắc nét',
    };
  }
  if (count === 2) {
    return {
      code: 'LUONG_HAO_DONG',
      count: 2,
      labelVi: 'Lưỡng Hào Động',
      badgeVi: 'Lưỡng Hào Động · 2 hào động',
      shortDescVi: '2 hào cùng chuyển động tạo thế tương tác hai tuyến',
    };
  }
  if (count === 3) {
    return {
      code: 'TAM_HAO_DONG',
      count: 3,
      labelVi: 'Tam Hào Động',
      badgeVi: 'Tam Hào Động · 3 hào động (khả năng Tam Hợp)',
      shortDescVi: '3 hào cùng động, cần xét khả năng kết Tam Hợp Cục',
    };
  }
  if (count === 4 || count === 5) {
    return {
      code: 'LOAN_DONG',
      count,
      labelVi: 'Loạn Động',
      badgeVi: `Loạn Động · ${count} hào động`,
      shortDescVi: 'Nhiều biến số đan xen, cần giữ trục Dụng Thần và quẻ biến',
    };
  }
  return {
    code: 'TOAN_DONG',
    count: 6,
    labelVi: 'Toàn Động',
    badgeVi: 'Toàn Động · 6/6 hào động',
    shortDescVi: 'Toàn bộ 6 hào chuyển biến, đổi cục diện từ gốc sang quẻ biến',
  };
}

export function normalizeLiuyaoPunctuation(text: string): string {
  return text.replace(/\)\.\s*—/g, ') —').replace(/([^.])\.\.$/g, '$1.');
}

export function buildPlainLiuyaoVerdict(liuyao: WebLiuyaoViewModel, topic: string): {
  titleLine: string;
  natureLine: string;
  actionLine: string;
  movingTaxonomy: LiuyaoMovingTaxonomy;
} {
  const movingLines = liuyao.linesBottomToTop.filter((ln) => ln.isMoving);
  const movingTaxonomy = classifyMovingLineTaxonomy(movingLines.length);
  const theLine = liuyao.linesBottomToTop.find((ln) => ln.isThe);
  const ungLine = liuyao.linesBottomToTop.find((ln) => ln.isUng);

  const houseLabel = liuyao.primaryHouseVi.replace(/\s*\(([^)]+)\)\s*$/, ' · $1');
  const baseTitle = liuyao.transformedNameVi
    ? `Quẻ ${liuyao.primaryNameVi} chuyển biến sang ${liuyao.transformedNameVi} (họ ${houseLabel})`
    : `Quẻ ${liuyao.primaryNameVi} — Quẻ Tĩnh (họ ${houseLabel})`;
  const coreTheme = liuyao.zhouyiClassic?.primary.coreThemeVi?.trim();
  const titleLine = normalizeLiuyaoPunctuation(
    coreTheme ? `${baseTitle} — ${coreTheme.replace(/\.+$/, '')}.` : `${baseTitle}.`,
  );

  const theDesc = theLine ? `${theLine.relativeVi} (hành ${theLine.elementVi})` : 'bản thân người hỏi';
  const ungDesc = ungLine ? `${ungLine.relativeVi} (hành ${ungLine.elementVi})` : 'hoàn cảnh bên ngoài';
  const transformedLabel = liuyao.transformedNameVi ?? liuyao.primaryNameVi;

  let natureLine: string;
  let actionLine: string;

  if (movingLines.length === 0) {
    natureLine = `Tĩnh Quái (0 hào động): cục diện đang ổn định, ít biến cố đột ngột; vị thế của bạn nghiêng về ${theDesc} đối ứng với ${ungDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", nên giữ nhịp đều, củng cố nền tảng sẵn có thay vì đổi hướng gấp.`
      : 'Nên giữ nhịp ổn định, ưu tiên hoàn thiện việc đang làm trước khi mở thêm cam kết mới.';
  } else if (movingLines.length === 1) {
    const ln = movingLines[0]!;
    natureLine = `Độc Phát (1 hào động chuyên chú tại Hào ${ln.lineNumber} · ${ln.relativeVi} ${ln.branchVi}): lực chuyển hóa dồn vào một điểm then chốt, đưa sự việc sang nhịp ${transformedLabel} quanh trục ${theDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", có thể tập trung xử lý đúng nút thắt tại Hào ${ln.lineNumber} theo từng bước có kiểm chứng, đồng thời đối chiếu tín hiệu từ ${ungDesc}.`
      : `Thuận lợi để dồn lực tháo gỡ đúng một trọng điểm (Hào ${ln.lineNumber}) thay vì dàn trải; đối chiếu rõ điều kiện từ phía ${ungDesc}.`;
  } else if (movingLines.length === 2) {
    const movingNums = movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(' & ');
    natureLine = `Lưỡng Hào Động (${movingNums}): hai tuyến lực cùng chuyển nhịp, báo hiệu sự việc bước sang giai đoạn ${transformedLabel} với trọng tâm quanh ${theDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", nên cân bằng đồng thời cả hai yếu tố đang động và tiến từng bước có kiểm chứng, chú ý phản ứng từ phía ${ungDesc}.`
      : `Thuận lợi để chủ động phối hợp hai đầu mối then chốt; nên đối chiếu rõ ràng điều kiện từ phía ${ungDesc} trước khi chốt.`;
  } else if (movingLines.length === 3) {
    const movingNums = movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(', ');
    const tamHopPrimary = liuyao.tamHopCuc?.primary;
    const tamHopNote = tamHopPrimary
      ? ` — hình thành ${tamHopPrimary.trioLabelVi} (${tamHopPrimary.bureauNameVi})`
      : ' — có khả năng kết Tam Hợp Cục';
    natureLine = `Tam Hào Động (${movingNums}${tamHopNote}): bối cảnh chuyển nhịp mạnh theo liên kết ba hào, kết cục nghiêng rõ về quẻ biến ${transformedLabel}.`;
    actionLine = topic
      ? `Với việc "${topic}", nên quan sát thế liên kết giữa các bên và lực của quẻ biến ${transformedLabel}, chia mốc quyết định theo từng chặng.`
      : `Nên đánh giá tổng lực liên kết (Tam Hợp / sinh khắc quanh Dụng Thần) thay vì xem rời từng hào trước khi chốt bước lớn.`;
  } else if (movingLines.length <= 5) {
    const movingNums = movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(', ');
    natureLine = `Loạn Động (${movingLines.length} hào động tại ${movingNums}): nhiều biến số cùng dịch chuyển và đan xen, kết cục nghiêng mạnh về xu hướng quẻ biến ${transformedLabel}.`;
    actionLine = topic
      ? `Với việc "${topic}", chưa nên đặt cược toàn lực trong một lần khi nhiều biến số đang động; hãy giữ trục Dụng Thần và chừa đường lùi an toàn.`
      : 'Tránh quyết định nóng vội trong thế Loạn Động; hãy bám sát Dụng Thần, quan sát thêm nhịp thực tế và giữ biên an toàn.';
  } else {
    natureLine = `Toàn Động (6/6 hào đều động): toàn bộ cục diện đang đảo chiều và tái cấu trúc từ gốc sang quẻ biến ${transformedLabel}; cần lấy quẻ biến và trục Thế/Ứng làm trọng tâm.`;
    actionLine = topic
      ? `Với việc "${topic}", hãy coi đây là giai đoạn chuyển pha hoàn toàn sang trạng thái mới (${transformedLabel}), rà soát lại toàn bộ giả định cũ trước khi cam kết.`
      : `Bối cảnh Toàn Động báo hiệu bước ngoặt toàn diện sang ${transformedLabel}; ưu tiên thích ứng cấu trúc mới thay vì níu giữ khuôn cũ.`;
  }

  return { titleLine, natureLine, actionLine, movingTaxonomy };
}
