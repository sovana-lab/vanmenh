import { createElement, lazy, type ComponentProps, type ComponentType } from 'react';

const resetFailedModulesCallbacks = new Set<() => void>();

/**
 * Reset every lazy module wrapper whose last import attempt rejected so an
 * ErrorBoundary retry re-invokes the underlying dynamic import instead of
 * re-throwing React.lazy's cached rejection.
 */
export function resetFailedLazyModules(): void {
  for (const reset of resetFailedModulesCallbacks) {
    reset();
  }
}

/**
 * Wrap `React.lazy` with transient failure retries and ErrorBoundary reset support.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retries = 1,
): ComponentType<ComponentProps<T>> {
  let hasFailed = false;

  const loadWithRetry = async (): Promise<{ default: T }> => {
    const maxAttempts = Math.max(0, Math.floor(retries)) + 1;
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        const mod = await importer();
        hasFailed = false;
        return mod;
      } catch (error) {
        lastError = error;
        if (attempt + 1 < maxAttempts) {
          const isTest =
            typeof import.meta !== 'undefined' &&
            (import.meta as { env?: { MODE?: string } }).env?.MODE === 'test';
          if (!isTest) {
            await new Promise<void>((resolve) => {
              setTimeout(resolve, 150);
            });
          }
        }
      }
    }

    hasFailed = true;
    throw lastError;
  };

  let currentLazy = lazy(loadWithRetry);

  resetFailedModulesCallbacks.add(() => {
    if (hasFailed) {
      hasFailed = false;
      currentLazy = lazy(loadWithRetry);
    }
  });

  function LazyWithRetry(props: ComponentProps<T>) {
    return createElement(currentLazy as ComponentType<ComponentProps<T>>, props);
  }
  LazyWithRetry.displayName = 'LazyWithRetry';

  return LazyWithRetry;
}
