import { runTiersCli } from './tiers/index.mjs';

runTiersCli(process.argv.slice(2), 'acceptance-ux').catch((err) => {
  console.error('[acceptance-ux] FATAL:', err);
  process.exit(1);
});
