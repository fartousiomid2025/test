import { ORIG_HEADER_FIELDS, ORIG_ITEM_FIELDS } from '../data/origCatalogs';
import type { AppSnapshot, CustomSelectors, Declaration, DeclarationItem } from '../types';
import { formatNum, stripVoiceFromSnapshot } from './format';

const PDF_MARKER_START = '%%EPL_DATA_V1_BEGIN%%';
const PDF_MARKER_END = '%%EPL_DATA_V1_END%%';

export function buildEplFields(dec: Declaration, customSelectors: CustomSelectors = {}, item?: DeclarationItem | null) {
  const activeItem = item || dec.items[0];
  const fields: Array<{ key: string; label: string; group: 'header' | 'item'; value: string; selector: string }> = [];

  for (const f of ORIG_HEADER_FIELDS) {
    const val = String((dec as unknown as Record<string, unknown>)[f.key] ?? '').trim();
    fields.push({
      key: f.key,
      label: f.label,
      group: 'header',
      value: val,
      selector: customSelectors[f.key]?.trim() || `#f_${f.key}, [name="${f.key}"]`,
    });
  }

  if (activeItem) {
    for (const f of ORIG_ITEM_FIELDS) {
      const val = String((activeItem as unknown as Record<string, unknown>)[f.key] ?? '').trim();
      fields.push({
        key: f.key,
        label: f.label,
        group: 'item',
        value: val,
        selector: customSelectors[f.key]?.trim() || `#i_${f.key}, [name="${f.key}"]`,
      });
    }
  }

  return fields;
}

export function buildEplScript(dec: Declaration, customSelectors: CustomSelectors = {}, item?: DeclarationItem | null): string {
  const fields = buildEplFields(dec, customSelectors, item).filter((f) => f.value !== '');
  return `(function(){
  const fields = ${JSON.stringify(fields, null, 2)};
  let filled = 0;
  function setNative(el, val){
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, val); else el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  for (const f of fields) {
    let el = null;
    try { el = document.querySelector(f.selector); } catch (e) {}
    if (!el) continue;
    if (el.tagName === 'SELECT') {
      const hit = Array.from(el.options).find(o => o.text.includes(f.value) || o.value === f.value);
      if (hit) { setNative(el, hit.value); filled++; }
    } else {
      setNative(el, f.value);
      filled++;
    }
  }
  console.log('[EPL Autofill]', filled, '/', fields.length);
})();`;
}

export function buildBookmarkletUrl(dec: Declaration, customSelectors: CustomSelectors = {}, item?: DeclarationItem | null): string {
  return `javascript:${encodeURIComponent(buildEplScript(dec, customSelectors, item).replace(/\s+/g, ' '))}`;
}

export function buildUserscript(dec: Declaration, customSelectors: CustomSelectors = {}, item?: DeclarationItem | null): string {
  return `// ==UserScript==
// @name         EPL Export Autofill (${dec.docNumber})
// @version      1.0
// @match        *://*.irica.ir/*
// @match        *://epl.irica.gov.ir/*
// @grant        none
// ==/UserScript==

${buildEplScript(dec, customSelectors, item)}
`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadSingleDeclarationJson(dec: Declaration): void {
  downloadTextFile(`${dec.docNumber || 'declaration'}.json`, JSON.stringify(dec, null, 2), 'application/json;charset=utf-8');
}

export function downloadDeclarationJson(archive: Declaration[]): void {
  const payload = {
    type: 'epl-archive',
    version: 2,
    exportedAt: new Date().toISOString(),
    items: archive,
  };
  downloadTextFile(
    `epl-archive-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

/**
 * Exports standalone app HTML strictly EXCLUDING any voice/audio assets or blobs.
 */
export async function exportStandaloneHtml(snapshot: AppSnapshot): Promise<{ sizeBytes: number; voiceExcluded: boolean }> {
  const cleanSnapshot = stripVoiceFromSnapshot(snapshot);
  const res = await fetch('/api/export-app-html', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ snapshot: cleanSnapshot }),
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || 'خطا در تولید فایل HTML برنامه.');
  }
  const html = await res.text();
  const voiceExcluded = res.headers.get('X-EPL-Voice-Excluded') === 'true';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `epl-full-app-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { sizeBytes: blob.size, voiceExcluded };
}

function escHtml(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportDeclarationBackupHtml(dec: Declaration): void {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(dec))));
  const rows = dec.items
    .map(
      (it, idx) => `<tr><td>${idx + 1}</td><td>${escHtml(it.goodsDescription)}</td><td>${escHtml(it.commodityCode)}</td><td>${escHtml(it.packageCount)} ${escHtml(it.packageType)}</td><td>${escHtml(it.unitQuantity)}</td><td>${escHtml(formatNum(it.grossWeight))}</td><td>${escHtml(formatNum(it.netWeight))}</td><td>${escHtml(formatNum(it.itemValue))}</td></tr>`
    )
    .join('');
  const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>${escHtml(dec.docNumber)}</title><style>body{font-family:Tahoma,sans-serif;margin:20px;direction:rtl}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:right}th{background:#f1f5f9}</style></head><body><h2>اظهارنامه صادراتی ${escHtml(dec.docNumber)}</h2><table><thead><tr><th>ردیف</th><th>شرح کالا</th><th>کد تعرفه</th><th>بسته‌ها</th><th>تعداد واحد</th><th>ناخالص</th><th>خالص</th><th>ارزش قلمی</th></tr></thead><tbody>${rows || '<tr><td colspan="8">قلمی ثبت نشده است</td></tr>'}</tbody></table><!-- ${PDF_MARKER_START}${encoded}${PDF_MARKER_END} --></body></html>`;
  downloadTextFile(`epl-${dec.docNumber}.html`, html, 'text/html;charset=utf-8');
}

export async function extractEmbeddedDeclaration(file: File): Promise<Declaration | null> {
  const text = await file.text();
  const s = text.indexOf(PDF_MARKER_START);
  const e = text.indexOf(PDF_MARKER_END);
  if (s >= 0 && e > s) {
    const b64 = text.slice(s + PDF_MARKER_START.length, e).trim();
    const json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json) as Declaration;
  }
  return null;
}
