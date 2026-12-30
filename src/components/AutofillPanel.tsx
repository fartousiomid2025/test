import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ORIG_HEADER_FIELDS, ORIG_ITEM_FIELDS } from '../data/origCatalogs';
import type { CustomSelectors, Declaration, DeclarationItem } from '../types';
import { buildBookmarkletUrl, buildEplScript, buildUserscript, downloadTextFile } from '../utils/eplScripts';

interface AutofillPanelProps {
  declaration: Declaration;
  draftItem: DeclarationItem;
  selectors: CustomSelectors;
  onUpdateSelector: (key: string, selector: string) => void;
  onResetSelectors: () => void;
  onToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function AutofillPanel({
  declaration,
  draftItem,
  selectors,
  onUpdateSelector,
  onResetSelectors,
  onToast,
}: AutofillPanelProps) {
  const [copied, setCopied] = useState(false);
  const script = useMemo(
    () => buildEplScript(declaration, selectors, declaration.items[0] || draftItem),
    [declaration, selectors, draftItem]
  );
  const bookmarklet = useMemo(
    () => buildBookmarkletUrl(declaration, selectors, declaration.items[0] || draftItem),
    [declaration, selectors, draftItem]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      onToast('اسکریپت EPL کپی شد.', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('کپی خودکار ممکن نشد.', 'warning');
    }
  };

  const fields = [...ORIG_HEADER_FIELDS, ...ORIG_ITEM_FIELDS];

  return (
    <div className="space-y-4">
      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">اسکریپت ثبت خودکار در سامانه EPL</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              اسکریپت را کپی کرده و در کنسول مرورگر یا از طریق Userscript / Bookmarklet روی فرم EPL اجرا کنید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-xs font-semibold"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کپی شد' : 'کپی اسکریپت'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTextFile(`epl-autofill-${declaration.docNumber}.user.js`, buildUserscript(declaration, selectors, declaration.items[0] || draftItem), 'application/javascript;charset=utf-8');
                onToast('فایل Userscript دانلود شد.', 'success');
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium hover:border-[#1D70B8]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود Userscript</span>
            </button>
            <a
              href={bookmarklet}
              onClick={(e) => {
                e.preventDefault();
                onToast('این پیوند را روی نوار بوکمارک مرورگر بکشید.', 'info');
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-emerald-500 text-emerald-700 dark:text-emerald-300 text-xs font-medium"
            >
              بوکمارکلت EPL
            </a>
          </div>
        </div>
        <pre dir="ltr" className="max-h-72 overflow-auto rounded-md bg-slate-950 text-slate-200 p-3 text-[11px] font-mono leading-5">
          {script}
        </pre>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">سلکتورهای سفارشی CSS برای فیلدهای فعال</h3>
          <button
            type="button"
            onClick={onResetSelectors}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-300 dark:border-slate-700 text-xs hover:border-[#1D70B8]"
          >
            <RotateCcw className="w-3 h-3" />
            <span>بازنشانی</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
          {fields.map((f) => (
            <div key={`${f.scope}.${f.key}`}>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-1 truncate">{f.label}</label>
              <input
                type="text"
                dir="ltr"
                value={selectors[f.key] || ''}
                onChange={(e) => onUpdateSelector(f.key, e.target.value)}
                placeholder={`#${f.scope === 'header' ? 'f' : 'i'}_${f.key}`}
                className="w-full h-8 px-2 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-[#1D70B8]"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
