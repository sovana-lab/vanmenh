import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import { vanmenhWasm } from './wasmDispatch.js';

export interface ServerThienThoiPayload {
  solarDate: string;
  lunarDate: string;
  canChiYear: string;
  canChiMonth: string;
  canChiDay: string;
  canChiHour: string;
  solarTerm: string;
  shichenLabel: string;
  solarDateLabel: string;
  lunarDateLabel: string;
  yearCanChiVi: string;
  monthCanChiVi: string;
  dayCanChiVi: string;
  hourCanChiVi: string;
  solarTermVi: string;
  shichenBranch: number;
  shichenNameVi: string;
  auspiciousGuidanceVi: string;
  temporal: NormalizedBirthTemporal | null;
}

export function computeServerThienThoi(nowMs = Date.now()): ServerThienThoiPayload {
  return vanmenhWasm<ServerThienThoiPayload>('helpers.thienThoi', { nowMs: Math.trunc(nowMs) });
}
