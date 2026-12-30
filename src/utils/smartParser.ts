import { ORIG_CATALOG, ORIG_CLEAN_CUSTOMS, ORIG_HEADER_FIELDS, ORIG_HS_CATALOG, ORIG_ITEM_FIELDS } from '../data/origCatalogs';
import type { Declaration, DeclarationItem, FocusedField, ParsedSmartFill } from '../types';
import { normalizeFa, parseNum, toEnDigits } from './format';

interface KeywordRule {
  scope: 'header' | 'item';
  key: string;
  label: string;
  aliases: string[];
  kind: 'text' | 'number' | 'code' | 'catalog' | 'hs' | 'customsClean';
  catalog?: readonly string[];
}

const HEADER_RULES: KeywordRule[] = [
  { scope: 'header', key: 'transportType', label: 'نوع حمل', aliases: ['نوع حمل', 'روش حمل', 'نحوه حمل در مبدا'], kind: 'catalog', catalog: ORIG_CATALOG.transportTypes },
  { scope: 'header', key: 'productionProvince', label: 'استان مبدأ تولید کالا', aliases: ['استان مبدا تولید کالا', 'استان مبدا تولید', 'استان مبدا', 'استان مبدأ', 'استان'], kind: 'catalog', catalog: ORIG_CATALOG.provinces },
  { scope: 'header', key: 'exportType', label: 'نوع صادرات', aliases: ['نوع صادرات', 'رویه صادرات'], kind: 'catalog', catalog: ORIG_CATALOG.exportTypes },
  { scope: 'header', key: 'topNotes', label: 'توضیحات', aliases: ['توضیحات اظهارنامه', 'توضیحات', 'توضیح', 'یادداشت'], kind: 'text' },
  { scope: 'header', key: 'customsHeader', label: '۲. اظهارنامه / الف: گمرک', aliases: ['گمرک اظهارنامه', 'گمرک مبدا', 'اظهارنامه الف', 'باکس دو', 'باکس 2'], kind: 'customsClean' },
  { scope: 'header', key: 'itemCount', label: '۵. اقلام', aliases: ['تعداد اقلام', 'تعداد قلم', 'باکس پنج', 'باکس 5', 'اقلام'], kind: 'number' },
  { scope: 'header', key: 'totalPackages', label: '۶. کل بسته‌ها', aliases: ['تعداد کل بسته ها', 'تعداد کل بسته‌ها', 'کل بسته ها', 'کل بسته‌ها', 'کل بسته', 'باکس شش', 'باکس 6'], kind: 'number' },
  {
    scope: 'header',
    key: 'exporterCode',
    label: 'شناسه ملی صادرکننده',
    aliases: ['شناسه ملی صادرکننده', 'کد ملی صادرکننده', 'کد صادرکننده', 'صادرکننده', 'شناسه ملی', 'کد ملی'],
    kind: 'code',
  },
  {
    scope: 'header',
    key: 'representativeCode',
    label: 'شناسه / کد ملی نماینده',
    aliases: ['شناسه ملی نماینده', 'کد ملی نماینده', 'کد نماینده', 'نماینده اظهارکننده', 'نماینده'],
    kind: 'code',
  },
  {
    scope: 'header',
    key: 'tradingCountry',
    label: '۱۱. کد کشور طرف معامله',
    aliases: ['کد کشور طرف معامله', 'کشور طرف معامله', 'کشور طرف حساب', 'طرف معامله', 'طرف حساب'],
    kind: 'catalog',
    catalog: ORIG_CATALOG.countries,
  },
  { scope: 'header', key: 'exportingCountry', label: '۱۵. کشور صادرکننده', aliases: ['کشور صادرکننده'], kind: 'catalog', catalog: ORIG_CATALOG.countries },
  { scope: 'header', key: 'destinationCountry', label: '۱۶. کشور مقصد', aliases: ['کشور مقصد', 'مقصد نهایی', 'مقصد'], kind: 'catalog', catalog: ORIG_CATALOG.countries },
  { scope: 'header', key: 'entryVehicleNationality', label: '۱۸. ملیت وسیله حمل', aliases: ['ملیت وسیله حمل', 'تابعیت وسیله حمل', 'ملیت'], kind: 'catalog', catalog: ORIG_CATALOG.vehicleNationalities },
  { scope: 'header', key: 'entryVehicleIdentity', label: '۱۸. هویت وسیله حمل', aliases: ['هویت وسیله حمل', 'شماره پلاک', 'نام کشتی', 'شماره پرواز', 'پلاک'], kind: 'text' },
  { scope: 'header', key: 'deliveryTerms', label: '۲۰. شرایط تحویل (اینکوترمز)', aliases: ['شرایط تحویل', 'شرط تحویل', 'اینکوترمز', 'اینکوترم'], kind: 'catalog', catalog: ORIG_CATALOG.deliveryTerms },
  { scope: 'header', key: 'currency', label: '۲۲. ارز', aliases: ['نوع ارز', 'واحد ارز', 'ارز'], kind: 'catalog', catalog: ORIG_CATALOG.currencies },
  { scope: 'header', key: 'borderTransportMode', label: '۲۵. نحوه حمل در مرز', aliases: ['نحوه حمل در مرز', 'حمل در مرز'], kind: 'catalog', catalog: ORIG_CATALOG.borderTransportModes },
  { scope: 'header', key: 'unloadingPlace', label: '۲۷. محل تخلیه', aliases: ['محل تخلیه', 'بندر تخلیه'], kind: 'text' },
  { scope: 'header', key: 'paymentMethod', label: 'نوع پرداخت', aliases: ['نوع پرداخت', 'روش پرداخت', 'پرداخت'], kind: 'catalog', catalog: ORIG_CATALOG.paymentMethods },
  { scope: 'header', key: 'exitCustoms', label: '۲۹. گمرک خروجی', aliases: ['گمرک خروجی', 'گمرک خروج', 'گمرک'], kind: 'catalog', catalog: ORIG_CATALOG.exitCustoms },
  { scope: 'header', key: 'assessmentLocation', label: '۳۰. محل ارزیابی کالا', aliases: ['محل ارزیابی کالا', 'محل ارزیابی', 'زون ارزیابی'], kind: 'catalog', catalog: ORIG_CATALOG.assessmentLocations },
];

const ITEM_RULES: KeywordRule[] = [
  { scope: 'item', key: 'packageCount', label: 'تعداد بسته', aliases: ['تعداد بسته ها', 'تعداد بسته‌ها', 'تعداد بسته'], kind: 'number' },
  { scope: 'item', key: 'packageType', label: 'نوع بسته', aliases: ['نوع بسته بندی', 'نوع بسته‌بندی', 'نوع بسته'], kind: 'catalog', catalog: ORIG_CATALOG.packageTypes },
  { scope: 'item', key: 'brandName', label: 'نام برند', aliases: ['نام برند', 'برند'], kind: 'text' },
  { scope: 'item', key: 'brandType', label: 'نوع ثبت برند', aliases: ['نوع ثبت برند', 'نوع برند'], kind: 'catalog', catalog: ORIG_CATALOG.brandTypes },
  { scope: 'item', key: 'goodsModel', label: 'مدل کالا', aliases: ['مدل کالا', 'مدل'], kind: 'text' },
  { scope: 'item', key: 'commodityCode', label: '۳۳. کد کالا (تعرفه / HS)', aliases: ['کد کالا', 'کد تعرفه', 'تعرفه', 'اچ اس کد', 'hs'], kind: 'hs' },
  { scope: 'item', key: 'originCountry', label: '۳۴. کشور سازنده', aliases: ['کشور سازنده', 'کشور تولیدکننده'], kind: 'catalog', catalog: ORIG_CATALOG.countries },
  { scope: 'item', key: 'koderCondition', label: '۴۳. کدر', aliases: ['وضعیت کدر', 'کدر'], kind: 'catalog', catalog: ORIG_CATALOG.koderConditions },
  { scope: 'item', key: 'grossWeight', label: '۳۵. وزن ناخالص (kg)', aliases: ['وزن ناخالص', 'ناخالص'], kind: 'number' },
  { scope: 'item', key: 'netWeight', label: '۳۸. وزن خالص (kg)', aliases: ['وزن خالص', 'خالص'], kind: 'number' },
  { scope: 'item', key: 'unitQuantity', label: '۴۱. تعداد واحد', aliases: ['تعداد واحد', 'مقدار واحد'], kind: 'number' },
  { scope: 'item', key: 'unit', label: 'واحد', aliases: ['واحد کالا', 'واحد اندازه گیری', 'واحد'], kind: 'catalog', catalog: ORIG_CATALOG.unitTypes },
  { scope: 'item', key: 'itemValue', label: '۴۲. ارزش قلم کالا', aliases: ['ارزش قلم کالا', 'ارزش قلم', 'ارزش ارزی', 'ارزش کل', 'ارزش'], kind: 'number' },
  { scope: 'item', key: 'commercialDescription', label: 'شرح تجاری کالا', aliases: ['شرح تجاری کالا', 'شرح تجاری'], kind: 'text' },
  { scope: 'item', key: 'billOfLadingDescription', label: 'شرح کالا در بارنامه', aliases: ['شرح کالا در بارنامه', 'شرح بارنامه'], kind: 'text' },
  { scope: 'item', key: 'goodsDescription', label: 'شرح کالا', aliases: ['شرح کالا', 'نام کالا', 'کالا'], kind: 'text' },
];

const ALL_RULES = [...HEADER_RULES, ...ITEM_RULES];
const RULE_BY_KEY = new Map<string, KeywordRule>(ALL_RULES.map((r) => [r.key, r]));

// Label map for external reference
export const ORIG_LABEL_MAP: Record<string, string> = Object.fromEntries([
  ...ORIG_HEADER_FIELDS.map((f) => [f.key, f.label]),
  ...ORIG_ITEM_FIELDS.map((f) => [f.key, f.label]),
]);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface AliasEntry {
  normAlias: string;
  rule: KeywordRule;
  regex: RegExp;
}

const ALL_ALIASES: AliasEntry[] = ALL_RULES.flatMap((rule) =>
  rule.aliases.map((alias) => {
    const norm = normalizeFa(alias);
    const body = norm
      .split(/\s+/)
      .map(escapeRegExp)
      .join('[\\s\\u200c]+');
    return {
      normAlias: norm,
      rule,
      regex: new RegExp(`(^|[\\s,،؛:.()\\-–])${body}(?=($|[\\s,،؛:.()\\-–]|\\d))`, 'gi'),
    };
  })
).sort((a, b) => b.normAlias.length - a.normAlias.length);

const FA_ONES: Record<string, number> = {
  صفر: 0, یک: 1, یه: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9,
  ده: 10, یازده: 11, دوازده: 12, سیزده: 13, چهارده: 14, پانزده: 15, پونزده: 15, شانزده: 16, شونزده: 16,
  هفده: 17, هجده: 18, نوزده: 19, بیست: 20, سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هفتاد: 70, هشتاد: 80, نود: 90,
};
const FA_HUNDREDS: Record<string, number> = {
  صد: 100, یکصد: 100, دویست: 200, سیصد: 300, چهارصد: 400, پانصد: 500, پونصد: 500, ششصد: 600, هفتصد: 700, هشتصد: 800, نهصد: 900,
};
const FA_SCALES: Record<string, number> = { هزار: 1000, میلیون: 1e6, میلیارد: 1e9 };

export function wordsToDigits(raw: string): string {
  const s = normalizeFa(raw);
  const direct = toEnDigits(s).replace(/[,،]/g, '');
  if (/\d/.test(direct)) return direct;
  const tokens = s.split(/\s+/).filter((t) => t && t !== 'و');
  if (tokens.length === 0) return '';
  if (tokens.length >= 2 && tokens.every((t) => t in FA_ONES && FA_ONES[t] <= 9)) {
    return tokens.map((t) => String(FA_ONES[t])).join('');
  }
  let total = 0;
  let curr = 0;
  let hit = false;
  for (const tok of tokens) {
    if (tok in FA_ONES) { curr += FA_ONES[tok]; hit = true; }
    else if (tok in FA_HUNDREDS) { curr += FA_HUNDREDS[tok]; hit = true; }
    else if (tok in FA_SCALES) { total += (curr || 1) * FA_SCALES[tok]; curr = 0; hit = true; }
  }
  return hit ? String(total + curr) : '';
}

const NEGATIVE_NOTE_PATTERNS = [
  /دوست\s+ندارم(?:\s+بیشتر\s+از\s+این)?(?:\s+توضیح(?:ات)?(?:\s+بدم|\s+بدهم|\s+بنویسم)?)?/i,
  /نمی\s*خوام(?:\s+بیشتر\s+از\s+این)?(?:\s+توضیح(?:ات)?(?:\s+بدم|\s+بدهم|\s+بنویسم)?)?/i,
  /نمی\s*خواهم(?:\s+بیشتر\s+از\s+این)?(?:\s+توضیح(?:ات)?(?:\s+بدم|\s+بدهم|\s+بنویسم)?)?/i,
  /توضیح(?:ات)?\s+ندارم/i,
  /توضیح(?:ات)?\s+لازم\s+نیست/i,
  /بدون\s+توضیح(?:ات)?/i,
  /هیچ\s+توضیح(?:ی|ات)?\s+ندارم/i,
  /نیازی\s+به\s+توضیح(?:ات)?\s+نیست/i,
  /توضیح\s+بیشتری\s+ندارم/i,
];

function isNegativeNotePhrase(val: string): boolean {
  const n = normalizeFa(val);
  if (!n) return true;
  if (['ندارد', 'ندارم', 'هیچ', 'خالی', 'پاک', 'پاک کن', 'حذف', 'لازم نیست'].includes(n)) return true;
  return NEGATIVE_NOTE_PATTERNS.some((re) => re.test(n));
}

function cleanVal(val: string): string {
  return val
    .replace(/^[\s:：=،,؛\-–]+/, '')
    .replace(/[\s,،؛\-–]+$/, '')
    .replace(/^(برابر|عبارت است از|به شرح|باشد|است|هست)\s+/i, '')
    .replace(/\s+(است|هست|باشد)$/i, '')
    .trim();
}

function extractNumber(raw: string): string {
  const m = toEnDigits(normalizeFa(raw)).replace(/[,،]/g, '').match(/\d+(?:\.\d+)?/);
  return m ? m[0] : wordsToDigits(raw);
}

function extractCode(raw: string): string {
  const compact = toEnDigits(normalizeFa(raw)).replace(/(\d)\s+(?=\d)/g, '$1');
  const m = compact.match(/\d{6,14}/);
  if (m) return m[0];
  const w = wordsToDigits(raw);
  return w.length >= 6 ? w : '';
}

function matchFromList(list: readonly string[], raw: string, key: string): string | null {
  const q = normalizeFa(cleanVal(raw));
  if (!q) return null;

  if (key === 'transportType') {
    if (q.includes('یکسره') || q.includes('یک سره')) return ORIG_CATALOG.transportTypes[0];
    if (q.includes('ارزیابی در محل') || q.includes('در محل')) return ORIG_CATALOG.transportTypes[1];
    if (q.includes('انباری') || q.includes('انبار')) return ORIG_CATALOG.transportTypes[2];
  }
  if (key === 'exportType') {
    if (q.includes('عام') || q.includes('قطعی') || q.includes('خاص')) return ORIG_CATALOG.exportTypes[0];
  }
  if (key === 'currency') {
    if (q.includes('دلار')) return list.find((x) => x.startsWith('USD')) || null;
    if (q.includes('یورو')) return list.find((x) => x.startsWith('EUR')) || null;
    if (q.includes('درهم')) return list.find((x) => x.startsWith('AED')) || null;
    if (q.includes('لیر')) return list.find((x) => x.startsWith('TRY')) || null;
    if (q.includes('یوان')) return list.find((x) => x.startsWith('CNY')) || null;
    if (q.includes('روبل')) return list.find((x) => x.startsWith('RUB')) || null;
    if (q.includes('دینار')) return list.find((x) => x.startsWith('IQD')) || null;
  }
  if (key === 'deliveryTerms') {
    if (q.includes('فوب') || q.includes('fob')) return 'FOB';
    if (q.includes('سیف') || q.includes('cif')) return 'CIF';
    if (q.includes('fca')) return 'FCA';
    if (q.includes('cfr')) return 'CFR';
    if (q.includes('exw')) return 'EXW';
    if (q.includes('dap')) return 'DAP';
  }
  if (key === 'tradingCountry' || key === 'destinationCountry' || key === 'exportingCountry' || key === 'originCountry') {
    if (q.includes('امارات') || q.includes('دبی') || q.includes('دوبی')) return 'AE( امارات متحده عربي)';
    if (q.includes('آلمان') || q.includes('المان')) return 'DE( آلمان)';
    if (q.includes('ایران') || q.includes('ايران')) return 'IR( ايران)';
    if (q.includes('عراق')) return 'IQ( عراق)';
    if (q.includes('ترکیه') || q.includes('تركيه')) return 'TR( ترکيه)';
    if (q.includes('چین') || q.includes('چين')) return 'CN( چين)';
    if (q.includes('روسیه') || q.includes('روسيه')) return 'RU( فدراسیون روسيه)';
    if (q.includes('عمان')) return 'OM( عمان)';
    if (q.includes('افغانستان')) return 'AF( افغانستان)';
  }
  if (key === 'entryVehicleNationality') {
    if (q.includes('ایرانی') || q.includes('ایران')) return ORIG_CATALOG.vehicleNationalities[0];
    if (q.includes('خارجی') || q.includes('غیرایرانی')) return ORIG_CATALOG.vehicleNationalities[1];
  }
  if (key === 'borderTransportMode') {
    if (q.includes('زمینی') || q.includes('جاده')) return ORIG_CATALOG.borderTransportModes[0];
    if (q.includes('دریایی') || q.includes('کشتی')) return ORIG_CATALOG.borderTransportModes[1];
    if (q.includes('هوایی') || q.includes('پرواز')) return ORIG_CATALOG.borderTransportModes[2];
  }
  if (key === 'koderCondition') {
    if (q.includes('نو')) return 'نو';
    if (q.includes('مستعمل') || q.includes('دست دوم')) return 'مستعمل';
  }

  // Exact or substring normalized match
  const exact = list.find((opt) => normalizeFa(opt) === q);
  if (exact) return exact;
  const qClean = q.replace(/^(کشور|استان|گمرک|نوع)\s+/, '').trim();
  const sub = list.find((opt) => {
    const o = normalizeFa(opt);
    return o.includes(qClean) || (qClean.length >= 4 && o.includes(qClean.slice(0, 6)));
  });
  return sub || null;
}

interface LabelMatch {
  start: number;
  end: number;
  rule: KeywordRule;
  aliasLength: number;
}

function findKeywordMatches(normText: string): LabelMatch[] {
  const candidates: LabelMatch[] = [];
  for (const entry of ALL_ALIASES) {
    entry.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = entry.regex.exec(normText)) !== null) {
      const leadLen = m[1] ? m[1].length : 0;
      const start = m.index + leadLen;
      const end = m.index + m[0].length;
      candidates.push({ start, end, rule: entry.rule, aliasLength: end - start });
      if (entry.regex.lastIndex === m.index) entry.regex.lastIndex += 1;
    }
  }
  candidates.sort((a, b) => a.start - b.start || b.aliasLength - a.aliasLength);

  const selected: LabelMatch[] = [];
  for (const c of candidates) {
    if (!selected.some((s) => !(c.end <= s.start || c.start >= s.end))) {
      selected.push(c);
    }
  }

  return selected.filter((m) => {
    // Prevent inner "توضیح/توضیحات" inside negative note phrases from splitting the topNotes segment into "بدم"
    if (m.rule.key === 'topNotes') {
      const before = normText.slice(Math.max(0, m.start - 36), m.start).trim();
      const after = normText.slice(m.end, Math.min(normText.length, m.end + 16)).trim();
      if (/(دوست\s+ندارم(?:\s+بیشتر\s+از\s+این)?|نمی\s*خوام(?:\s+بیشتر\s+از\s+این)?|نمی\s*خواهم(?:\s+بیشتر\s+از\s+این)?|بدون|هیچ|نیازی\s+به)$/.test(before)) {
        return false;
      }
      if (/^(بدم|بدهم|بنویسم|ندارم|لازم\s+نیست)(\s|$)/.test(after)) {
        return false;
      }
    }
    return true;
  });
}

function applyRule(
  rule: KeywordRule,
  rawVal: string,
  header: Partial<Declaration>,
  item: Partial<DeclarationItem>,
  detected: ParsedSmartFill['detectedFields'],
  cleared: ParsedSmartFill['clearedFields']
): boolean {
  const val = cleanVal(rawVal);
  if (!val) return false;

  const setField = (v: string) => {
    if (rule.scope === 'header') {
      (header as Record<string, string>)[rule.key] = v;
    } else {
      (item as Record<string, string>)[rule.key] = v;
    }
    const idx = detected.findIndex((d) => d.scope === rule.scope && d.key === rule.key);
    const entry = { scope: rule.scope, key: rule.key, label: rule.label, value: v };
    if (idx >= 0) detected[idx] = entry;
    else detected.push(entry);
  };

  if (rule.key === 'topNotes') {
    if (isNegativeNotePhrase(val)) {
      header.topNotes = '';
      cleared.push({ scope: 'header', key: 'topNotes', label: rule.label });
      return true;
    }
    setField(val);
    return true;
  }

  if (rule.kind === 'code') {
    const code = extractCode(val);
    if (!code) return false;
    setField(code);
    return true;
  }

  if (rule.kind === 'number') {
    const num = extractNumber(val);
    if (!num) return false;
    setField(num);
    return true;
  }

  if (rule.kind === 'hs') {
    const digits = toEnDigits(val).replace(/\D/g, '');
    if (digits.length >= 4) {
      const hs = digits.slice(0, 8);
      setField(hs);
      const found = ORIG_HS_CATALOG.find((h) => h.code.startsWith(hs.slice(0, 6)));
      if (found && !item.goodsDescription) {
        item.goodsDescription = found.fa;
      }
      return true;
    }
    return false;
  }

  if (rule.kind === 'customsClean') {
    const m = matchFromList(ORIG_CLEAN_CUSTOMS, val, rule.key);
    if (!m) return false;
    setField(m);
    return true;
  }

  if (rule.kind === 'catalog' && rule.catalog) {
    const m = matchFromList(rule.catalog, val, rule.key);
    if (!m) return false;
    setField(m);
    return true;
  }

  setField(val);
  return true;
}

/**
 * Removes any spoken clause belonging to `fieldKey` from the transcript buffer so
 * clearing a field (e.g. `topNotes`) permanently prevents it from resurrecting.
 */
export function stripFieldClauseFromText(text: string, fieldKey: string): string {
  if (!text || !text.trim()) return '';
  const norm = normalizeFa(text);
  const matches = findKeywordMatches(norm);
  if (matches.length === 0) {
    if (fieldKey === 'topNotes' && isNegativeNotePhrase(norm)) return '';
    return text.trim();
  }
  const parts: string[] = [];
  let cursor = 0;
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : norm.length;
    if (cursor < m.start) {
      const pre = norm.slice(cursor, m.start).trim();
      if (pre) parts.push(pre);
    }
    if (m.rule.key !== fieldKey) {
      const keep = norm.slice(m.start, nextStart).trim();
      if (keep) parts.push(keep);
    }
    cursor = nextStart;
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export interface SmartParseOptions {
  focusedField?: FocusedField;
  suppressedFields?: Set<string>;
}

export function parseSmartFillText(rawText: string, options: SmartParseOptions = {}): ParsedSmartFill {
  const header: Partial<Declaration> = {};
  const item: Partial<DeclarationItem> = {};
  const detectedFields: ParsedSmartFill['detectedFields'] = [];
  const clearedFields: ParsedSmartFill['clearedFields'] = [];
  const warnings: string[] = [];
  let focusedFieldUsed: string | null = null;

  const norm = normalizeFa(rawText);
  if (!norm) return { header, item, detectedFields, clearedFields, warnings, focusedFieldUsed };

  const suppressed = options.suppressedFields || new Set<string>();
  const matches = findKeywordMatches(norm);

  // 1) Strictly bounded keyword segments (no greedy capture across fields!)
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : norm.length;
    if (suppressed.has(m.rule.key)) continue;
    applyRule(m.rule, norm.slice(m.end, nextStart), header, item, detectedFields, clearedFields);
  }

  // 2) Implicit phrase detection without labels
  if (!header.transportType && !suppressed.has('transportType')) {
    if (/حمل\s+یکسره|یک\s*سره/.test(norm)) {
      applyRule(RULE_BY_KEY.get('transportType')!, 'حمل یکسره', header, item, detectedFields, clearedFields);
    } else if (/ارزیابی\s+در\s+محل/.test(norm)) {
      applyRule(RULE_BY_KEY.get('transportType')!, 'ارزیابی در محل', header, item, detectedFields, clearedFields);
    }
  }
  if (!header.exportType && !suppressed.has('exportType')) {
    if (/صادرات\s+عام\s+و\s+(?:قطعی|خاص)|عام\s+و\s+(?:قطعی|خاص)/.test(norm)) {
      applyRule(RULE_BY_KEY.get('exportType')!, 'صادرات عام و قطعی', header, item, detectedFields, clearedFields);
    }
  }
  if (!header.exporterCode && !suppressed.has('exporterCode')) {
    const cm = norm.replace(/(\d)\s+(?=\d)/g, '$1').match(/\b(\d{10,11})\b/);
    if (cm && cm[1] !== header.representativeCode && cm[1] !== item.commodityCode) {
      applyRule(RULE_BY_KEY.get('exporterCode')!, cm[1], header, item, detectedFields, clearedFields);
    }
  }
  if (!item.packageType && !suppressed.has('packageType')) {
    const pkgHit = ORIG_CATALOG.packageTypes.find((p) => {
      const label = normalizeFa(p.replace(/^[A-Z]+\s*-?\s*/i, ''));
      return label.length >= 3 && norm.includes(label);
    });
    if (pkgHit) applyRule(RULE_BY_KEY.get('packageType')!, pkgHit, header, item, detectedFields, clearedFields);
  }
  if (!header.deliveryTerms && !suppressed.has('deliveryTerms')) {
    if (/\bفوب\b|\bfob\b/.test(norm)) applyRule(RULE_BY_KEY.get('deliveryTerms')!, 'FOB', header, item, detectedFields, clearedFields);
    else if (/\bسیف\b|\bcif\b/.test(norm)) applyRule(RULE_BY_KEY.get('deliveryTerms')!, 'CIF', header, item, detectedFields, clearedFields);
    else if (/\bfca\b/.test(norm)) applyRule(RULE_BY_KEY.get('deliveryTerms')!, 'FCA', header, item, detectedFields, clearedFields);
  }
  if (!header.exitCustoms && !suppressed.has('exitCustoms')) {
    if (/شهید\s+رجایی/.test(norm)) applyRule(RULE_BY_KEY.get('exitCustoms')!, 'شهید رجایی', header, item, detectedFields, clearedFields);
    else if (/بازرگان/.test(norm)) applyRule(RULE_BY_KEY.get('exitCustoms')!, 'بازرگان', header, item, detectedFields, clearedFields);
    else if (/مهران/.test(norm)) applyRule(RULE_BY_KEY.get('exitCustoms')!, 'مهران', header, item, detectedFields, clearedFields);
  }

  // 3) Route bare utterance to focused field if user clicked a field first
  const focused = options.focusedField;
  if (focused && !suppressed.has(focused.key)) {
    const rule = RULE_BY_KEY.get(focused.key);
    const filled =
      focused.scope === 'header'
        ? Boolean((header as Record<string, unknown>)[focused.key])
        : Boolean((item as Record<string, unknown>)[focused.key]);
    if (rule && !filled) {
      if (matches.length === 0) {
        if (applyRule(rule, norm, header, item, detectedFields, clearedFields)) {
          focusedFieldUsed = focused.label;
        }
      } else {
        const leading = cleanVal(norm.slice(0, matches[0].start));
        if (leading && applyRule(rule, leading, header, item, detectedFields, clearedFields)) {
          focusedFieldUsed = focused.label;
        }
      }
    }
  }

  if (item.grossWeight && item.netWeight && parseNum(item.netWeight) > parseNum(item.grossWeight)) {
    warnings.push('وزن خالص بیشتر از وزن ناخالص است؛ لطفاً بررسی کنید.');
  }

  return { header, item, detectedFields, clearedFields, warnings, focusedFieldUsed };
}
