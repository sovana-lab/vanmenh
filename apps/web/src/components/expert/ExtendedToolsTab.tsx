import { useState } from 'react';
import {
  Compass,
  FileImage,
  FolderHeart,
  HeartHandshake,
  Layers,
  Link2,
} from 'lucide-react';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  LiuyaoLineValue,
  WebFullBundle,
  WebRectificationViewModel,
} from '../../types/viewModels';
import { BaziLiuyaoPanel } from '../BaziLiuyaoPanel';
import { Step2Rectification } from '../Step2Rectification';

export type ExtendedSubTab = 'bazi-liuyao' | 'khao-gio' | 'tien-ich';

export interface ExtendedToolsTabProps {
  initialSubTab?: ExtendedSubTab;
  profile: BirthProfileState;
  bundle: WebFullBundle;
  rectification: WebRectificationViewModel | null;
  rectError: string | null;
  userAge: number;
  castMode: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  onAnswerQuestion: (questionId: string, optionId: string) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedToReading: () => void;
  onStartRectificationFromUnknown?: () => void;
  onOpenHopBan: () => void;
  onOpenSavedProfiles: () => void;
  onOpenPoster: () => void;
  onOpenShare: () => void;
  onOpenCalibration?: () => void;
  savedCount: number;
}

export function ExtendedToolsTab({
  initialSubTab = 'bazi-liuyao',
  profile,
  bundle,
  rectification,
  rectError,
  userAge,
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  onAnswerQuestion,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedToReading,
  onStartRectificationFromUnknown,
  onOpenHopBan,
  onOpenSavedProfiles,
  onOpenPoster,
  onOpenShare,
  onOpenCalibration,
  savedCount,
}: ExtendedToolsTabProps) {
  const [subTab, setSubTab] = useState<ExtendedSubTab>(initialSubTab);
  const isInvariantOnly = Boolean(
    bundle.activeSheet.isInvariantMasked ||
      bundle.effectiveShichenBranch === null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
      bundle.activeSheet.palacesByBranch.length < 12,
  );

  return (
    <div className="vm-workspace-column">
      {/* Sub-Navigation Pills */}
      <div className="vm-topic-grid" role="tablist" aria-label="Công cụ mở rộng">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'bazi-liuyao'}
          className={`vm-topic-chip ${subTab === 'bazi-liuyao' ? 'active' : ''}`}
          onClick={() => setSubTab('bazi-liuyao')}
        >
          <Layers size={15} aria-hidden="true" />
          <span>Tứ Trụ Bát Tự &amp; Lục Hào</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'khao-gio'}
          className={`vm-topic-chip ${subTab === 'khao-gio' ? 'active' : ''}`}
          onClick={() => setSubTab('khao-gio')}
        >
          <Compass size={15} aria-hidden="true" />
          <span>Khảo Giờ Sinh (Định Bàn)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'tien-ich'}
          className={`vm-topic-chip ${subTab === 'tien-ich' ? 'active' : ''}`}
          onClick={() => setSubTab('tien-ich')}
        >
          <HeartHandshake size={15} aria-hidden="true" />
          <span>Hợp Bàn · Lưu Ảnh · Hồ Sơ</span>
        </button>
      </div>

      {subTab === 'bazi-liuyao' && (
        <section className="vm-expert-card">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode={castMode}
            onCastMaiHoa={onCastMaiHoa}
            onCastThreeCoins={onCastThreeCoins}
            onReplayLiuyaoLines={onReplayLiuyaoLines}
            hasBirthDate={profile.hasBirthDate !== false}
            isInvariantOnly={isInvariantOnly}
            onOpenCalibration={onOpenCalibration}
            mode="stacked"
          />
        </section>
      )}

      {subTab === 'khao-gio' && (
        <section className="vm-expert-card">
          {rectError && (
            <div className="vm-callout vm-callout-vermilion" role="alert" style={{ marginBottom: '0.8rem' }}>
              {rectError}
            </div>
          )}
          {rectification ? (
            <Step2Rectification
              rectification={rectification}
              userAge={userAge}
              birthInputBranch={bundle.temporal.trueSolarTime.shichenBranch}
              hourCertaintyMode={profile.hourCertaintyMode}
              onAnswerQuestion={onAnswerQuestion}
              onConfirmHospitalHour={onConfirmHospitalHour}
              onManualLockBranch={onManualLockBranch}
              onResetRectification={onResetRectification}
              onProceedStep3={onProceedToReading}
            />
          ) : (
            <div style={{ padding: '0.5rem 0' }}>
              <h3 className="vm-expert-h3">
                Khảo Giờ Sinh (Định Bàn Bayes {bundle.totalQuestionsLoaded || 96} Câu)
              </h3>
              <p className="vm-reading-prose" style={{ fontSize: '0.95rem' }}>
                Công cụ trắc nghiệm {bundle.totalQuestionsLoaded || 96} câu hỏi đời thực giúp đối chiếu và xác định lại đúng khung giờ sinh (2 tiếng) khi bạn chưa chắc chắn hoặc thấy phần Kiểm chứng 3 năm quá khứ chưa khớp.
              </p>
              {onStartRectificationFromUnknown && (
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  style={{ minHeight: '44px' }}
                  onClick={onStartRectificationFromUnknown}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>Bắt đầu bài Khảo Giờ Sinh ngay</span>
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {subTab === 'tien-ich' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <section className="vm-expert-card">
            <p className="vm-kicker-label">TIỆN ÍCH MIỄN PHÍ 100%</p>
            <h2 className="vm-expert-h2">Hợp Bàn 2 Lá Số &amp; Xuất Ấn Bản</h2>
            <p className="vm-reading-prose" style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)' }}>
              Tất cả công cụ dưới đây đều mở miễn phí, chạy riêng tư không lưu trữ thông tin cá nhân.
            </p>
            <div className="vm-expert-grid-2">
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                onClick={onOpenHopBan}
              >
                <HeartHandshake size={18} aria-hidden="true" />
                <span>Hợp Bàn Vợ Chồng · Đối Tác · Cha Mẹ – Con Cái</span>
              </button>
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                disabled={isInvariantOnly}
                title={
                  isInvariantOnly
                    ? 'Cần khóa giờ sinh (Khảo Giờ Sinh) trước khi xuất ảnh lá số 12 cung'
                    : undefined
                }
                onClick={onOpenPoster}
              >
                <FileImage size={18} aria-hidden="true" />
                <span>
                  {isInvariantOnly
                    ? 'Lưu Ảnh Lá Số Rõ Nét (Cần khóa giờ sinh)'
                    : 'Lưu Ảnh Lá Số Rõ Nét (PNG/SVG)'}
                </span>
              </button>
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                onClick={onOpenSavedProfiles}
              >
                <FolderHeart size={18} aria-hidden="true" />
                <span>Hồ sơ đã lưu trên máy ({savedCount})</span>
              </button>
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                onClick={onOpenShare}
              >
                <Link2 size={18} aria-hidden="true" />
                <span>Chia sẻ liên kết riêng tư</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
