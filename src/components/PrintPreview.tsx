import { Printer, X } from 'lucide-react';
import { ORIG_HEADER_FIELDS } from '../data/origCatalogs';
import type { Declaration } from '../types';
import { formatNum } from '../utils/format';

interface PrintPreviewProps {
  declaration: Declaration;
  onClose: () => void;
}

export function PrintPreview({ declaration: d, onClose }: PrintPreviewProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-xl bg-white text-slate-900 shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 bg-slate-50 print:hidden">
          <div className="text-sm font-bold">پیش‌نمایش رسمی A4 — {d.docNumber}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded bg-[#1D70B8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#165A96]"
            >
              <Printer className="w-3.5 h-3.5" />
              چاپ / ذخیره PDF
            </button>
            <button type="button" onClick={onClose} className="rounded p-1.5 text-slate-500 hover:bg-slate-200" aria-label="بستن">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="pdf-sheet p-6 space-y-4">
          <div className="flex items-start justify-between border-b-2 border-[#0F3A60] pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F3A60]">اظهارنامه صادراتی (epl template)</h2>
              <p className="text-xs text-slate-600 mt-0.5">{d.title}</p>
            </div>
            <div className="text-left text-xs text-slate-600 tabular-nums font-mono">
              <div>{d.docNumber}</div>
              <div>{d.updatedAt?.slice(0, 10)}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {ORIG_HEADER_FIELDS.map((f) => {
              const val = String((d as unknown as Record<string, unknown>)[f.key] ?? '').trim();
              return (
                <div key={f.key} className="border border-slate-300 rounded p-2">
                  <div className="text-[10px] text-slate-500 mb-0.5">{f.label}</div>
                  <div className="font-semibold text-slate-900 break-words">{val || '—'}</div>
                </div>
              );
            })}
          </div>

          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 p-1.5">ردیف</th>
                <th className="border border-slate-300 p-1.5">شرح کالا</th>
                <th className="border border-slate-300 p-1.5">کد تعرفه</th>
                <th className="border border-slate-300 p-1.5">بسته‌ها</th>
                <th className="border border-slate-300 p-1.5">تعداد واحد</th>
                <th className="border border-slate-300 p-1.5">ناخالص</th>
                <th className="border border-slate-300 p-1.5">خالص</th>
                <th className="border border-slate-300 p-1.5">ارزش قلمی</th>
              </tr>
            </thead>
            <tbody>
              {d.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-slate-300 p-3 text-center text-slate-500">
                    هنوز ردیف کالایی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                d.items.map((row, i) => (
                  <tr key={row.id}>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">{row.rowNumber || i + 1}</td>
                    <td className="border border-slate-300 p-1.5">{row.goodsDescription || '—'}</td>
                    <td className="border border-slate-300 p-1.5 font-mono text-center" dir="ltr">{row.commodityCode || '—'}</td>
                    <td className="border border-slate-300 p-1.5 tabular-nums">{row.packageCount} {row.packageType}</td>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">{row.unitQuantity || '—'}</td>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">{formatNum(row.grossWeight)}</td>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">{formatNum(row.netWeight)}</td>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">{formatNum(row.itemValue)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
