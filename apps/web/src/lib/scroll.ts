export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
}

export function getPreferredScrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

export function scrollWithReducedMotion(
  target: Window | Element | null | undefined,
  options?: {
    top?: number;
    left?: number;
    block?: ScrollLogicalPosition;
    inline?: ScrollLogicalPosition;
  },
): void {
  if (!target) return;
  const behavior = getPreferredScrollBehavior();
  if ('scrollIntoView' in target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({
      block: options?.block ?? 'start',
      inline: options?.inline,
      behavior,
    });
  } else if ('scrollTo' in target && typeof target.scrollTo === 'function') {
    target.scrollTo({
      top: options?.top ?? 0,
      left: options?.left ?? 0,
      behavior,
    });
  }
}
