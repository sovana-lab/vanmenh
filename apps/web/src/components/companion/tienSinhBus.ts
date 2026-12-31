export type TienSinhMood =
  | 'greeting'
  | 'thinking'
  | 'explaining'
  | 'auspicious'
  | 'caution'
  | 'grand-auspicious';

export interface TienSinhEventDetail {
  readonly mood: TienSinhMood;
  readonly message?: string;
  readonly durationMs?: number;
}

export type TienSinhMoodListener = (detail: TienSinhEventDetail) => void;
export type ShowMascotListener = (visible: boolean) => void;

export const SHOW_MASCOT_STORAGE_KEY = 'vanmenh.tienSinhVisible.v1';

const AVATAR_MAP: Record<TienSinhMood, string> = {
  greeting: '/brand/tien-sinh-greeting.webp',
  thinking: '/brand/tien-sinh-thinking.webp',
  explaining: '/brand/tien-sinh-explaining.webp',
  auspicious: '/brand/tien-sinh-auspicious.webp',
  caution: '/brand/tien-sinh-caution.webp',
  'grand-auspicious': '/brand/tien-sinh-grand-auspicious.webp',
};

const AVATAR_160_MAP: Record<TienSinhMood, string> = {
  greeting: '/brand/tien-sinh-greeting-160.webp',
  thinking: '/brand/tien-sinh-thinking-160.webp',
  explaining: '/brand/tien-sinh-explaining-160.webp',
  auspicious: '/brand/tien-sinh-auspicious-160.webp',
  caution: '/brand/tien-sinh-caution-160.webp',
  'grand-auspicious': '/brand/tien-sinh-grand-auspicious-160.webp',
};

const MOOD_LABEL_MAP: Record<TienSinhMood, string> = {
  greeting: 'Tiên Sinh chào đón',
  thinking: 'Tiên Sinh đang suy ngẫm',
  explaining: 'Tiên Sinh đang luận giải',
  auspicious: 'Điềm lành thuận thời',
  caution: 'Điểm cần lưu ý',
  'grand-auspicious': 'Đại cát khai vận',
};

const listeners = new Set<TienSinhMoodListener>();
const showMascotListeners = new Set<ShowMascotListener>();
let lastMoodEvent: TienSinhEventDetail | null = null;
let storageListenerAttached = false;

export function getTienSinhAvatar(mood: TienSinhMood): string {
  return AVATAR_MAP[mood] ?? AVATAR_MAP.greeting;
}

export function getTienSinhAvatar160(mood: TienSinhMood): string {
  return AVATAR_160_MAP[mood] ?? AVATAR_160_MAP.greeting;
}

export function getTienSinhAvatarSrcSet(mood: TienSinhMood): string {
  const url160 = getTienSinhAvatar160(mood);
  const url320 = getTienSinhAvatar(mood);
  return `${url160} 160w, ${url320} 320w`;
}

export function getTienSinhMoodLabel(mood: TienSinhMood): string {
  return MOOD_LABEL_MAP[mood] ?? MOOD_LABEL_MAP.greeting;
}

export function emitTienSinhMood(
  mood: TienSinhMood,
  message?: string,
  durationMs?: number,
): void {
  const detail: TienSinhEventDetail = {
    mood,
    ...(typeof message === 'string' && message.trim() ? { message: message.trim() } : {}),
    ...(typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs > 0
      ? { durationMs }
      : {}),
  };
  lastMoodEvent = detail;
  for (const listener of listeners) {
    try {
      listener(detail);
    } catch {
      // Isolate subscriber errors so companion updates never crash callers
    }
  }
}

export function subscribeTienSinhMood(listener: TienSinhMoodListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLastTienSinhMood(): TienSinhEventDetail | null {
  return lastMoodEvent;
}

export function readShowMascot(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SHOW_MASCOT_STORAGE_KEY);
    if (raw === 'false' || raw === '0' || raw === 'hidden') return false;
    return true;
  } catch {
    return true;
  }
}

function notifyShowMascotListeners(visible: boolean): void {
  for (const listener of showMascotListeners) {
    try {
      listener(visible);
    } catch {
      // Isolate subscriber errors
    }
  }
}

function ensureShowMascotStorageListener(): void {
  if (storageListenerAttached || typeof window === 'undefined') return;
  storageListenerAttached = true;
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key === SHOW_MASCOT_STORAGE_KEY || event.key === null) {
      notifyShowMascotListeners(readShowMascot());
    }
  });
}

export function writeShowMascot(visible: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SHOW_MASCOT_STORAGE_KEY, visible ? 'true' : 'false');
    } catch {
      // Ignore private-mode / quota errors
    }
  }
  notifyShowMascotListeners(Boolean(visible));
}

export function subscribeShowMascot(listener: ShowMascotListener): () => void {
  ensureShowMascotStorageListener();
  showMascotListeners.add(listener);
  return () => {
    showMascotListeners.delete(listener);
  };
}

export function clearTienSinhBusForTests(): void {
  listeners.clear();
  showMascotListeners.clear();
  lastMoodEvent = null;
}
