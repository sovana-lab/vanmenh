/* tslint:disable */
/* eslint-disable */

export class SovanaWasmEngine {
    free(): void;
    [Symbol.dispose](): void;
    analyzeZiweiMultiLayerSihua(input_json: string): string;
    answerQuestion(input_json: string): string;
    canonicalJson(input_json: string): string;
    castBaziChart(input_json: string): string;
    castDivinationAtInstant(input_json: string): string;
    castLiuyaoChart(input_json: string): string;
    castWesternNatal(input_json: string): string;
    castZiweiChart(input_json: string): string;
    compileChartIR(input_json: string): string;
    compileJyotishChart(input_json: string): string;
    computeEmpiricalForks(input_json: string): string;
    computeExpertPalaceScores(ziwei_chart_json: string): string;
    computeInvariantIntersection(input_json: string): string;
    computeLunarReturn(input_json: string): string;
    computeMigrationAzimuth(input_json: string): string;
    computeProfections(input_json: string): string;
    computeSexagenaryPillars(input_json: string): string;
    computeSolarReturn(input_json: string): string;
    computeSynastry(input_json: string): string;
    computeTransits(input_json: string): string;
    computeTrueSolarTime(input_json: string): string;
    convertLunarToSolar(input_json: string): string;
    createInitialRectificationState(options_json: string): string;
    createRectificationSessionFromCharts(input_json: string): string;
    deriveMaiHoaLines(temporal_json: string): string;
    detectDinhTapCuc(input_json: string): string;
    detectStructuredPatterns(ziwei_chart_json: string): string;
    engineInfoJson(): string;
    evaluateElectionalDay(input_json: string): string;
    evaluateHopBan(input_json: string): string;
    evaluateRulesDAG(input_json: string): string;
    findAuspiciousDates(input_json: string): string;
    getLunarYearLeapInfo(input_json: string): string;
    getLuuNguyetStemIndex(input_json: string): string;
    getLuuThoiStemIndex(input_json: string): string;
    listProvinces34(): string;
    listProvinces63(): string;
    loadWesternEphemeris(svneph02_bin: Uint8Array | number[]): void;
    lunarToSolar(input_json: string): string;
    map34To63(id_or_name: string): string;
    map63To34(code_or_name: string): string;
    constructor(ephemeris_bin: Uint8Array | number[], geo_json: Uint8Array | number[], tz_regimes_json: Uint8Array | number[], electional_json: Uint8Array | number[], nam_phai_json: Uint8Array | number[], toan_thu_json: Uint8Array | number[], bac_phai_json: Uint8Array | number[], bazi_json: Uint8Array | number[], liuyao_json: Uint8Array | number[], patterns_json: Uint8Array | number[], sample_rules_json: Uint8Array | number[], terminology_json: Uint8Array | number[], rectification_questions_json: Uint8Array | number[]);
    normalizeBirthTemporal(input_json: string): string;
    resolveHistoricalTimezone(query_json: string): string;
    resolveLocation(query_json: string): string;
    selectNextQuestion(input_json: string): string;
    sha256Canonical(input_json: string): string;
    solarToLunar(input_json: string): string;
}

/**
 * Lightweight West-only WASM engine requiring only `svneph02_1900_2100.bin` (~40ms cold-start).
 */
export class SovanaWestWasmEngine {
    free(): void;
    [Symbol.dispose](): void;
    castWesternNatal(input_json: string): string;
    compileJyotishChart(input_json: string): string;
    computeLunarReturn(input_json: string): string;
    computeProfections(input_json: string): string;
    computeSolarReturn(input_json: string): string;
    computeSynastry(input_json: string): string;
    computeTransits(input_json: string): string;
    engineInfoJson(): string;
    constructor(svneph02_bin: Uint8Array | number[]);
}

export function canonicalJson(input_json: string): string;

export function sha256Canonical(input_json: string): string;
