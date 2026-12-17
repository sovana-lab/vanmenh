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

export function normalizeLiuyaoPunctuation(text: string): string {
  return text.replace(/\)\.\s*—/g, ') —').replace(/([^.])\.\.$/g, '$1.');
}

export function buildPlainLiuyaoVerdict(liuyao: WebLiuyaoViewModel, topic: string): {
  titleLine: string;
  natureLine: string;
  actionLine: string;
} {
  const movingLines = liuyao.linesBottomToTop.filter((ln) => ln.isMoving);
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

  let natureLine: string;
  let actionLine: string;

  if (movingLines.length === 0) {
    natureLine = `Cục diện đang ổn định, ít biến cố đột ngột; vị thế của bạn nghiêng về ${theDesc} đối ứng với ${ungDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", nên giữ nhịp đều, củng cố nền tảng sẵn có thay vì đổi hướng gấp.`
      : 'Nên giữ nhịp ổn định, ưu tiên hoàn thiện việc đang làm trước khi mở thêm cam kết mới.';
  } else if (movingLines.length <= 2) {
    const movingNums = movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(' & ');
    natureLine = `Có chuyển nhịp tập trung tại ${movingNums}, báo hiệu sự việc đang bước sang giai đoạn ${liuyao.transformedNameVi ?? 'mới'} với trọng tâm quanh ${theDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", có thể chủ động tiến từng bước có kiểm chứng, đặc biệt chú ý yếu tố ${ungDesc}.`
      : `Thuận lợi để chủ động gỡ nút thắt then chốt; nên đối chiếu rõ ràng điều kiện từ phía ${ungDesc} trước khi chốt.`;
  } else {
    natureLine = `Có ${movingLines.length} hào cùng chuyển động — bối cảnh biến hóa nhanh, kết cục nghiêng mạnh về xu hướng của quẻ biến ${liuyao.transformedNameVi ?? liuyao.primaryNameVi}.`;
    actionLine = topic
      ? `Với việc "${topic}", chưa nên đặt cược toàn lực trong một lần; hãy chia nhỏ quyết định và chừa đường lùi an toàn.`
      : 'Tránh quyết định nóng vội khi nhiều biến số đang dịch chuyển; hãy quan sát thêm nhịp thực tế và giữ biên an toàn.';
  }

  return { titleLine, natureLine, actionLine };
}
