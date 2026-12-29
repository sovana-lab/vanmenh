export type TienSinhMood = 'greeting' | 'thinking' | 'explaining' | 'auspicious' | 'caution';

export interface TienSinhEventDetail {
  readonly mood: TienSinhMood;
  readonly message?: string;
  readonly durationMs?: number;
}

export type TienSinhMoodListener = (detail: TienSinhEventDetail) => void;

const AVATAR_MAP: Record<TienSinhMood, string> = {
  greeting: '/brand/tien-sinh-greeting.webp',
  thinking: '/brand/tien-sinh-thinking.webp',
  explaining: '/brand/tien-sinh-explaining.webp',
  auspicious: '/brand/tien-sinh-auspicious.webp',
  caution: '/brand/tien-sinh-thinking.webp',
};

const MOOD_LABEL_MAP: Record<TienSinhMood, string> = {
  greeting: 'Tiên Sinh chào đón',
  thinking: 'Tiên Sinh đang suy ngẫm',
  explaining: 'Tiên Sinh đang luận giải',
  auspicious: 'Điềm lành thuận thời',
  caution: 'Điểm cần lưu ý',
};

const listeners = new Set<TienSinhMoodListener>();
let lastMoodEvent: TienSinhEventDetail | null = null;

export function getTienSinhAvatar(mood: TienSinhMood): string {
  return AVATAR_MAP[mood] ?? AVATAR_MAP.greeting;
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

export function clearTienSinhBusForTests(): void {
  listeners.clear();
  lastMoodEvent = null;
}
