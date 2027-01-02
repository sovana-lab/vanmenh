import { normalizeBirthTemporal } from 'sovana-geo-time';
import type { QimenWasmChart } from '../../qimenAnalysis.js';
import { callQimenWasmFromTemporal } from '../../westEngine.js';
import { normalizeBirthInputV2 } from '../birthInputNormalizer.js';
import { ensureGeoTimeReady } from '../lazyLoaders.js';
import { resolveMcpQimenAnalysis } from '../qimenMcpIntents.js';
import { okResult, toolError, type McpToolCallOutcome } from './shared.js';

export async function handleCastQimenChart(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureGeoTimeReady();
  const norm = normalizeBirthInputV2(args, { defaultLocation: 'Hà Nội' });
  if (!norm.ok) return toolError(norm.message);
  if (!norm.value.hourKnown) {
    return toolError('cast_qimen_chart requires an explicit hour/time.');
  }
  const bi = norm.value.birthInput;
  const temporal = normalizeBirthTemporal({
    year: bi.year,
    month: bi.month,
    day: bi.day,
    hour: bi.hour,
    minute: bi.minute,
    second: norm.value.second,
    location: norm.value.locationQuery,
    ...(norm.value.ianaTimeZone ? { ianaTimeZone: norm.value.ianaTimeZone } : {}),
    calendarMode: bi.calendarMode,
    leapMonthPolicy: bi.leapMonthPolicy,
    lateZiPolicy: bi.lateZiPolicy,
    timeMode: bi.timeMode,
  });
  const chart = callQimenWasmFromTemporal(temporal) as unknown as QimenWasmChart;
  const resolvedQimen = resolveMcpQimenAnalysis(chart, args.intent);
  if (!resolvedQimen.ok) {
    return toolError(resolvedQimen.message);
  }
  return okResult('cast_qimen_chart', {
    ...chart,
    intent: resolvedQimen.intent,
    qimenAnalysis: resolvedQimen.qimenAnalysis,
  });
}
