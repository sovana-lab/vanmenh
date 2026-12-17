import { useEffect, useRef, useState } from 'react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { createBlankBirthProfile, mergeBirthProfileUpdate, type BirthProfileState } from '../../lib/urlState';
import type { WebTemporalViewModel } from '../../types/viewModels';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';
import { BirthProfileForm } from './BirthProfileForm';

export interface BirthProfileDialogProps {
  open: boolean;
  mode: 'new' | 'edit';
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  showScholarlyXRay?: boolean;
  onOpenChange: (open: boolean) => void;
  onCommitProfile: (nextProfile: BirthProfileState, targetStep: 2 | 3) => void;
}

export function BirthProfileDialog({
  open,
  mode,
  profile,
  temporal,
  isLunarDivergentVnCn,
  showScholarlyXRay = false,
  onOpenChange,
  onCommitProfile,
}: BirthProfileDialogProps) {
  const isDesktop = useIsDesktop();
  const [draft, setDraft] = useState<BirthProfileState>(() =>
    mode === 'new' ? createBlankBirthProfile() : { ...profile },
  );
  const draftRef = useRef<BirthProfileState>(draft);
  draftRef.current = draft;

  useEffect(() => {
    if (!open) return;
    const next = mode === 'new' ? createBlankBirthProfile() : { ...profile };
    draftRef.current = next;
    setDraft(next);
  }, [open, mode, profile]);

  const title = mode === 'new' ? 'Lập hồ sơ lá số mới' : 'Chỉnh sửa thông tin lá số';
  const subtitle =
    mode === 'new'
      ? 'Nhập thông tin ngày giờ sinh mới mà không làm gián đoạn phiên xem hiện tại.'
      : 'Cập nhật ngày giờ sinh, múi giờ hoặc nơi sinh và an sao lại tức thì.';

  const draftSolarIso = `${String(draft.year).padStart(4, '0')}-${String(draft.month).padStart(2, '0')}-${String(draft.day).padStart(2, '0')}`;
  const temporalIsoDate = temporal?.inputEcho?.isoWallClock?.slice(0, 10) ?? '';
  const showAlignedTemporal =
    mode === 'edit' &&
    draft.hasBirthDate !== false &&
    Boolean(temporal) &&
    temporalIsoDate === draftSolarIso;

  const body = (
    <BirthProfileForm
      variant="dialog"
      profile={draft}
      temporal={showAlignedTemporal ? temporal : null}
      isLunarDivergentVnCn={showAlignedTemporal ? isLunarDivergentVnCn : false}
      showScholarlyXRay={showScholarlyXRay}
      onUpdateProfile={(patch) => {
        const next = mergeBirthProfileUpdate(draftRef.current, patch);
        draftRef.current = next;
        setDraft(next);
      }}
      onSelectPreset={(preset) => {
        const next = { ...preset, hasBirthDate: true, hasBirthTime: true };
        draftRef.current = next;
        setDraft(next);
      }}
      onProceedStep2={() => {
        onCommitProfile({ ...draftRef.current, hasBirthDate: true }, 2);
        onOpenChange(false);
      }}
      onSkipToStep3={() => {
        onCommitProfile({ ...draftRef.current, hasBirthDate: true }, 3);
        onOpenChange(false);
      }}
    />
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[560px]" closeLabel="Đóng hộp thoại hồ sơ">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{subtitle}</DialogDescription>
          </DialogHeader>
          <div className="pt-3">{body}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent data-testid="birth-profile-vaul-drawer">
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{subtitle}</DrawerDescription>
        </DrawerHeader>
        <div className="pt-3 pb-2">{body}</div>
      </DrawerContent>
    </Drawer>
  );
}

export default BirthProfileDialog;
