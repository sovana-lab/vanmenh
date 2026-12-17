import { type ComponentType, Suspense } from 'react';
import { lazyWithRetry } from '../../lib/lazyWithRetry';
import { ChunkErrorBoundary } from '../ChunkErrorBoundary';
import type { BirthProfileFormProps } from './BirthProfileForm';

let cachedForm: ComponentType<BirthProfileFormProps> | null = null;

const LazyForm = lazyWithRetry(() =>
  import('./BirthProfileForm').then((m) => {
    cachedForm = m.BirthProfileForm;
    return { default: m.BirthProfileForm };
  }),
);

// Preload once in Vitest so synchronous Landing/Step1 tests keep passing;
// Vite replaces import.meta.env.PROD with true and Rollup tree-shakes this out of production builds.
if (
  !import.meta.env.PROD &&
  import.meta.env.MODE === 'test' &&
  !(globalThis as { __VM_DISABLE_TEST_FORM_PRELOAD__?: boolean }).__VM_DISABLE_TEST_FORM_PRELOAD__
) {
  cachedForm = (await import('./BirthProfileForm')).BirthProfileForm;
}

export function LazyBirthProfileForm(props: BirthProfileFormProps) {
  const FormComponent = cachedForm ?? LazyForm;
  return (
    <ChunkErrorBoundary fallbackTitle="Không thể tải biểu mẫu lập lá số">
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="p-6 text-center text-sm text-[var(--ink-muted)]"
          >
            Đang tải biểu mẫu lập lá số…
          </div>
        }
      >
        <FormComponent {...props} />
      </Suspense>
    </ChunkErrorBoundary>
  );
}

export default LazyBirthProfileForm;
