/**
 * Per-asset lazy loaders for Remote MCP v2.
 * Thin composite facade over PR A2's 6 canonical lazy loaders in `api/_lib/data.ts`
 * so `getDataAssetLoadState()` stays unified while avoiding kb/vanmenh_rules.json (2.51 MB)
 * or question_bank.json on lightweight GIS, calendar, fast compileChartIR drill-down,
 * I Ching, or Western/Vedic tool paths.
 */
import {
  ensureGeoTimeReady as ensureDataGeoTimeReady,
  ensureKernelReady as ensureDataKernelReady,
  ensureRectificationReady as ensureDataRectificationReady,
  ensureServerDataReady,
  ensureSolverReady as ensureDataSolverReady,
  ensureZhouyiReady as ensureDataZhouyiReady,
} from '../data.js';

export async function ensureGeoTimeReady(): Promise<void> {
  return ensureDataGeoTimeReady();
}

export async function ensureKernelReady(): Promise<void> {
  await Promise.all([ensureDataGeoTimeReady(), ensureDataKernelReady()]);
}

export async function ensureSolverReady(): Promise<void> {
  await Promise.all([ensureKernelReady(), ensureDataSolverReady()]);
}

export async function ensureZhouyiReady(): Promise<void> {
  await Promise.all([ensureKernelReady(), ensureDataZhouyiReady()]);
}

export async function ensureRectificationReady(): Promise<void> {
  await Promise.all([ensureSolverReady(), ensureDataRectificationReady()]);
}

export async function ensureFullServerReady(): Promise<void> {
  return ensureServerDataReady();
}
