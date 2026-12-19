#!/usr/bin/env node
/**
 * Validator for the Lịch Vạn Niên almanac dataset (kb/almanac/data).
 *
 * Checks shape, counts, date continuity (1930-01-01 .. 2029-12-31, no gaps,
 * no duplicates), NFC-normalised text, and that every ngay-le row points at a
 * real văn khấn id. Exit code 1 on the first failed invariant.
 *
 * Usage: node kb/almanac/validate.mjs [--quiet]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, 'data');
const quiet = process.argv.includes('--quiet');
const errors = [];
const fail = (m) => errors.push(m);

const read = (rel) => JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8'));

function isNfc(s) {
  return typeof s === 'string' && s === s.normalize('NFC');
}

function walkStrings(value, label, out) {
  if (typeof value === 'string') {
    if (!isNfc(value)) out.push(label);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => walkStrings(v, `${label}[${i}]`, out));
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walkStrings(v, `${label}.${k}`, out);
  }
  return out;
}

const meta = read('_meta.json');
if (meta?.source !== 'com.hdviet.lichvannien.tuvi209.apk') fail('meta.source mismatch');
if (!/^[0-9a-f]{64}$/.test(meta?.sourceSha256 ?? '')) fail('meta.sourceSha256 missing');

// ------------------------------------------------------------------ days
const expectYears = [];
for (let y = 1930; y <= 2029; y += 1) expectYears.push(String(y));
if (JSON.stringify(meta?.counts?.years) !== JSON.stringify(expectYears)) {
  fail(`year list mismatch: expected 100 years 1930..2029, got ${meta?.counts?.years?.length}`);
}

let dayTotal = 0;
let prevDate = '';
for (const y of expectYears) {
  const file = read(`days/${y}.json`);
  if (file.year !== Number(y)) fail(`days/${y}.json has year=${file.year}`);
  if (!Array.isArray(file.days) || !file.days.length) {
    fail(`days/${y}.json empty`);
    continue;
  }
  let lastIso = '';
  for (const d of file.days) {
    dayTotal += 1;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date ?? '')) fail(`bad date ${d.date} in ${y}`);
    if (!d.date.startsWith(y)) fail(`date ${d.date} not in file ${y}`);
    if (lastIso && d.date <= lastIso) fail(`non-increasing date ${d.date} in ${y}`);
    if (prevDate) {
      const gap = (Date.parse(d.date) - Date.parse(prevDate)) / 86400000;
      if (gap !== 1) fail(`gap between ${prevDate} and ${d.date}`);
    }
    prevDate = lastIso = d.date;
    for (const k of ['weekday', 'lunar', 'dayCanChi', 'monthCanChi', 'yearCanChi', 'nenLam', 'khongNenLam']) {
      if (typeof d[k] !== 'string' || !d[k]) fail(`${d.date} missing ${k}`);
    }
    for (const k of ['tuoiXungKhac', 'saoTot', 'saoXau']) {
      if (!Array.isArray(d[k])) fail(`${d.date} ${k} not array`);
    }
    if (typeof d.hoangDao !== 'boolean') fail(`${d.date} hoangDao not boolean`);
  }
}
if (prevDate !== '2029-12-31') fail(`last day is ${prevDate}, expected 2029-12-31`);
if (dayTotal !== meta?.counts?.days) fail(`day count ${dayTotal} != meta ${meta?.counts?.days}`);
if (dayTotal < 36000) fail(`day count too small: ${dayTotal}`);

// ------------------------------------------------------------------ van khan
const vk = read('van-khan.json');
if (!Array.isArray(vk) || vk.length !== 95) fail(`van-khan count ${vk.length} != 95`);
const vkIds = new Set();
for (const e of vk) {
  if (!e.id || !e.title) fail('van-khan entry missing id/title');
  if (vkIds.has(e.id)) fail(`duplicate van-khan id ${e.id}`);
  vkIds.add(e.id);
  if (!Array.isArray(e.paragraphs) || e.paragraphs.length === 0) fail(`van-khan ${e.id} has no body`);
}

// ------------------------------------------------------------------ ngay le
const le = read('ngay-le.json');
if (!Array.isArray(le) || le.length !== 16) fail(`ngay-le count ${le.length} != 16`);
for (const e of le) {
  if (!/^\d{1,2}$/.test(e.day) || !/^\d{1,2}$/.test(e.month)) fail(`ngay-le ${e.name} bad day/month`);
  if (e.vanKhanId && e.vanKhanId !== 'null' && e.vanKhanId !== 'NO' && !vkIds.has(e.vanKhanId)) {
    fail(`ngay-le ${e.name} references missing van-khan ${e.vanKhanId}`);
  }
}

// ------------------------------------------------------------------ tuvi tron doi
const tv = read('tuvi-tron-doi.json');
if (!Array.isArray(tv) || tv.length !== 120) fail(`tuvi-tron-doi count ${tv.length} != 120`);
const canChiSeen = new Set();
for (const r of tv) {
  if (!r.canChi) fail(`tuvi row ${r.id} missing canChi`);
  // 60 can-chi x 2 genders (gioitinh 0|1) = 120 rows
  const key = `${r.canChi}#${r.gender}`;
  if (canChiSeen.has(key)) fail(`duplicate canChi+gender ${key}`);
  canChiSeen.add(key);
  if (!r.verse || r.verse.length < 40) fail(`tuvi ${r.canChi} verse too short`);
}
if (new Set(tv.map((r) => `${r.canChi}#${r.gender}`)).size !== 120) fail('tuvi rows not unique by canChi+gender');
if (new Set(tv.map((r) => r.canChi)).size !== 60) fail('tuvi canChi universe is not 60');

// ------------------------------------------------------------------ misc
const sao = read('sao.json');
if (!Array.isArray(sao) || sao.length !== 9) fail(`sao count ${sao.length} != 9`);

const mbti = read('mbti.json');
if (mbti.types?.length !== 16) fail(`mbti types ${mbti.types?.length} != 16`);
if (mbti.bank40?.length !== 40) fail(`mbti bank40 ${mbti.bank40?.length} != 40`);
if (mbti.bank70?.length !== 70) fail(`mbti bank70 ${mbti.bank70?.length} != 70`);

const danhNgon = read('danh-ngon.json');
if (danhNgon.length !== 4035) fail(`danh-ngon ${danhNgon.length} != 4035`);

const dong = read('boi-phuong-dong.json');
const tay = read('boi-phuong-tay.json');
if (dong.length !== 24) fail(`boi-phuong-dong ${dong.length} != 24`);
if (tay.length !== 24) fail(`boi-phuong-tay ${tay.length} != 24`);

const special = read('special-day.json');
if (!Array.isArray(special) || special.length < 20) fail(`special-day ${special.length} too small`);

const cities = read('cities.json');
if (!Array.isArray(cities) || cities.length < 60) fail(`cities ${cities.length} too small`);

// ------------------------------------------------------------------ NFC check (text hygiene)
const badNfc = [];
for (const f of ['van-khan.json', 'ngay-le.json', 'tuvi-tron-doi.json', 'sao.json', 'mbti.json', 'danh-ngon.json', 'days/2026.json']) {
  walkStrings(read(f), f, badNfc);
}
if (badNfc.length) fail(`non-NFC strings: ${badNfc.slice(0, 5).join(', ')} (+${Math.max(0, badNfc.length - 5)})`);

if (errors.length) {
  console.error(`ALMANAC VALIDATION FAILED (${errors.length}):`);
  for (const e of errors.slice(0, 30)) console.error('  - ' + e);
  process.exit(1);
}
if (!quiet) {
  console.log(
    `almanac OK: ${dayTotal} days (1930-01-01..2029-12-31), ${vk.length} văn khấn, ${le.length} ngày lễ, ` +
      `${tv.length} tuổi, ${sao.length} sao, ${mbti.types.length} MBTI, ${danhNgon.length} danh ngôn, ` +
      `${cities.length} tỉnh/thành`,
  );
}
