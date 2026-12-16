/**
 * Per-asset lazy loaders for Remote MCP v2.
 * Avoids loading kb/vanmenh_rules.json (2.51 MB) or question_bank.json on lightweight
 * GIS, calendar, fast compileChartIR drill-down, I Ching, or Western/Vedic tool paths.
 */
import { getSovanaWasmEngine } from 'sovana-geo-time';
import { preloadGeoTimeData } from 'sovana-geo-time/data';
import { preloadKernelData } from 'sovana-kernel/data';
import { preloadSolverData } from 'sovana-solver/data';
import {
  ensureServerDataReady,
  getRectificationQuestions,
  getZhouyiHexagramMap,
} from '../data.js';

let geoTimePromise: Promise<void> | null = null;
let kernelPromise: Promise<void> | null = null;
let solverPromise: Promise<void> | null = null;
let zhouyiPromise: Promise<void> | null = null;
let rectificationPromise: Promise<void> | null = null;

export async function ensureGeoTimeReady(): Promise<void> {
  if (!geoTimePromise) {
    geoTimePromise = preloadGeoTimeData()
      .then(() => {
        getSovanaWasmEngine();
      })
      .catch((err) => {
        geoTimePromise = null;
        throw err;
      });
  }
  return geoTimePromise;
}

export async function ensureKernelReady(): Promise<void> {
  if (!kernelPromise) {
    kernelPromise = Promise.all([ensureGeoTimeReady(), preloadKernelData()])
      .then(() => undefined)
      .catch((err) => {
        kernelPromise = null;
        throw err;
      });
  }
  return kernelPromise;
}

export async function ensureSolverReady(): Promise<void> {
  if (!solverPromise) {
    solverPromise = Promise.all([ensureKernelReady(), preloadSolverData()])
      .then(() => undefined)
      .catch((err) => {
        solverPromise = null;
        throw err;
      });
  }
  return solverPromise;
}

export async function ensureZhouyiReady(): Promise<void> {
  if (!zhouyiPromise) {
    zhouyiPromise = ensureKernelReady()
      .then(() => {
        getZhouyiHexagramMap();
      })
      .catch((err) => {
        zhouyiPromise = null;
        throw err;
      });
  }
  return zhouyiPromise;
}

export async function ensureRectificationReady(): Promise<void> {
  if (!rectificationPromise) {
    rectificationPromise = ensureSolverReady()
      .then(() => {
        getRectificationQuestions();
      })
      .catch((err) => {
        rectificationPromise = null;
        throw err;
      });
  }
  return rectificationPromise;
}

export async function ensureFullServerReady(): Promise<void> {
  return ensureServerDataReady();
}
