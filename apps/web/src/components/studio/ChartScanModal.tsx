import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Compass,
  ImagePlus,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  resolveScannedBirthProfile,
  scanChartImage,
  type ChartScanResult,
} from '../../lib/chartScannerClient';
import { sacredAudio } from '../../lib/sacredAudio';
import { useDialogA11y } from '../../lib/useDialogA11y';
import type { BirthProfileState } from '../../lib/urlState';
import { TienSinhCompanion, type TienSinhMood } from '../companion/TienSinhCompanion';

type SacredAudioWithScan = typeof sacredAudio & {
  playSealStamp?: () => void;
  playScanPulse?: () => void;
};

const SHICHEN_OPTIONS = [
  { branch: 0, label: 'Giờ Tý (23:00–00:59)', hour: 0 },
  { branch: 1, label: 'Giờ Sửu (01:00–02:59)', hour: 2 },
  { branch: 2, label: 'Giờ Dần (03:00–04:59)', hour: 4 },
  { branch: 3, label: 'Giờ Mão (05:00–06:59)', hour: 6 },
  { branch: 4, label: 'Giờ Thìn (07:00–08:59)', hour: 8 },
  { branch: 5, label: 'Giờ Tỵ (09:00–10:59)', hour: 10 },
  { branch: 6, label: 'Giờ Ngọ (11:00–12:59)', hour: 12 },
  { branch: 7, label: 'Giờ Mùi (13:00–14:59)', hour: 14 },
  { branch: 8, label: 'Giờ Thân (15:00–16:59)', hour: 16 },
  { branch: 9, label: 'Giờ Dậu (17:00–18:59)', hour: 18 },
  { branch: 10, label: 'Giờ Tuất (19:00–20:59)', hour: 20 },
  { branch: 11, label: 'Giờ Hợi (21:00–22:59)', hour: 22 },
] as const;

const TWELVE_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

const ACCEPTED_MIME_SET = new Set(['image/jpeg', 'image/png', 'image/webp']);

type ScanPhase = 'idle' | 'scanning' | 'result' | 'error';

interface EditableBirthForm {
  fullName: string;
  gender: 'male' | 'female';
  calendarMode: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  hourCertaintyMode: 'EXACT' | 'SHICHEN' | 'UNKNOWN';
  hour: number;
  minute: number;
  shichenBranch: number;
}

export interface ChartScanModalProps {
  open: boolean;
  onClose: () => void;
  onApplyProfile: (patch: Partial<BirthProfileState>) => void;
  onOpenManualForm?: () => void;
  onOpenRectification?: () => void;
}

function buildInitialEditableForm(scan: ChartScanResult): EditableBirthForm {
  const bd = scan.birthData;
  const fallbackYear = 1995;
  const hourCertaintyMode =
    bd?.hourCertaintyMode ??
    (bd?.hour !== undefined ? 'EXACT' : bd?.shichenBranch !== undefined ? 'SHICHEN' : 'UNKNOWN');
  const shichenBranch =
    bd?.shichenBranch !== undefined
      ? bd.shichenBranch
      : bd?.hour !== undefined
        ? Math.floor(((bd.hour + 1) % 24) / 2)
        : 0;
  return {
    fullName: bd?.fullName?.trim() ?? '',
    gender: bd?.gender === 'female' ? 'female' : 'male',
    calendarMode: bd?.calendarMode === 'lunar' ? 'lunar' : 'solar',
    year: bd?.year ?? fallbackYear,
    month: bd?.month ?? 1,
    day: bd?.day ?? 1,
    isLeapMonth: Boolean(bd?.isLeapMonth),
    hourCertaintyMode,
    hour: bd?.hour ?? SHICHEN_OPTIONS[shichenBranch]?.hour ?? 0,
    minute: bd?.minute ?? 0,
    shichenBranch,
  };
}

function confidenceLabel(confidence: ChartScanResult['confidence']): string {
  switch (confidence) {
    case 'high':
      return 'Độ tin cậy cao';
    case 'medium':
      return 'Độ tin cậy trung bình';
    default:
      return 'Độ tin cậy thấp';
  }
}

export function ChartScanModal({
  open,
  onClose,
  onApplyProfile,
  onOpenManualForm,
  onOpenRectification,
}: ChartScanModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const pulseIntervalRef = useRef<number | null>(null);
  const scanGenRef = useRef(0);

  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ChartScanResult | null>(null);
  const [formState, setFormState] = useState<EditableBirthForm | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isApplying, setIsApplying] = useState(false);

  useDialogA11y(open, onClose, dialogRef);

  const stopPulse = useCallback(() => {
    if (pulseIntervalRef.current !== null) {
      window.clearInterval(pulseIntervalRef.current);
      pulseIntervalRef.current = null;
    }
  }, []);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }, []);

  const resetScanner = useCallback(() => {
    scanGenRef.current += 1;
    stopPulse();
    revokePreview();
    setPhase('idle');
    setIsDragging(false);
    setScanResult(null);
    setFormState(null);
    setErrorMessage('');
    setIsApplying(false);
  }, [stopPulse, revokePreview]);

  useEffect(() => {
    if (!open) {
      resetScanner();
    }
  }, [open, resetScanner]);

  useEffect(() => {
    return () => {
      stopPulse();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, [stopPulse]);

  const startScanFile = useCallback(
    async (file: File) => {
      if (!file.type || (!ACCEPTED_MIME_SET.has(file.type) && !file.type.startsWith('image/'))) {
        setPhase('error');
        setErrorMessage('Vui lòng chọn tệp ảnh định dạng JPG, PNG hoặc WEBP.');
        return;
      }

      sacredAudio.playWoodblockTap();
      const myGen = ++scanGenRef.current;

      revokePreview();
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
      setScanResult(null);
      setFormState(null);
      setErrorMessage('');
      setPhase('scanning');

      const audio = sacredAudio as SacredAudioWithScan;
      audio.playScanPulse?.();
      stopPulse();
      pulseIntervalRef.current = window.setInterval(() => {
        audio.playScanPulse?.();
      }, 1500);

      try {
        const result = await scanChartImage(file);
        if (myGen !== scanGenRef.current) return;
        stopPulse();
        setScanResult(result);

        if (result.mode === 'full_birth_data') {
          setFormState(buildInitialEditableForm(result));
          setPhase('result');
        } else if (result.mode === 'partial_palaces') {
          setPhase('result');
        } else {
          setErrorMessage(
            result.warnings[0] ||
              'Chưa nhận diện được thông tin lá số từ ảnh này. Bạn hãy thử ảnh chụp sắc nét hơn hoặc nhập ngày giờ sinh trực tiếp.',
          );
          setPhase('error');
        }
      } catch (err) {
        if (myGen !== scanGenRef.current) return;
        stopPulse();
        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : 'Không thể quét ảnh lúc này. Vui lòng thử lại hoặc nhập ngày giờ sinh trực tiếp.';
        setErrorMessage(message);
        setPhase('error');
      }
    },
    [revokePreview, stopPulse],
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void startScanFile(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void startScanFile(file);
    }
  };

  const handleConfirmApply = async () => {
    if (!scanResult || !formState || isApplying) return;
    setIsApplying(true);
    setErrorMessage('');

    const year = Math.max(1900, Math.min(2035, Math.round(formState.year)));
    const month = Math.max(1, Math.min(12, Math.round(formState.month)));
    const day = Math.max(1, Math.min(31, Math.round(formState.day)));
    const isUnknown = formState.hourCertaintyMode === 'UNKNOWN';
    const isShichen = formState.hourCertaintyMode === 'SHICHEN';
    const hour = isShichen
      ? (SHICHEN_OPTIONS[formState.shichenBranch]?.hour ?? 0)
      : isUnknown
        ? 0
        : Math.max(0, Math.min(23, Math.round(formState.hour)));
    const minute = isShichen || isUnknown ? 0 : Math.max(0, Math.min(59, Math.round(formState.minute)));

    const mergedScan: ChartScanResult = {
      ...scanResult,
      mode: 'full_birth_data',
      birthData: {
        ...scanResult.birthData,
        fullName: formState.fullName.trim() || undefined,
        gender: formState.gender,
        calendarMode: formState.calendarMode,
        year,
        month,
        day,
        isLeapMonth: formState.calendarMode === 'lunar' ? formState.isLeapMonth : false,
        hour,
        minute,
        shichenBranch: isShichen ? formState.shichenBranch : undefined,
        hourCertaintyMode: formState.hourCertaintyMode,
      },
    };

    try {
      const resolved = await resolveScannedBirthProfile(mergedScan);
      const certaintyMode: BirthProfileState['hourCertaintyMode'] =
        resolved.birthTimeMode === 'UNKNOWN'
          ? 'UNKNOWN'
          : resolved.birthTimeMode === 'SHICHEN'
            ? 'TIME_WINDOW'
            : 'EXACT_TIME';
      const patch: Partial<BirthProfileState> = {
        fullName: resolved.fullName,
        gender: resolved.gender,
        inputCalendarType: resolved.calendarMode,
        year: resolved.year,
        month: resolved.month,
        day: resolved.day,
        hour: resolved.hour,
        minute: resolved.minute,
        lunarYear: resolved.calendarMode === 'lunar' ? year : resolved.year,
        lunarMonth: resolved.calendarMode === 'lunar' ? month : resolved.month,
        lunarDay: resolved.calendarMode === 'lunar' ? day : resolved.day,
        lunarIsLeapMonth: resolved.isLeapMonth,
        hourCertaintyMode: certaintyMode,
        hasBirthDate: true,
        hasBirthTime: resolved.birthTimeMode !== 'UNKNOWN',
        hourOrigin: 'entered',
        lockedShichenBranch:
          resolved.birthTimeMode === 'SHICHEN' ? formState.shichenBranch : null,
      };
      const audio = sacredAudio as SacredAudioWithScan;
      if (typeof audio.playSealStamp === 'function') {
        audio.playSealStamp();
      } else {
        sacredAudio.playSealImpact();
      }
      onApplyProfile(patch);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Không thể quy đổi ngày sinh đã chọn. Vui lòng kiểm tra lại ngày tháng.',
      );
    } finally {
      setIsApplying(false);
    }
  };

  const companionState = useMemo<{ mood: TienSinhMood; message: string }>(() => {
    if (phase === 'scanning') {
      return {
        mood: 'thinking',
        message: 'Đang soi đường cung và đọc thông tin sinh trên ảnh… xin chờ giây lát.',
      };
    }
    if (phase === 'result' && scanResult?.mode === 'full_birth_data') {
      return {
        mood: scanResult.confidence === 'low' ? 'explaining' : 'auspicious',
        message:
          scanResult.confidence === 'low'
            ? 'Tôi đọc được sơ bộ ngày giờ sinh, nhưng vài nét hơi mờ — bạn soát kỹ lại nhé.'
            : 'Đã đọc xong thông tin sinh. Bạn kiểm tra nhanh rồi bấm An sao chuẩn xác.',
      };
    }
    if (phase === 'result' && scanResult?.mode === 'partial_palaces') {
      return {
        mood: 'explaining',
        message:
          'Ngày sinh trên ảnh đã bị che hoặc mờ. Tôi nhận diện được các cung chính để hỗ trợ bạn.',
      };
    }
    if (phase === 'error') {
      return {
        mood: 'caution',
        message: 'Ảnh chưa đủ rõ để đọc lá số. Bạn thử ảnh sắc nét hơn hoặc nhập tay nhé.',
      };
    }
    return {
      mood: 'greeting',
      message: 'Gửi ảnh chụp màn hình lá số Tử Vi — tôi sẽ đọc thông tin sinh giúp bạn.',
    };
  }, [phase, scanResult]);

  if (!open) return null;

  const detected = scanResult?.detectedChart;
  const detectedItems = detected
    ? [
        detected.menhBranch ? { label: 'Cung Mệnh', value: `Tại ${detected.menhBranch}` } : null,
        detected.thanBranch ? { label: 'Cung Thân', value: `Tại ${detected.thanBranch}` } : null,
        detected.menhStars && detected.menhStars.length > 0
          ? { label: 'Chính tinh Mệnh', value: detected.menhStars.join(' · ') }
          : null,
        detected.cucName ? { label: 'Cục', value: detected.cucName } : null,
        detected.banMenh ? { label: 'Bản Mệnh', value: detected.banMenh } : null,
        detected.amDuong ? { label: 'Âm Dương', value: detected.amDuong } : null,
      ].filter((item): item is { label: string; value: string } => item !== null)
    : [];

  return (
    <div
      className="vm-scan-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chart-scan-modal-title"
        tabIndex={-1}
        data-testid="chart-scan-modal"
        className="vm-scan-dialog"
      >
        {/* Header */}
        <header className="vm-scan-header">
          <div className="min-w-0">
            <p className="vm-scan-kicker">Khâm Thiên Giám · Nhập nhanh từ ảnh</p>
            <h2 id="chart-scan-modal-title" className="vm-scan-title">
              Quét ảnh lá số Tử Vi
            </h2>
          </div>

          <button
            type="button"
            data-testid="chart-scan-close-btn"
            aria-label="Đóng cửa sổ quét ảnh lá số"
            className="vm-scan-close-btn"
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onClose();
            }}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {/* Body: 2-Column Layout */}
        <div className="vm-scan-body">
          {/* Left Column: Celestial Reticle Preview & Upload Zone */}
          <div className="vm-scan-left">
            <div
              data-testid="chart-scan-dropzone"
              data-dragging={isDragging ? 'true' : undefined}
              data-scanning={phase === 'scanning' ? 'true' : undefined}
              className="vm-scan-reticle"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {/* 4 Antique-gold L-corner brackets */}
              <span aria-hidden="true" className="vm-scan-corner vm-scan-corner--tl" />
              <span aria-hidden="true" className="vm-scan-corner vm-scan-corner--tr" />
              <span aria-hidden="true" className="vm-scan-corner vm-scan-corner--bl" />
              <span aria-hidden="true" className="vm-scan-corner vm-scan-corner--br" />

              {/* Faint 12-branch celestial reticle ring */}
              <svg
                viewBox="0 0 240 240"
                aria-hidden="true"
                className="vm-scan-reticle-svg"
              >
                <circle
                  cx="120"
                  cy="120"
                  r="102"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.8"
                  strokeDasharray="3 6"
                />
                {TWELVE_BRANCHES.map((branch, idx) => {
                  const rad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x = 120 + Math.cos(rad) * 111;
                  const y = 120 + Math.sin(rad) * 111;
                  return (
                    <text
                      key={branch}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="currentColor"
                      fontSize="9.5"
                      fontFamily="var(--font-sans)"
                    >
                      {branch}
                    </text>
                  );
                })}
              </svg>

              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Ảnh lá số vừa chọn để quét"
                    className="vm-scan-preview-img"
                  />
                  {phase === 'scanning' && (
                    <div aria-hidden="true" className="vm-scan-beam" />
                  )}
                </>
              ) : (
                <div className="vm-scan-empty">
                  <ImagePlus size={32} aria-hidden="true" className="vm-scan-empty-icon" />
                  <p className="vm-scan-empty-title">
                    Kéo thả ảnh lá số vào khung này
                  </p>
                  <p className="vm-scan-empty-sub">
                    Hỗ trợ JPG, PNG, WEBP — rõ phần ngày giờ sinh hoặc 12 cung
                  </p>
                </div>
              )}
            </div>

            {/* Hidden File Inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Chọn ảnh lá số từ máy"
              className="sr-only"
              data-testid="chart-scan-file-input"
              onChange={handleFileInputChange}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Chụp ảnh lá số bằng camera"
              className="sr-only"
              data-testid="chart-scan-camera-input"
              onChange={handleFileInputChange}
            />

            {/* Picker Action Buttons */}
            <div className="vm-scan-picker-row">
              <button
                type="button"
                className="vm-scan-picker-btn"
                disabled={phase === 'scanning'}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} aria-hidden="true" />
                <span>{previewUrl ? 'Chọn ảnh khác' : 'Chọn từ máy'}</span>
              </button>

              <button
                type="button"
                className="vm-scan-picker-btn"
                disabled={phase === 'scanning'}
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={16} aria-hidden="true" />
                <span>Chụp ảnh</span>
              </button>
            </div>
          </div>

          {/* Right Column: Tiên Sinh Companion + Hybrid 2-Tier Verification Card */}
          <div className="vm-scan-right">
            <div className="vm-scan-companion-wrap">
              <TienSinhCompanion
                mode="inline"
                mood={companionState.mood}
                message={companionState.message}
                size="sm"
              />
            </div>

            {/* Idle instructions */}
            {phase === 'idle' && (
              <div className="vm-scan-panel">
                <h3 className="vm-scan-panel-title">Cách quét cho chuẩn nhất</h3>
                <ul className="vm-scan-tips">
                  <li>Chụp thẳng, đủ sáng, không cắt mất phần Thiên Bàn ở giữa.</li>
                  <li>Nếu ảnh đã che ngày sinh, hệ thống vẫn đọc các cung chính để hỗ trợ.</li>
                  <li>Bạn luôn được xem lại và chỉnh sửa trước khi an sao.</li>
                </ul>
              </div>
            )}

            {/* Scanning state */}
            {phase === 'scanning' && (
              <div className="vm-scan-panel vm-scan-panel--loading" role="status" aria-live="polite">
                <ScanLine size={18} aria-hidden="true" className="vm-scan-pulse-icon" />
                <div>
                  <p className="vm-scan-panel-title m-0">Đang phân tích ảnh lá số…</p>
                  <p className="vm-scan-muted m-0 mt-1">
                    Ảnh được nén gọn ngay trên máy trước khi nhận diện.
                  </p>
                </div>
              </div>
            )}

            {/* Error state */}
            {phase === 'error' && (
              <div className="vm-scan-panel vm-scan-panel--error" role="alert">
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={18} aria-hidden="true" className="shrink-0 text-[var(--vermilion-ink)] mt-0.5" />
                  <div className="min-w-0">
                    <p className="vm-scan-panel-title m-0">Chưa đọc được thông tin sinh</p>
                    <p className="vm-scan-muted m-0 mt-1">{errorMessage}</p>
                  </div>
                </div>
                <div className="vm-scan-action-row">
                  <button
                    type="button"
                    className="vm-scan-secondary-btn"
                    onClick={resetScanner}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Thử ảnh khác</span>
                  </button>
                  {onOpenManualForm && (
                    <button
                      type="button"
                      className="vm-scan-primary-btn"
                      onClick={() => {
                        onClose();
                        onOpenManualForm();
                      }}
                    >
                      <span>Nhập ngày giờ sinh</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Tier 1: Full Birth Data Editable Verification Form */}
            {phase === 'result' && scanResult?.mode === 'full_birth_data' && formState && (
              <div className="vm-scan-panel" data-testid="chart-scan-tier1-card">
                <div className="vm-scan-panel-head">
                  <span className="vm-scan-badge" data-confidence={scanResult.confidence}>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>{confidenceLabel(scanResult.confidence)}</span>
                  </span>
                  <button
                    type="button"
                    className="vm-scan-reset-link"
                    onClick={resetScanner}
                  >
                    Quét lại
                  </button>
                </div>

                {scanResult.warnings.length > 0 && (
                  <ul className="vm-scan-warnings">
                    {scanResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                )}

                {errorMessage && (
                  <p role="alert" className="vm-scan-inline-error">
                    {errorMessage}
                  </p>
                )}

                <div className="vm-scan-form">
                  <label className="vm-scan-field vm-scan-field--full">
                    <span>Họ tên (tùy chọn)</span>
                    <input
                      type="text"
                      value={formState.fullName}
                      placeholder="Ví dụ: Nguyễn Minh An"
                      onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                    />
                  </label>

                  <div className="vm-scan-field">
                    <span>Giới tính</span>
                    <div className="vm-scan-segmented" role="group" aria-label="Chọn giới tính">
                      <button
                        type="button"
                        aria-pressed={formState.gender === 'male'}
                        onClick={() => setFormState({ ...formState, gender: 'male' })}
                      >
                        Nam
                      </button>
                      <button
                        type="button"
                        aria-pressed={formState.gender === 'female'}
                        onClick={() => setFormState({ ...formState, gender: 'female' })}
                      >
                        Nữ
                      </button>
                    </div>
                  </div>

                  <div className="vm-scan-field">
                    <span>Loại lịch</span>
                    <div className="vm-scan-segmented" role="group" aria-label="Chọn loại lịch">
                      <button
                        type="button"
                        aria-pressed={formState.calendarMode === 'solar'}
                        onClick={() => setFormState({ ...formState, calendarMode: 'solar', isLeapMonth: false })}
                      >
                        Dương lịch
                      </button>
                      <button
                        type="button"
                        aria-pressed={formState.calendarMode === 'lunar'}
                        onClick={() => setFormState({ ...formState, calendarMode: 'lunar' })}
                      >
                        Âm lịch
                      </button>
                    </div>
                  </div>

                  <div className="vm-scan-date-grid vm-scan-field--full">
                    <label className="vm-scan-field">
                      <span>Ngày</span>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={formState.day}
                        onChange={(e) => setFormState({ ...formState, day: Number(e.target.value) || 1 })}
                      />
                    </label>
                    <label className="vm-scan-field">
                      <span>Tháng</span>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={formState.month}
                        onChange={(e) => setFormState({ ...formState, month: Number(e.target.value) || 1 })}
                      />
                    </label>
                    <label className="vm-scan-field">
                      <span>Năm</span>
                      <input
                        type="number"
                        min={1900}
                        max={2035}
                        value={formState.year}
                        onChange={(e) => setFormState({ ...formState, year: Number(e.target.value) || 1995 })}
                      />
                    </label>
                  </div>

                  {formState.calendarMode === 'lunar' && (
                    <label className="vm-scan-checkbox vm-scan-field--full">
                      <input
                        type="checkbox"
                        checked={formState.isLeapMonth}
                        onChange={(e) => setFormState({ ...formState, isLeapMonth: e.target.checked })}
                      />
                      <span>Tháng Âm lịch nhuận</span>
                    </label>
                  )}

                  <div className="vm-scan-field vm-scan-field--full">
                    <span>Giờ sinh</span>
                    <div className="vm-scan-segmented vm-scan-segmented--3" role="group" aria-label="Chế độ giờ sinh">
                      <button
                        type="button"
                        aria-pressed={formState.hourCertaintyMode === 'EXACT'}
                        onClick={() => setFormState({ ...formState, hourCertaintyMode: 'EXACT' })}
                      >
                        Giờ rõ
                      </button>
                      <button
                        type="button"
                        aria-pressed={formState.hourCertaintyMode === 'SHICHEN'}
                        onClick={() => setFormState({ ...formState, hourCertaintyMode: 'SHICHEN' })}
                      >
                        Can Chi
                      </button>
                      <button
                        type="button"
                        aria-pressed={formState.hourCertaintyMode === 'UNKNOWN'}
                        onClick={() => setFormState({ ...formState, hourCertaintyMode: 'UNKNOWN' })}
                      >
                        Chưa rõ
                      </button>
                    </div>
                  </div>

                  {formState.hourCertaintyMode === 'EXACT' && (
                    <div className="vm-scan-time-grid vm-scan-field--full">
                      <label className="vm-scan-field">
                        <span>Giờ (0–23)</span>
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={formState.hour}
                          onChange={(e) => setFormState({ ...formState, hour: Number(e.target.value) || 0 })}
                        />
                      </label>
                      <label className="vm-scan-field">
                        <span>Phút (0–59)</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={formState.minute}
                          onChange={(e) => setFormState({ ...formState, minute: Number(e.target.value) || 0 })}
                        />
                      </label>
                    </div>
                  )}

                  {formState.hourCertaintyMode === 'SHICHEN' && (
                    <label className="vm-scan-field vm-scan-field--full">
                      <span>Khung giờ truyền thống</span>
                      <select
                        value={formState.shichenBranch}
                        onChange={(e) => {
                          const branch = Number(e.target.value);
                          setFormState({
                            ...formState,
                            shichenBranch: branch,
                            hour: SHICHEN_OPTIONS[branch]?.hour ?? 0,
                            minute: 0,
                          });
                        }}
                      >
                        {SHICHEN_OPTIONS.map((opt) => (
                          <option key={opt.branch} value={opt.branch}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="chart-scan-apply-btn"
                  disabled={isApplying}
                  className="vm-scan-primary-btn vm-scan-primary-btn--full"
                  onClick={() => void handleConfirmApply()}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>{isApplying ? 'Đang an sao…' : 'An sao chuẩn xác'}</span>
                </button>
              </div>
            )}

            {/* Tier 2: Partial Palaces Fallback Card */}
            {phase === 'result' && scanResult?.mode === 'partial_palaces' && (
              <div className="vm-scan-panel" data-testid="chart-scan-tier2-card">
                <div className="vm-scan-panel-head">
                  <span className="vm-scan-badge" data-confidence="medium">
                    <Compass size={14} aria-hidden="true" />
                    <span>Nhận diện một phần lá số</span>
                  </span>
                  <button
                    type="button"
                    className="vm-scan-reset-link"
                    onClick={resetScanner}
                  >
                    Quét lại
                  </button>
                </div>

                <p className="vm-scan-muted m-0">
                  Phần ngày giờ sinh trên ảnh bị che hoặc mờ nên chưa thể tự an lại toàn bàn 12 cung.
                  Dưới đây là những dấu hiệu Tiên Sinh đã đọc được:
                </p>

                {detectedItems.length > 0 && (
                  <dl className="vm-scan-detected-list">
                    {detectedItems.map((item) => (
                      <div key={item.label} className="vm-scan-detected-row">
                        <dt>{item.label}</dt>
                        <dd>{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {scanResult.warnings.length > 0 && (
                  <ul className="vm-scan-warnings">
                    {scanResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                )}

                <div className="vm-scan-action-row">
                  <button
                    type="button"
                    className="vm-scan-primary-btn"
                    onClick={() => {
                      onClose();
                      onOpenManualForm?.();
                    }}
                  >
                    <span>Nhập ngày sinh bổ sung</span>
                  </button>

                  {onOpenRectification && (
                    <button
                      type="button"
                      className="vm-scan-secondary-btn"
                      onClick={() => {
                        onClose();
                        onOpenRectification();
                      }}
                    >
                      <span>Khảo giờ sinh</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Zero-PII reassurance */}
            <p className="vm-scan-privacy">
              <ShieldCheck size={15} aria-hidden="true" className="shrink-0" />
              <span>
                Ảnh chỉ nén trên máy và xử lý trong bộ nhớ tạm — không lưu trữ trên máy chủ.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
