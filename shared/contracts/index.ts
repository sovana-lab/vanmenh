/**
 * ADR-001 Shared Contract Barrel (Tier 0).
 * This is the ONLY entrypoint under `shared/` that browser code (`apps/web/src/`)
 * is permitted to import.
 */
export * from './groundedReadingTypes.js';
export * from './readingDocument.js';
export * from './readingDraftV2.js';
export * from './birthInput.js';
export * from './corpusRegistry.js';
