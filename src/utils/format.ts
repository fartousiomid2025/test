import { ORIG_CATALOG, ORIG_HEADER_FIELDS, ORIG_ITEM_FIELDS } from '../data/origCatalogs';
import type { OrigScenario } from '../data/origScenarios';
import type { AppSnapshot, CustomQuestion, Declaration, DeclarationItem, ExamFieldCheck } from '../types';

export function genId(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

export function toEnDigits(val: unknown): string {
  return String(val ?? '')
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 1632));
}

export function normalizeFa(val: unknown): string {
  return toEnDigits(val)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ئ/g, 'ی')
    .replace(/ة/g, 'ه')
    .replace(/[\u200c\u200f\u202a-\u202e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function parseNum(val: unknown): number {
  const cleaned = toEnDigits(val).replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function formatNum(val: unknown): string {
  const n = parseNum(val);
  if (!n && String(val ?? '').trim() === '') return '0';
  return new Intl.NumberFormat('en-US').format(n);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMB(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00';
  return (bytes / (1024 * 1024)).toFixed(2);
}

export function extractIsoCode(val: string): string {
  const m = String(val ?? '').match(/^([A-Z]{2})\s*\(/);
  return m ? m[1] : '';
}

export function stripCustomsCode(val: string): string {
  return String(val ?? '').replace(/\s*\([0-9A-Za-z]+\)\s*$/, '').trim();
}

export function createEmptyItem(rowNumber = 1): DeclarationItem {
  return {
    id: genId(),
    rowNumber: String(rowNumber),
    standardPermitNumber: '',
    standardPermitYear: '',
    standardPermitMonth: '',
    standardPermitDay: '',
    marksAndPackages: '',
    packageCount: '',
    packageType: '',
    brandName: '',
    brandType: '',
    goodsDescription: '',
    goodsModel: '',
    commodityCode: '',
    warehouseReceiptNumber: '',
    electronicWarehouseReceipt: '',
    originCountry: 'IR( ايران)',
    koderCondition: 'نو',
    commercialDescription: '',
    billOfLadingDescription: '',
    grossWeight: '',
    netWeight: '',
    unitQuantity: '',
    unit: '',
    itemValue: '',
    insurance: '',
    freight: '',
    invoiceNumber: '',
    invoiceYear: '',
    invoiceMonth: '',
    invoiceDay: '',
    billOfLadingNumber: '',
    electronicPackingNumber: '',
    manifestNumber: '',
    manifestYear: '',
    manifestMonth: '',
    manifestDay: '',
    discountPercent: '',
    dutyRate: '',
    profitRate: '',
    duties: ORIG_CATALOG.dutyRows.map((d) => ({
      code: d.code,
      label: d.label,
      rate: '',
      amount: '',
      np: 'نقد',
    })),
  };
}

export function createEmptyDeclaration(title = 'اظهارنامه صادراتی جدید'): Declaration {
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return {
    id: genId(),
    docNumber: 'EXP-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + rand,
    title,
    updatedAt: new Date().toISOString(),
    transportType: '',
    productionProvince: '',
    exportType: '',
    topNotes: '',
    customsHeader: '',
    itemCount: '',
    totalPackages: '',
    exporterName: '',
    exporterCode: '',
    exporterAddress: '',
    representativeName: '',
    representativeCode: '',
    representativeAddress: '',
    tradingCountry: '',
    exportingCountry: 'IR( ايران)',
    destinationCountry: '',
    entryVehicleNationality: '',
    entryVehicleIdentity: '',
    deliveryTerms: '',
    currency: '',
    borderTransportMode: '',
    unloadingPlace: '',
    paymentMethod: '',
    exitCustoms: '',
    assessmentLocation: '',
    calculationRateBasis: 'مرکز مبادله',
    financialBankInfo: '',
    items: [],
  };
}

export function compareValues(expected: string, actual: string, kind: 'select' | 'number' | 'code' | 'text'): boolean {
  const e = String(expected ?? '').trim();
  const a = String(actual ?? '').trim();
  if (!e) return true;
  if (!a) return false;
  if (kind === 'number') {
    return Math.abs(parseNum(e) - parseNum(a)) < 0.05;
  }
  if (kind === 'code') {
    return toEnDigits(e).replace(/\D/g, '') === toEnDigits(a).replace(/\D/g, '');
  }
  const en = normalizeFa(e);
  const an = normalizeFa(a);
  if (en === an) return true;
  const eIso = extractIsoCode(e);
  const aIso = extractIsoCode(a);
  if (eIso && aIso && eIso === aIso) return true;
  return an.includes(en) || en.includes(an);
}

export function evaluateOrigScenario(
  scenario: OrigScenario,
  declaration: Declaration,
  draftItem: DeclarationItem
): { score: number; passedCount: number; totalCount: number; checks: ExamFieldCheck[] } {
  const checks: ExamFieldCheck[] = [];
  const activeItem = declaration.items[0] || draftItem;

  for (const f of ORIG_HEADER_FIELDS) {
    const exp = scenario.expectedHeader[f.key] ?? '';
    const act = String((declaration as unknown as Record<string, unknown>)[f.key] ?? '');
    checks.push({
      scope: 'header',
      key: f.key,
      label: f.label,
      box: f.box,
      expected: exp,
      actual: act,
      matched: compareValues(exp, act, f.kind),
    });
  }

  for (const f of ORIG_ITEM_FIELDS) {
    const exp = scenario.expectedItem[f.key] ?? '';
    const act = String((activeItem as unknown as Record<string, unknown>)[f.key] ?? '');
    checks.push({
      scope: 'item',
      key: f.key,
      label: f.label,
      box: f.box,
      expected: exp,
      actual: act,
      matched: compareValues(exp, act, f.kind),
    });
  }

  const totalCount = checks.length;
  const passedCount = checks.filter((c) => c.matched).length;
  const score = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
  return { score, passedCount, totalCount, checks };
}

export function extractExpectedFromForm(
  declaration: Declaration,
  draftItem: DeclarationItem
): { expectedHeader: Record<string, string>; expectedItem: Record<string, string>; count: number } {
  const expectedHeader: Record<string, string> = {};
  const expectedItem: Record<string, string> = {};
  const activeItem = declaration.items[0] || draftItem;

  for (const f of ORIG_HEADER_FIELDS) {
    const val = String((declaration as unknown as Record<string, unknown>)[f.key] ?? '').trim();
    if (val) expectedHeader[f.key] = val;
  }

  for (const f of ORIG_ITEM_FIELDS) {
    const val = String((activeItem as unknown as Record<string, unknown>)[f.key] ?? '').trim();
    if (val) expectedItem[f.key] = val;
  }

  return {
    expectedHeader,
    expectedItem,
    count: Object.keys(expectedHeader).length + Object.keys(expectedItem).length,
  };
}

export function evaluateCustomQuestion(
  question: CustomQuestion,
  declaration: Declaration,
  draftItem: DeclarationItem
): { score: number; passedCount: number; totalCount: number; checks: ExamFieldCheck[] } {
  const checks: ExamFieldCheck[] = [];
  const activeItem = declaration.items[0] || draftItem;

  for (const f of ORIG_HEADER_FIELDS) {
    const exp = String(question.expectedHeader?.[f.key] ?? '').trim();
    if (!exp) continue;
    const act = String((declaration as unknown as Record<string, unknown>)[f.key] ?? '');
    checks.push({
      scope: 'header',
      key: f.key,
      label: f.label,
      box: f.box,
      expected: exp,
      actual: act,
      matched: compareValues(exp, act, f.kind),
    });
  }

  for (const f of ORIG_ITEM_FIELDS) {
    const exp = String(question.expectedItem?.[f.key] ?? '').trim();
    if (!exp) continue;
    const act = String((activeItem as unknown as Record<string, unknown>)[f.key] ?? '');
    checks.push({
      scope: 'item',
      key: f.key,
      label: f.label,
      box: f.box,
      expected: exp,
      actual: act,
      matched: compareValues(exp, act, f.kind),
    });
  }

  const totalCount = checks.length;
  const passedCount = checks.filter((c) => c.matched).length;
  const score = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
  return { score, passedCount, totalCount, checks };
}

export function hasMeaningfulContent(dec: Declaration): boolean {
  if (!dec) return false;
  if (dec.items && dec.items.length > 0) return true;
  const keys: Array<keyof Declaration> = [
    'transportType',
    'productionProvince',
    'exportType',
    'topNotes',
    'customsHeader',
    'itemCount',
    'totalPackages',
    'exporterCode',
    'representativeCode',
    'tradingCountry',
    'destinationCountry',
    'entryVehicleIdentity',
    'deliveryTerms',
    'currency',
    'borderTransportMode',
    'unloadingPlace',
    'paymentMethod',
    'exitCustoms',
    'assessmentLocation',
  ];
  return keys.some((k) => String(dec[k] ?? '').trim() !== '');
}

export function fingerprintDeclaration(dec: Declaration): string {
  const parts = [
    dec.transportType,
    dec.productionProvince,
    dec.exportType,
    dec.customsHeader,
    dec.exporterCode,
    dec.representativeCode,
    dec.tradingCountry,
    dec.destinationCountry,
    dec.itemCount,
    dec.totalPackages,
    dec.exitCustoms,
    dec.topNotes,
    ...(dec.items || []).map((it) => `${it.commodityCode}|${it.grossWeight}|${it.netWeight}|${it.itemValue}`),
  ];
  return parts.map((p) => normalizeFa(p)).join('#');
}

export function mergeArchiveRecord(archive: Declaration[], dec: Declaration, sourceTab?: string): Declaration[] {
  const now = new Date().toISOString();
  const normalized: Declaration = {
    ...dec,
    updatedAt: now,
    sourceTab: sourceTab || dec.sourceTab || 'اظهارنامه',
  };
  const fp = fingerprintDeclaration(normalized);
  const idx = archive.findIndex(
    (r) => r.id === normalized.id || r.docNumber === normalized.docNumber || (fp.replace(/#/g, '') !== '' && fingerprintDeclaration(r) === fp)
  );
  if (idx >= 0) {
    const next = [...archive];
    next[idx] = { ...normalized, id: archive[idx].id, docNumber: archive[idx].docNumber };
    return next.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  return [normalized, ...archive].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export function stripVoiceFromSnapshot(snapshot: AppSnapshot): AppSnapshot {
  return {
    dark: Boolean(snapshot.dark),
    declaration: snapshot.declaration,
    draftItem: snapshot.draftItem,
    templateDeclaration: snapshot.templateDeclaration,
    templateDraftItem: snapshot.templateDraftItem,
    archive: Array.isArray(snapshot.archive) ? snapshot.archive : [],
    attempts: snapshot.attempts && typeof snapshot.attempts === 'object' ? snapshot.attempts : {},
    customQuestions: Array.isArray(snapshot.customQuestions) ? snapshot.customQuestions : [],
    selectors: snapshot.selectors && typeof snapshot.selectors === 'object' ? snapshot.selectors : {},
    gomrok: snapshot.gomrok && typeof snapshot.gomrok === 'object' ? snapshot.gomrok : undefined,
    exportedAt: snapshot.exportedAt || new Date().toISOString(),
  };
}

export function estimateHtmlExportBytes(snapshot: AppSnapshot): number {
  const clean = stripVoiceFromSnapshot(snapshot);
  const dataBytes = new TextEncoder().encode(JSON.stringify(clean)).length;
  // Measured standalone bundle including merged Gomrok module without voice/audio assets
  return 860 * 1024 + dataBytes;
}
