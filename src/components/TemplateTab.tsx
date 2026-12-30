import { Code2, Download, ExternalLink, FileDown, FileText, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { ORIG_DISABLED_FIELDS } from '../data/origCatalogs';
import type { CustomSelectors, Declaration, DeclarationItem } from '../types';
import { downloadSingleDeclarationJson, extractEmbeddedDeclaration } from '../utils/eplScripts';
import { AutofillPanel } from './AutofillPanel';
import { DeclarationForm } from './DeclarationForm';

interface TemplateTabProps {
  declaration: Declaration;
  draftItem: DeclarationItem;
  editingIndex: number;
  selectors: CustomSelectors;
  onHeaderChange: (key: keyof Declaration, value: string) => void;
  onItemChange: (key: keyof DeclarationItem, value: string) => void;
  onCommitItem: () => void;
  onCancelEdit: () => void;
  onEditItem: (index: number) => void;
  onDeleteItem: (index: number) => void;
  onResetTemplate: () => void;
  onRestoreTemplate: (dec: Declaration) => void;
  onUpdateSelector: (key: string, selector: string) => void;
  onResetSelectors: () => void;
  onOpenPrintPreview: () => void;
  onToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function TemplateTab({
  declaration,
  draftItem,
  editingIndex,
  selectors,
  onHeaderChange,
  onItemChange,
  onCommitItem,
  onCancelEdit,
  onEditItem,
  onDeleteItem,
  onResetTemplate,
  onRestoreTemplate,
  onUpdateSelector,
  onResetSelectors,
  onOpenPrintPreview,
  onToast,
}: TemplateTabProps) {
  const [subTab, setSubTab] = useState<'form' | 'autofill'>('form');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dec = await extractEmbeddedDeclaration(file);
      if (!dec) throw new Error('داده‌ای داخل این فایل یافت نشد.');
      onRestoreTemplate(dec);
      onToast('اظهارنامه از فایل بازیابی شد.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در بازیابی فایل.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Card — Exact match to Screenshot 3 */}
      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-start lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">
              قالب خام و ثبت خودکار اظهارنامه صادراتی
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              اطلاعات منتقل‌شده یا واردشده در قالب خام به‌صورت زنده در زیرتب «ثبت خودکار» به اسکریپت EPL تبدیل می‌شود.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-0.5 gap-0.5 sm:gap-0">
            <button
              type="button"
              onClick={() => setSubTab('form')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[38px] sm:h-8 px-2 sm:px-3 py-1 sm:py-0 rounded text-[11px] sm:text-xs font-medium transition-colors text-center sm:whitespace-nowrap ${
                subTab === 'form' ? 'bg-[#0F3A60] text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>قالب خام و PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('autofill')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[38px] sm:h-8 px-2 sm:px-3 py-1 sm:py-0 rounded text-[11px] sm:text-xs font-medium transition-colors text-center sm:whitespace-nowrap ${
                subTab === 'autofill' ? 'bg-[#0F3A60] text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 shrink-0" />
              <span>اسکریپت EPL</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <input ref={fileRef} type="file" accept="application/pdf,text/html,.pdf,.html" className="hidden" onChange={handleRestoreFile} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>بازیابی از PDF</span>
            </button>
            <button
              type="button"
              onClick={onOpenPrintPreview}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" />
              <span>خروجی PDF</span>
            </button>
            <button
              type="button"
              onClick={() => downloadSingleDeclarationJson(declaration)}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>دانلود JSON</span>
            </button>
            <button
              type="button"
              onClick={onResetTemplate}
              className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>خام جدید</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenPrintPreview}
            className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-[#0F3A60] dark:text-blue-300 whitespace-nowrap w-full sm:w-auto"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>باز کردن / دانلود فایل خام اصلی</span>
          </button>
        </div>
      </section>

      {subTab === 'form' ? (
        <div className="space-y-4">
          <DeclarationForm
            declaration={declaration}
            draftItem={draftItem}
            editingIndex={editingIndex}
            onTogglePrintPreview={onOpenPrintPreview}
            onHeaderChange={onHeaderChange}
            onItemChange={onItemChange}
            onCommitItem={onCommitItem}
            onCancelEdit={onCancelEdit}
            onEditItem={onEditItem}
            onDeleteItem={onDeleteItem}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هر مقداری را که اینجا وارد کنید یا از تب‌های دیگر منتقل کرده باشید، آماده تولید اسکریپت تکمیل خودکار EPL است.
            </p>
            <button
              type="button"
              onClick={() => setSubTab('autofill')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-4 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Code2 className="w-4 h-4" />
              <span>مشاهده اسکریپت ثبت خودکار</span>
            </button>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              فیلدهای غیرفعال و خودکار که از آزمون عملی ۲۰۰ سناریویی حذف شده‌اند:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {ORIG_DISABLED_FIELDS.map((item) => (
                <div key={item} className="truncate">
                  · {item}
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <AutofillPanel
          declaration={declaration}
          draftItem={draftItem}
          selectors={selectors}
          onUpdateSelector={onUpdateSelector}
          onResetSelectors={onResetSelectors}
          onToast={onToast}
        />
      )}
    </div>
  );
}
