import { useMemo, useState, type KeyboardEvent } from 'react';
import { Compass } from 'lucide-react';
import { GRID_POS_BY_BRANCH, ORDERED_GRID_BRANCHES } from '../palace-editorial/palaceGeometry';
import { sacredAudio } from '../../lib/sacredAudio';

type SacredAudioWithChime = typeof sacredAudio & {
  playPalaceChime?: (branchIndex: number) => void;
};

interface BranchPreviewMeta {
  branchIdx: number;
  branchName: string;
  samplePalace: string;
  plainTitle: string;
  plainSummary: string;
  lifeHint: string;
}

const BRANCH_PREVIEW_DATA: readonly BranchPreviewMeta[] = [
  {
    branchIdx: 0,
    branchName: 'Tý',
    samplePalace: 'Huynh Đệ',
    plainTitle: 'Anh em, bạn thân và người đồng hành',
    plainSummary:
      'Cho thấy cách bạn kết nối với người cùng trang lứa, bạn làm ăn và sự nâng đỡ từ tập thể gần gũi.',
    lifeHint: 'Khi chọn người đi cùng đường, nên xem rõ cách họ ứng xử lúc khó.',
  },
  {
    branchIdx: 1,
    branchName: 'Sửu',
    samplePalace: 'Phụ Mẫu',
    plainTitle: 'Cha mẹ, nền tảng gia đình và người dẫn dắt',
    plainSummary:
      'Phản ánh sự ảnh hưởng của gia phong, người bề trên, thầy cô và cách bạn tiếp nhận lời khuyên.',
    lifeHint: 'Hiểu nếp nhà giúp bạn giữ được gốc rễ mà vẫn chọn lối đi riêng.',
  },
  {
    branchIdx: 2,
    branchName: 'Dần',
    samplePalace: 'Mệnh',
    plainTitle: 'Tính khí gốc và cách bạn đứng giữa đời',
    plainSummary:
      'Đây là tâm điểm của lá số: phản ánh nhịp sống tự nhiên, điểm mạnh bền bỉ và thói quen ra quyết định của riêng bạn.',
    lifeHint: 'Khi Mệnh sáng, điều quan trọng nhất là giữ sự điềm tĩnh trước lời thúc ép.',
  },
  {
    branchIdx: 3,
    branchName: 'Mão',
    samplePalace: 'Phúc Đức',
    plainTitle: 'Nội tâm, sự an yên và phúc phần lâu dài',
    plainSummary:
      'Nói về cách tâm trí bạn nghỉ ngơi, khả năng hồi phục sau biến cố và cảm giác đủ đầy bên trong.',
    lifeHint: 'Chăm lo sự bình an tinh thần cũng là đang bồi đắp gốc rễ cho cả lá số.',
  },
  {
    branchIdx: 4,
    branchName: 'Thìn',
    samplePalace: 'Điền Trạch',
    plainTitle: 'Nhà cửa, không gian sống và tài sản tích lũy',
    plainSummary:
      'Gợi mở xu hướng an cư, khả năng giữ tài sản hữu hình và cảm giác thuộc về một mái ấm.',
    lifeHint: 'Nơi ở gọn gàng, yên tĩnh giúp tâm khí vững hơn trong các quyết định lớn.',
  },
  {
    branchIdx: 5,
    branchName: 'Tỵ',
    samplePalace: 'Nô Bộc',
    plainTitle: 'Đồng nghiệp, cộng sự và mạng lưới xã hội',
    plainSummary:
      'Cho thấy môi trường hợp tác hằng ngày, cách bạn giao việc và mức độ tin cậy với người xung quanh.',
    lifeHint: 'Rõ ràng từ đầu về trách nhiệm giúp mối quan hệ công việc bền lâu.',
  },
  {
    branchIdx: 6,
    branchName: 'Ngọ',
    samplePalace: 'Quan Lộc',
    plainTitle: 'Sự nghiệp, vai trò và cách bạn tạo giá trị',
    plainSummary:
      'Phản ánh môi trường làm việc phù hợp, nhịp thăng tiến và phong thái khi bạn gánh vác trách nhiệm.',
    lifeHint: 'Chọn đúng việc hợp nhịp sẽ đỡ tốn sức hơn cố chạy theo danh hiệu.',
  },
  {
    branchIdx: 7,
    branchName: 'Mùi',
    samplePalace: 'Tật Ách',
    plainTitle: 'Sức khỏe, thói quen sinh hoạt và điểm cần giữ',
    plainSummary:
      'Nhắc bạn lưu ý cách cơ thể phản ứng với căng thẳng, giấc ngủ và những nhịp sinh hoạt dễ gây hao sức.',
    lifeHint: 'Giữ nhịp ăn ngủ đều đặn là cách hóa giải nhẹ nhàng và thiết thực nhất.',
  },
  {
    branchIdx: 8,
    branchName: 'Thân',
    samplePalace: 'Thiên Di',
    plainTitle: 'Ra ngoài xã hội, đi xa và cơ hội mới',
    plainSummary:
      'Cho biết bạn thể hiện thế nào khi rời vùng quen thuộc, gặp người mới hoặc chuyển đổi môi trường sống.',
    lifeHint: 'Khi bước ra khỏi lối cũ, quan sát kỹ trước khi cam kết sẽ giúp bạn vững chân.',
  },
  {
    branchIdx: 9,
    branchName: 'Dậu',
    samplePalace: 'Tử Tức',
    plainTitle: 'Con cái, hậu bối và thành quả truyền lại',
    plainSummary:
      'Không chỉ nói về đường con cái mà còn phản ánh cách bạn nuôi dưỡng dự án tâm huyết và thế hệ kế cận.',
    lifeHint: 'Kiên nhẫn và gương mẫu thường tạo ảnh hưởng sâu hơn mọi lời dạy.',
  },
  {
    branchIdx: 10,
    branchName: 'Tuất',
    samplePalace: 'Tài Bạch',
    plainTitle: 'Tiền bạc, cách kiếm và giữ dòng tài chính',
    plainSummary:
      'Cho thấy tư duy sử dụng tiền, nguồn thu dễ bền vững và thói quen chi tiêu khi gặp lúc thuận hay nghịch.',
    lifeHint: 'Giữ kỷ luật tiết kiệm ở lúc thuận giúp bạn thảnh thơi khi gặp đoạn chững.',
  },
  {
    branchIdx: 11,
    branchName: 'Hợi',
    samplePalace: 'Phu Thê',
    plainTitle: 'Hôn nhân, tình cảm gắn bó và cách đồng hành',
    plainSummary:
      'Nói về nhu cầu sẻ chia, kiểu người dễ tạo sự tin cậy và cách hai bên giữ nhịp hòa hợp lâu dài.',
    lifeHint: 'Lắng nghe trước khi muốn giải thích là chìa khóa giữ êm ấm bền lâu.',
  },
] as const;

function getBranchCenterPercent(branchIdx: number): { x: number; y: number } {
  const [col, row] = GRID_POS_BY_BRANCH[branchIdx] ?? [1, 1];
  return {
    x: (col - 0.5) * 25,
    y: (row - 0.5) * 25,
  };
}

export function InteractiveAstrolabePreview() {
  const [selectedBranch, setSelectedBranch] = useState<number>(2); // Default: Dần (Mệnh)

  const relations = useMemo(() => {
    const trineA = (selectedBranch + 4) % 12;
    const trineB = (selectedBranch + 8) % 12;
    const opposite = (selectedBranch + 6) % 12;
    return {
      trineA,
      trineB,
      opposite,
      trineSet: new Set([trineA, trineB]),
    };
  }, [selectedBranch]);

  const activeMeta = BRANCH_PREVIEW_DATA[selectedBranch]!;
  const trineAMeta = BRANCH_PREVIEW_DATA[relations.trineA]!;
  const trineBMeta = BRANCH_PREVIEW_DATA[relations.trineB]!;
  const oppositeMeta = BRANCH_PREVIEW_DATA[relations.opposite]!;

  const sightlineCoords = useMemo(() => {
    const pSelf = getBranchCenterPercent(selectedBranch);
    const pTrineA = getBranchCenterPercent(relations.trineA);
    const pTrineB = getBranchCenterPercent(relations.trineB);
    const pOpp = getBranchCenterPercent(relations.opposite);
    return { pSelf, pTrineA, pTrineB, pOpp };
  }, [selectedBranch, relations]);

  const handleSelectBranch = (branchIdx: number) => {
    setSelectedBranch(branchIdx);
    const audio = sacredAudio as SacredAudioWithChime;
    if (typeof audio.playPalaceChime === 'function') {
      audio.playPalaceChime(branchIdx);
    } else {
      sacredAudio.playWoodblockTap();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, branchIdx: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelectBranch(branchIdx);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleSelectBranch((branchIdx + 1) % 12);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleSelectBranch((branchIdx + 11) % 12);
    }
  };

  return (
    <div
      data-testid="interactive-astrolabe-preview"
      className="vm-iap-shell"
    >
      {/* Left: 4×4 classical 12-palace mini-grid */}
      <div className="vm-iap-grid-wrap">
        <div
          role="group"
          aria-label="Bàn 12 cung tương tác — chạm một cung để xem Tam Phương Tứ Chính"
          className="vm-iap-grid"
        >
          {/* SVG Sightline Overlay linking Tam Phương Tứ Chính */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="vm-iap-sightlines"
          >
            {/* Tam Hợp triangle */}
            <polygon
              points={`${sightlineCoords.pSelf.x},${sightlineCoords.pSelf.y} ${sightlineCoords.pTrineA.x},${sightlineCoords.pTrineA.y} ${sightlineCoords.pTrineB.x},${sightlineCoords.pTrineB.y}`}
              className="vm-iap-line-trine"
            />
            {/* Xung Chiếu opposite axis */}
            <line
              x1={sightlineCoords.pSelf.x}
              y1={sightlineCoords.pSelf.y}
              x2={sightlineCoords.pOpp.x}
              y2={sightlineCoords.pOpp.y}
              className="vm-iap-line-opp"
            />
          </svg>

          {/* 12 Interactive Branch Cells placed using exact classical geometry */}
          {ORDERED_GRID_BRANCHES.map((branchIdx) => {
            const meta = BRANCH_PREVIEW_DATA[branchIdx]!;
            const [col, row] = GRID_POS_BY_BRANCH[branchIdx]!;
            const isSelected = branchIdx === selectedBranch;
            const isTrine = relations.trineSet.has(branchIdx);
            const isOpposite = branchIdx === relations.opposite;

            return (
              <button
                key={branchIdx}
                type="button"
                data-testid={`iap-cell-${branchIdx}`}
                data-selected={isSelected ? 'true' : undefined}
                data-tam-hop={isTrine ? 'true' : undefined}
                data-xung-chieu={isOpposite ? 'true' : undefined}
                aria-pressed={isSelected}
                style={{ gridColumn: col, gridRow: row }}
                className="vm-iap-cell"
                onClick={() => handleSelectBranch(branchIdx)}
                onKeyDown={(e) => handleKeyDown(e, branchIdx)}
              >
                <span className="vm-iap-cell-branch">{meta.branchName}</span>
                <span className="vm-iap-cell-palace">{meta.samplePalace}</span>
                {isSelected && <span className="vm-iap-cell-tag">Chính</span>}
                {!isSelected && isOpposite && <span className="vm-iap-cell-tag vm-iap-cell-tag--opp">Xung</span>}
                {!isSelected && isTrine && <span className="vm-iap-cell-tag vm-iap-cell-tag--trine">Hợp</span>}
                <span className="sr-only">
                  {isSelected
                    ? ' — cung đang chọn'
                    : isOpposite
                      ? ' — cung xung chiếu'
                      : isTrine
                        ? ' — cung tam hợp'
                        : ' — chọn để xem Tam Phương Tứ Chính'}
                </span>
              </button>
            );
          })}

          {/* Center 2×2 Thiên Bàn card */}
          <div className="vm-iap-center" aria-hidden="true">
            <Compass size={16} className="vm-iap-center-icon" />
            <p className="vm-iap-center-kicker">Thiên Bàn mẫu</p>
            <p className="vm-iap-center-title font-classical">
              {activeMeta.samplePalace} · {activeMeta.branchName}
            </p>
            <p className="vm-iap-center-hint">
              Chạm một ô bất kỳ để xem trục Tam Phương Tứ Chính
            </p>
          </div>
        </div>
      </div>

      {/* Right / Below: Live Plain-Vietnamese Insight Card */}
      <div
        className="vm-iap-insight"
        aria-live="polite"
        data-testid="iap-insight-card"
      >
        <div className="vm-iap-insight-head">
          <span className="vm-iap-insight-badge">
            Đang soi cung {activeMeta.samplePalace} ({activeMeta.branchName})
          </span>
          <span className="vm-iap-insight-kicker">Bàn 12 cung tương tác</span>
        </div>

        <h4 className="vm-iap-insight-title">{activeMeta.plainTitle}</h4>
        <p className="vm-iap-insight-body">{activeMeta.plainSummary}</p>

        <p className="vm-iap-insight-note">
          <strong>Gợi ý dễ áp dụng:</strong> {activeMeta.lifeHint}
        </p>

        <div className="vm-iap-links" aria-label="Ba cung chiếu cùng trục">
          <button
            type="button"
            className="vm-iap-link-pill vm-iap-link-pill--opp"
            onClick={() => handleSelectBranch(oppositeMeta.branchIdx)}
          >
            <span className="vm-iap-link-role">Xung chiếu</span>
            <strong>
              {oppositeMeta.samplePalace} ({oppositeMeta.branchName})
            </strong>
          </button>

          <button
            type="button"
            className="vm-iap-link-pill vm-iap-link-pill--trine"
            onClick={() => handleSelectBranch(trineAMeta.branchIdx)}
          >
            <span className="vm-iap-link-role">Tam hợp</span>
            <strong>
              {trineAMeta.samplePalace} ({trineAMeta.branchName})
            </strong>
          </button>

          <button
            type="button"
            className="vm-iap-link-pill vm-iap-link-pill--trine"
            onClick={() => handleSelectBranch(trineBMeta.branchIdx)}
          >
            <span className="vm-iap-link-role">Tam hợp</span>
            <strong>
              {trineBMeta.samplePalace} ({trineBMeta.branchName})
            </strong>
          </button>
        </div>

        <p className="vm-iap-legend">
          <span className="vm-iap-legend-item">
            <i className="vm-iap-dot vm-iap-dot--self" aria-hidden="true" />
            Cung đang chọn
          </span>
          <span className="vm-iap-legend-item">
            <i className="vm-iap-dot vm-iap-dot--trine" aria-hidden="true" />
            Hai cung tam hợp
          </span>
          <span className="vm-iap-legend-item">
            <i className="vm-iap-dot vm-iap-dot--opp" aria-hidden="true" />
            Cung xung chiếu
          </span>
        </p>
      </div>
    </div>
  );
}
