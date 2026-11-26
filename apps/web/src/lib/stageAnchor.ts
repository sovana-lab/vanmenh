/**
 * Zero-rerender DOM-to-WebGL spatial stage anchor & zero-network diagnostics bridge.
 * Eliminates duplicated CSS pixel math inside Three.js camera rigs and provides
 * deterministic screen-space bounding-box telemetry for automated occlusion audits.
 */

export interface StageSlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  visible: boolean;
  /** True when the slot is active & visible (area > 0 inside viewport). */
  inViewport: boolean;
  updatedAt: number;
}

export interface Hero3DMetrics {
  realm: string;
  stageRect: { left: number; top: number; width: number; height: number } | null;
  heroBox2D: {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  } | null;
  viewport: { width: number; height: number };
  frameloopState: 'active' | 'idle' | 'suspended';
  textureCacheSize: number;
  updatedAt: number;
}

export interface SanctuaryDiagSnapshot {
  activeRealm: string;
  isCalibrationOpen: boolean;
  layoutMode: 'desktop-split' | 'desktop-threshold' | 'mobile-stage' | 'mobile-workspace';
  qualityTier: string;
  frameloopState: 'active' | 'idle' | 'suspended';
  viewport: { width: number; height: number; dpr: number };
  stageRect: StageSlotRect | null;
  contextLossCount: number;
  contextRestoredCount: number;
  textureCacheSize: number;
  fontsLoaded: string[];
  events: Array<{ ts: number; kind: string; detail: string }>;
}

const currentSlotRef: { rect: StageSlotRect | null; element: HTMLElement | null } = {
  rect: null,
  element: null,
};
const stageSlotListeners = new Set<(rect: StageSlotRect | null) => void>();

export function subscribeStageSlotRect(fn: (rect: StageSlotRect | null) => void): () => void {
  stageSlotListeners.add(fn);
  return () => {
    stageSlotListeners.delete(fn);
  };
}

function notifyStageSlotListeners(): void {
  for (const fn of stageSlotListeners) {
    fn(currentSlotRef.rect);
  }
}

let invalidateCallback: (() => void) | null = null;
let wakeUntilMs = 0;
let suspendedReasons = new Set<string>();
let stageCollapsedMobile = false;

const diagState: SanctuaryDiagSnapshot = {
  activeRealm: 'thien-thoi',
  isCalibrationOpen: false,
  layoutMode: 'desktop-threshold',
  qualityTier: 'unknown',
  frameloopState: 'active',
  viewport: { width: 0, height: 0, dpr: 1 },
  stageRect: null,
  contextLossCount: 0,
  contextRestoredCount: 0,
  textureCacheSize: 0,
  fontsLoaded: [],
  events: [],
};

function syncWindowGlobals(): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    __vmDiag?: SanctuaryDiagSnapshot;
  };
  w.__vmDiag = diagState;
}

export function recordSanctuaryEvent(kind: string, detail: string): void {
  diagState.events.push({ ts: Date.now(), kind, detail });
  if (diagState.events.length > 40) {
    diagState.events.splice(0, diagState.events.length - 40);
  }
  syncWindowGlobals();
}

export function updateSanctuaryDiag(patch: Partial<SanctuaryDiagSnapshot>): void {
  Object.assign(diagState, patch);
  syncWindowGlobals();
}

export function publishHero3DMetrics(metrics: Hero3DMetrics): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    __VANMENH_3D_METRICS__?: Hero3DMetrics;
  };
  w.__VANMENH_3D_METRICS__ = metrics;
}

export function registerSanctuaryInvalidator(fn: (() => void) | null): void {
  invalidateCallback = fn;
}

/**
 * Wake the demand-driven 3D render loop for `durationMs` (e.g. during realm transitions,
 * pointer drag, coin toss, or seal charge).
 */
export function wakeSanctuaryLoop(durationMs = 900): void {
  const target = performance.now() + durationMs;
  if (target > wakeUntilMs) {
    wakeUntilMs = target;
  }
  if (suspendedReasons.size === 0) {
    invalidateCallback?.();
  }
}

export function getSanctuaryWakeUntilMs(): number {
  return wakeUntilMs;
}

export function setSanctuarySuspendReason(reason: string, active: boolean): void {
  const prevSize = suspendedReasons.size;
  if (active) {
    suspendedReasons.add(reason);
  } else {
    suspendedReasons.delete(reason);
  }
  if (prevSize !== suspendedReasons.size) {
    if (suspendedReasons.size === 0) {
      wakeSanctuaryLoop(450);
    }
    diagState.frameloopState =
      suspendedReasons.size > 0
        ? 'suspended'
        : performance.now() < wakeUntilMs
          ? 'active'
          : 'idle';
    syncWindowGlobals();
  }
}

export function isSanctuarySuspended(): boolean {
  return suspendedReasons.size > 0;
}

export function setMobileStageCollapsed(collapsed: boolean): void {
  stageCollapsedMobile = collapsed;
  setSanctuarySuspendReason('mobile-collapsed', collapsed);
}

export function isMobileStageCollapsed(): boolean {
  return stageCollapsedMobile;
}

export function measureStageSlotElement(el: HTMLElement | null): StageSlotRect | null {
  if (typeof window === 'undefined' || !el) return null;
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const visible = r.width > 16 && r.height > 16;
  const intersectW = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
  const intersectH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
  const inViewport = visible && intersectW > 16 && intersectH > 32;
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
    viewportWidth: vw,
    viewportHeight: vh,
    visible,
    inViewport,
    updatedAt: performance.now(),
  };
}

export function setStageSlotElement(el: HTMLElement | null): void {
  currentSlotRef.element = el;
  currentSlotRef.rect = measureStageSlotElement(el);
  diagState.stageRect = currentSlotRef.rect;
  syncWindowGlobals();
  notifyStageSlotListeners();
  wakeSanctuaryLoop(650);
}

export function refreshStageSlotRect(): StageSlotRect | null {
  if (!currentSlotRef.element) {
    currentSlotRef.rect = null;
    diagState.stageRect = null;
    return null;
  }
  const next = measureStageSlotElement(currentSlotRef.element);
  currentSlotRef.rect = next;
  diagState.stageRect = next;
  return next;
}

export function getStageSlotRect(): StageSlotRect | null {
  return currentSlotRef.rect;
}
