import { Bookmark, Download, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import hsDataJson from '../../data/gomrok/hsData.json';
import { normalizeFa } from '../../utils/format';
import type { HsCodeItem, HsSection } from '../../utils/gomrokTypes';
import { classifyHsChapter, normalizeHsDigits } from '../../utils/hsClassifier';

const HS_DATA = hsDataJson as { sections: HsSection[]; codes: HsCodeItem[] };

interface HsCodeSubTabProps {
  customHsCodes: HsCodeItem[];
  bookmarkedCodes: string[];
  onToggleBookmark: (code: string) => void;
  onAddCustomCode: (item: HsCodeItem) => void;
  onDeleteCustomCode: (code: string) => void;
  onImportCustomCodes: (items: HsCodeItem[]) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function HsCodeSubTab({
  customHsCodes,
  bookmarkedCodes,
  onToggleBookmark,
  onAddCustomCode,
  onDeleteCustomCode,
  onImportCustomCodes,
  onToast,
}: HsCodeSubTabProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [flow, setFlow] = useState<'all' | 'export' | 'import' | 'both' | 'bookmarked'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newNameFa, setNewNameFa] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newDuty, setNewDuty] = useState('0');
  const [newUnit, setNewUnit] = useState('کیلوگرم');
  const [newNotes, setNewNotes] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const allCodes = useMemo(() => {
    const map = new Map<string, HsCodeItem & { isCustom?: boolean }>();
    for (const c of HS_DATA.codes) map.set(c.code, c);
    for (const c of customHsCodes) map.set(c.code, { ...c, isCustom: true });
    return Array.from(map.values());
  }, [customHsCodes]);

  const categories = useMemo(() => Array.from(new Set(allCodes.map((c) => c.category))), [allCodes]);

  const filtered = useMemo(() => {
    const q = normalizeFa(query);
    const qDigits = normalizeHsDigits(query);
    return allCodes.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (flow === 'bookmarked' && !bookmarkedCodes.includes(item.code)) return false;
      if (flow !== 'all' && flow !== 'bookmarked' && item.flow !== flow && item.flow !== 'both') return false;
      if (!q) return true;
      return (
        item.code.includes(qDigits || q) ||
        normalizeFa(item.nameFa).includes(q) ||
        normalizeFa(item.nameEn).includes(q) ||
        normalizeFa(item.category).includes(q) ||
        normalizeFa(item.notes).includes(q)
      );
    });
  }, [allCodes, query, category, flow, bookmarkedCodes]);

  const classifierHint = useMemo(() => {
    const digits = normalizeHsDigits(newCode);
    if (digits.length < 2) return null;
    return classifyHsChapter(digits);
  }, [newCode]);

  const handleAdd = () => {
    const digits = normalizeHsDigits(newCode);
    if (digits.length < 4 || !newNameFa.trim()) {
      onToast('کد تعرفه (حداقل ۴ رقم) و نام فارسی کالا را وارد کنید.', 'warning');
      return;
    }
    const cls = classifyHsChapter(digits);
    onAddCustomCode({
      code: digits.padEnd(8, '0').slice(0, 10),
      chapter: digits.slice(0, 2),
      nameFa: newNameFa.trim(),
      nameEn: newNameEn.trim(),
      category: cls.category,
      flow: 'both',
      unit: newUnit.trim() || 'کیلوگرم',
      dutyPercent: Number(newDuty) || 0,
      usdMin: 0,
      usdMax: 0,
      permits: [],
      notes: newNotes.trim() || cls.titleFa,
    });
    setNewCode('');
    setNewNameFa('');
    setNewNameEn('');
    setNewDuty('0');
    setNewNotes('');
    setShowAdd(false);
    onToast('کد تعرفه سفارشی ذخیره شد.', 'success');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(allCodes, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hs-codes-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.hsCodes) ? parsed.hsCodes : [];
      const valid = arr.filter((x: unknown): x is HsCodeItem => Boolean(x && typeof x === 'object' && 'code' in x && 'nameFa' in x));
      if (valid.length === 0) throw new Error('فایل JSON معتبر نیست.');
      onImportCustomCodes(valid);
      onToast(`${valid.length} کد تعرفه وارد شد.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در ورود فایل JSON.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">بانک کد تعرفه گمرکی (HS Code)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {allCodes.length} کد تعرفه · {HS_DATA.sections.length} بخش بین‌المللی · نمایش {filtered.length} مورد
            </p>
          </div>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-2 sm:px-3 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-[11px] sm:text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>افزودن کد</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-2 sm:px-3 rounded border border-slate-300 dark:border-slate-700 text-[11px] sm:text-xs text-slate-700 dark:text-slate-200 hover:border-[#1D70B8] whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>ورود JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-2 sm:px-3 rounded border border-slate-300 dark:border-slate-700 text-[11px] sm:text-xs text-slate-700 dark:text-slate-200 hover:border-[#1D70B8] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>خروجی</span>
            </button>
          </div>
        </div>

        {/* Add Custom HS Code Form */}
        {showAdd && (
          <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="کد ۸ رقمی (مثلاً 08025100)"
                dir="ltr"
                className="h-8 px-2.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={newNameFa}
                onChange={(e) => setNewNameFa(e.target.value)}
                placeholder="شرح فارسی کالا"
                className="h-8 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="نام انگلیسی (اختیاری)"
                dir="ltr"
                className="h-8 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex gap-2">
                <input
                  value={newDuty}
                  onChange={(e) => setNewDuty(e.target.value)}
                  placeholder="ماخذ %"
                  className="h-8 w-20 px-2 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="واحد"
                  className="h-8 flex-1 px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                {classifierHint ? `دسته‌بندی خودکار: فصل ${classifierHint.section} — ${classifierHint.category}` : 'برای تشخیص خودکار فصل، حداقل ۲ رقم اول کد را وارد کنید.'}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <input
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="یادداشت یا مجوزها (اختیاری)"
                  className="h-9 sm:h-8 w-full sm:w-56 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={handleAdd}
                  className="h-9 sm:h-8 px-3 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium whitespace-nowrap"
                >
                  ثبت کد
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو بر اساس کد تعرفه، نام فارسی، انگلیسی یا یادداشت..."
              className="h-9 sm:h-8 w-full pr-8 pl-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-[#1D70B8]"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 sm:h-8 w-full sm:w-auto px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-w-0"
            >
              <option value="all">همه دسته‌ها</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={flow}
              onChange={(e) => setFlow(e.target.value as typeof flow)}
              className="h-9 sm:h-8 w-full sm:w-auto px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-w-0"
            >
              <option value="all">همه رویه‌ها</option>
              <option value="export">صادراتی</option>
              <option value="import">وارداتی</option>
              <option value="both">صادرات و واردات</option>
              <option value="bookmarked">نشان‌شده‌ها ({bookmarkedCodes.length})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="md:hidden px-3 py-1.5 text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
          برای دیدن همه ستون‌ها، جدول را به چپ یا راست بکشید.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2.5 font-semibold">کد تعرفه</th>
                <th className="px-3 py-2.5 font-semibold">شرح کالا</th>
                <th className="px-3 py-2.5 font-semibold">دسته‌بندی</th>
                <th className="px-3 py-2.5 font-semibold">واحد / ماخذ</th>
                <th className="px-3 py-2.5 font-semibold">ارزش مرجع ($)</th>
                <th className="px-3 py-2.5 font-semibold">مجوزها و نکات</th>
                <th className="px-3 py-2.5 font-semibold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    کد تعرفه‌ای مطابق جستجو یافت نشد.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const marked = bookmarkedCodes.includes(item.code);
                  return (
                    <tr key={item.code} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                      <td className="px-3 py-2.5 font-mono font-bold text-[#0F3A60] dark:text-blue-300 whitespace-nowrap" dir="ltr">
                        {item.code}
                      </td>
                      <td className="px-3 py-2.5 min-w-[180px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{item.nameFa}</div>
                        {item.nameEn && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5" dir="ltr">
                            {item.nameEn}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{item.category}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                        <div>{item.unit}</div>
                        <div className="text-[10px] text-slate-500">ماخذ: {item.dutyPercent}%</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono whitespace-nowrap" dir="ltr">
                        {item.usdMax > 0 ? `${item.usdMin} - ${item.usdMax}` : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-600 dark:text-slate-300 max-w-xs">
                        {item.permits?.length > 0 && (
                          <div className="text-amber-700 dark:text-amber-300 mb-0.5">مجوزها: {item.permits.join('، ')}</div>
                        )}
                        <div>{item.notes}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(item.code)}
                          title="نشان کردن"
                          className={`p-1 rounded ${marked ? 'text-amber-500' : 'text-slate-400 hover:text-[#1D70B8]'}`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${marked ? 'fill-current' : ''}`} />
                        </button>
                        {'isCustom' in item && item.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomCode(item.code)}
                            title="حذف کد سفارشی"
                            className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
