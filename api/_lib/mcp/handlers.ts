/**
 * Thin barrel/dispatcher for all Remote MCP v2 tools.
 * Domain implementations live in ./handlers/{ziwei,bazi,qimen,west,trachNhat}.ts.
 */
import { ALLOWED_MCP_TOOL_ARG_KEYS } from './registry.js';
import {
  handleAnalyzeHopBanSynastry,
  handleCastLiuyaoIching,
} from './handlers/bazi.js';
import { handleCastQimenChart } from './handlers/qimen.js';
import {
  parseSchoolMode,
  sanitizeToolErrorMessage,
  toolError,
  validateMcpToolParams,
  type McpToolCallOutcome,
} from './handlers/shared.js';
import {
  handleConvertVietnamCalendar,
  handleFindAuspiciousDates,
  handleResolveVietnamLocation,
} from './handlers/trachNhat.js';
import {
  handleCastVedicChart,
  handleCastWesternNatal,
  handleComputeProfections,
  handleComputeSynastry,
  handleComputeTransits,
} from './handlers/west.js';
import {
  handleAskZiweiMaster,
  handleCastZiweiBaziChart,
  handleGetGroundedReading,
  handleInspectZiweiDetail,
  handleRectifyBirthHour,
  handleRectifyFromLifeEvents,
  handleSweepYears,
  handleVerifyOrReconstructChart,
} from './handlers/ziwei.js';

export type { McpToolCallOutcome };
export { parseSchoolMode };

const TOOL_DISPATCH: Readonly<
  Record<string, (args: Record<string, unknown>) => Promise<McpToolCallOutcome>>
> = {
  cast_ziwei_bazi_chart: handleCastZiweiBaziChart,
  inspect_ziwei_detail: handleInspectZiweiDetail,
  get_grounded_reading: handleGetGroundedReading,
  rectify_birth_hour: handleRectifyBirthHour,
  sweep_years: handleSweepYears,
  ask_ziwei_master: handleAskZiweiMaster,
  verify_or_reconstruct_chart: handleVerifyOrReconstructChart,
  analyze_hop_ban_synastry: handleAnalyzeHopBanSynastry,
  cast_liuyao_iching: handleCastLiuyaoIching,
  cast_qimen_chart: handleCastQimenChart,
  resolve_vietnam_location: handleResolveVietnamLocation,
  convert_vietnam_calendar: handleConvertVietnamCalendar,
  find_auspicious_dates: handleFindAuspiciousDates,
  cast_western_natal: handleCastWesternNatal,
  compute_transits: handleComputeTransits,
  compute_synastry: handleComputeSynastry,
  compute_profections: handleComputeProfections,
  cast_vedic_chart: handleCastVedicChart,
  rectify_from_life_events: handleRectifyFromLifeEvents,
};

export async function executeMcpTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  try {
    if (Object.prototype.hasOwnProperty.call(ALLOWED_MCP_TOOL_ARG_KEYS, toolName)) {
      const paramError = validateMcpToolParams(toolName, args);
      if (paramError) return toolError(paramError);
    }
    const handler = TOOL_DISPATCH[toolName];
    if (handler) {
      return await handler(args);
    }
    return {
      ok: false,
      isToolError: false,
      rpcCode: -32602,
      message: `Unknown MCP tool: ${toolName.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64) || '(empty)'}`,
    };
  } catch (err) {
    const rawMessage =
      err instanceof Error && typeof err.message === 'string' ? err.message.trim() : '';
    const hasSystemCode = Boolean(
      err && typeof err === 'object' && 'code' in err && (err as { code?: unknown }).code,
    );
    const isSafeValidationError =
      err instanceof Error &&
      (err.constructor === Error || err.name === 'McpValidationError') &&
      !hasSystemCode &&
      rawMessage.length > 0 &&
      !rawMessage.includes('\n') &&
      !rawMessage.includes('\r') &&
      !/\b(?:RECT_TOKEN_SECRET|ENHANCE_TOKEN_SECRET|GITHUB_FEEDBACK_TOKEN|GEMINI_API_KEY|UPSTASH_REDIS|ENOENT|EACCES|EPERM|WASM|panicked)\b/i.test(
        rawMessage,
      ) &&
      !/\b[A-Z][A-Z0-9_]{3,}_(?:SECRET|TOKEN|KEY|PASSWORD|CREDENTIAL)\b/.test(rawMessage) &&
      (err.name === 'McpValidationError' ||
        /^(?:Missing required |Field '|Invalid |Unknown parameter|Unknown electional activity|Date range spans |endDate |Lunar month |Unable to resolve Vietnam location|Western\/Vedic chart requires |Provide |Birth input must be |Input must be |Date must be |Timestamp year must fall |Unable to resolve coordinates for location |(?:transitUtcIso|transitDate|targetUtcIso|ayanamsa) must be )/.test(
          rawMessage,
        ));
    if (isSafeValidationError) {
      return toolError(sanitizeToolErrorMessage(rawMessage, 240));
    }
    console.error(
      '[VANMENH_MCP_INTERNAL_ERROR]',
      toolName.replace(/[\u0000-\u001F\u007F-\u009F]/gu, '').slice(0, 64),
      err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    );
    return toolError('Internal deterministic engine error.');
  }
}
