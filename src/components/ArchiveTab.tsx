import {
  Check,
  Download,
  FileCode2,
  HelpCircle,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppSnapshot, Declaration, VoiceStatus } from '../types';
import { downloadSingleDeclarationJson, exportStandaloneHtml } from '../utils/eplScripts';
import { estimateHtmlExportBytes, formatBytes, formatMB, formatNum, normalizeFa, parseNum } from '../utils/format';
import { getGomrokAudioStats } from '../utils/gomrokAudio';
import type { GomrokDataState } from '../utils/gomrokTypes';
import { ArchiveGuidePanel } from './ArchiveGuidePanel';
import {
  exportFullSoftwareAudioJson,
  importFullSoftwareAudioJson,
  importVoicePackJson,
  isFullAudioPackJson,
  isVoicePackJson,
} from '../utils/voiceStore';

interface ArchiveTabProps {
  archive: Declaration[];
  snapshot: AppSnapshot;
  voiceStatus: VoiceStatus;
  onVoiceStatusChange: (status: VoiceStatus) => void;
  onEdit: (dec: Declaration) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onImportDeclarations: (items: Declaration[]) => void;
  onImportGomrok?: (next: Partial<GomrokDataState>) => void;
  onToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function ArchiveTab({
  archive,
  snapshot,
  voiceStatus,
  onVoiceStatusChange,
  onEdit,
  onDelete,
  onRename,
  onImportDeclarations,
  onImportGomrok,
  onToast,
}: ArchiveTabProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [exportingHtml, setExportingHtml] = useState(false);
  const [exportingVoice, setExportingVoice] = useState(false);
  const [voiceExportLabel, setVoiceExportLabel] = useState('');
  const [gomrokAudio, setGomrokAudio] = useState({ count: 0, totalBytes: 0 });
  const [guideOpen, setGuideOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getGomrokAudioStats()
      .then((s) => setGomrokAudio({ count: s.count, totalBytes: s.totalBytes }))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeFa(query);
    if (!q) return archive;
    return archive.filter(
      (r) =>
        normalizeFa(r.docNumber).includes(q) ||
        normalizeFa(r.title).includes(q) ||
        normalizeFa(r.exporterCode).includes(q) ||
        normalizeFa(r.destinationCountry).includes(q) ||
        normalizeFa(r.sourceTab || '').includes(q)
    );
  }, [archive, query]);

  const htmlEstBytes = estimateHtmlExportBytes(snapshot);
  const hasAnyAudio = voiceStatus.ready || gomrokAudio.count > 0;

  const startRename = (rec: Declaration) => {
    setEditingId(rec.id);
    setEditingTitle(rec.title || '');
  };

  const commitRename = () => {
    if (editingId && editingTitle.trim()) {
      onRename(editingId, editingTitle.trim());
    }
    setEditingId(null);
  };

  const handleExportHtml = async () => {
    setExportingHtml(true);
    try {
      const res = await exportStandaloneHtml(snapshot);
      onToast(`فایل HTML مستقل (شامل تب‌های گمرک و اظهارنامه، بدون صدا) ذخیره شد (${formatBytes(res.sizeBytes)}).`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در خروجی HTML.', 'error');
    } finally {
      setExportingHtml(false);
    }
  };

  const handleExportVoiceJson = async () => {
    if (!hasAnyAudio) {
      onToast('ابتدا بسته صوتی فارسی یا صداهای آموزشی گمرک را دانلود کنید.', 'warning');
      return;
    }
    setExportingVoice(true);
    setVoiceExportLabel('آماده‌سازی...');
    try {
      const res = await exportFullSoftwareAudioJson((lbl) => setVoiceExportLabel(lbl));
      onToast(
        `خروجی JSON تمام صداهای نرم‌افزار ذخیره شد (موتور صوتی: ${res.hasVosk ? 'بله' : 'خیر'}، کلیپ‌های گمرک: ${res.gomrokCount}).`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در خروجی JSON صدا.', 'error');
    } finally {
      setExportingVoice(false);
      setVoiceExportLabel('');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;

      // 1) Unified Full Software Audio Pack JSON (Vosk + Gomrok clips)
      if (isFullAudioPackJson(parsed)) {
        const res = await importFullSoftwareAudioJson(parsed);
        onVoiceStatusChange(res.status);
        const s = await getGomrokAudioStats();
        setGomrokAudio({ count: s.count, totalBytes: s.totalBytes });
        onToast(`صداهای نرم‌افزار بازیابی شد (موتور صوتی: ${res.status.ready ? 'آماده' : 'خیر'}، کلیپ‌های گمرک: ${res.gomrokCount}).`, 'success');
        return;
      }

      // 2) Legacy Vosk-only Voice Pack JSON
      if (isVoicePackJson(parsed)) {
        const status = await importVoicePackJson(parsed);
        onVoiceStatusChange(status);
        onToast(`بسته صوتی فارسی (${formatMB(status.totalBytes)} MB) با موفقیت وارد شد.`, 'success');
        return;
      }

      // 3) Gomrok progress / HS codes backup JSON
      if (parsed && typeof parsed === 'object' && ('type' in parsed && (parsed as { type?: string }).type === 'gomrok-backup')) {
        const data = parsed as Partial<GomrokDataState>;
        onImportGomrok?.(data);
        onToast('پشتیبان تب گمرک بازیابی شد.', 'success');
        return;
      }

      // 4) Declaration Archive JSON
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { items?: unknown }).items)) {
        const items = (parsed as { items: Declaration[] }).items;
        onImportDeclarations(items);
        onToast(`${items.length} اظهارنامه از فایل JSON وارد شد.`, 'success');
        return;
      }
      if (Array.isArray(parsed)) {
        onImportDeclarations(parsed as Declaration[]);
        onToast(`${parsed.length} اظهارنامه وارد شد.`, 'success');
        return;
      }
      if (parsed && typeof parsed === 'object' && 'docNumber' in parsed) {
        onImportDeclarations([parsed as Declaration]);
        onToast('یک اظهارنامه وارد بایگانی شد.', 'success');
        return;
      }
      throw new Error('ساختار فایل JSON معتبر نیست.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در ورود فایل JSON.', 'error');
    }
  };

  return (
    <section className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
        {/* Header with Import, Full Audio JSON Export, HTML Export, and Guide button */}
        <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-start lg:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">
                بایگانی اظهارنامه‌ها (خودکار و بدون تکرار)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                مجموع: {archive.length} پرونده · خروجی HTML شامل تب‌های ادغام‌شده گمرک و اظهارنامه است
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
              <div className="relative w-full sm:w-56">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجو در عنوان، شماره، شناسه یا منبع..."
                  className="h-9 sm:h-8 w-full pr-8 pl-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1D70B8]"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="ورود JSON بایگانی، بسته صوتی یا پشتیبان گمرک"
                  className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>ورود JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportVoiceJson}
                  disabled={exportingVoice || !hasAnyAudio}
                  title={hasAnyAudio ? 'خروجی JSON از تمام صداهای نرم‌افزار (Vosk + کلیپ‌های گمرک)' : 'ابتدا صداهای نرم‌افزار را دانلود کنید'}
                  className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded border border-emerald-500/60 bg-emerald-50/70 dark:bg-emerald-950/30 hover:border-emerald-600 disabled:opacity-50 text-xs font-medium text-emerald-800 dark:text-emerald-300 whitespace-nowrap"
                >
                  {exportingVoice ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Volume2 className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">{exportingVoice ? voiceExportLabel || 'خروجی صدا...' : 'خروجی JSON صدا'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportHtml}
                  disabled={exportingHtml}
                  title="دریافت کل برنامه با تمامی تب‌های جدید و ادغام‌شده در یک فایل HTML مستقل (بدون صدا)"
                  className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  {exportingHtml ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <FileCode2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>html</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGuideOpen((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded border text-xs font-semibold whitespace-nowrap transition-colors ${
                    guideOpen
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:border-amber-500'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>راهنما</span>
                </button>
              </div>
            </div>
          </div>

          {/* Unified Size Info Strip */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-3 py-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px]">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300 tabular-nums">
              <span>
                حجم تخمینی خروجی HTML (بدون صدا): <strong className="text-[#0F3A60] dark:text-blue-300">{formatBytes(htmlEstBytes)}</strong>
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span>
                بسته تشخیص گفتار فارسی (Vosk):{' '}
                <strong className="text-emerald-700 dark:text-emerald-300">
                  {voiceStatus.ready ? `${formatMB(voiceStatus.totalBytes)} MB` : 'دانلود نشده'}
                </strong>
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span>
                صداهای آموزشی گمرک:{' '}
                <strong className="text-emerald-700 dark:text-emerald-300">
                  {gomrokAudio.count > 0 ? `${gomrokAudio.count} کلیپ (${formatBytes(gomrokAudio.totalBytes)})` : 'دانلود نشده'}
                </strong>
              </span>
            </div>
            <span className="text-slate-400 dark:text-slate-500">
              «خروجی JSON صدا» شامل هر دو بخش صوتی نرم‌افزار است.
            </span>
          </div>

          {/* Expandable Step-by-Step APK & PWA Guide Panel */}
          {guideOpen && <ArchiveGuidePanel onToast={onToast} />}
        </div>

        {/* Archive Table */}
        <div className="md:hidden px-3 py-1.5 text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
          برای دیدن همه ستون‌ها، جدول را به چپ یا راست بکشید.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">شماره سند</th>
                <th className="px-3.5 py-2.5 font-semibold">عنوان</th>
                <th className="px-3.5 py-2.5 font-semibold">منبع</th>
                <th className="px-3.5 py-2.5 font-semibold">صادرکننده</th>
                <th className="px-3.5 py-2.5 font-semibold">مقصد</th>
                <th className="px-3.5 py-2.5 font-semibold">اقلام / ارزش</th>
                <th className="px-3.5 py-2.5 font-semibold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 dark:text-slate-500">
                    {archive.length === 0
                      ? 'هنوز اظهارنامه‌ای ثبت نشده است. با ورود اطلاعات در تب‌های «اظهارنامه» یا «قالب خام»، به‌طور خودکار اینجا اضافه می‌شود.'
                      : 'پرونده‌ای مطابق جستجو یافت نشد.'}
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => {
                  const total = (rec.items || []).reduce((sum, it) => sum + parseNum(it.itemValue), 0);
                  const isEditing = editingId === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3.5 py-2.5 font-mono text-[#0F3A60] dark:text-blue-300 whitespace-nowrap" dir="ltr">
                        {rec.docNumber}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium min-w-[180px] max-w-[260px]">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="h-7 flex-1 min-w-0 px-2 text-xs rounded border border-[#1D70B8] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={commitRename}
                              aria-label="ثبت نام جدید"
                              className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="انصراف"
                              className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="truncate">{rec.title || '—'}</span>
                            <button
                              type="button"
                              onClick={() => startRename(rec)}
                              title="ویرایش عنوان"
                              aria-label="ویرایش عنوان"
                              className="p-0.5 text-slate-400 hover:text-[#1D70B8] shrink-0"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {rec.sourceTab || 'اظهارنامه'}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono max-w-[160px] truncate" dir="ltr">
                        {rec.exporterCode || rec.exporterName || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">{rec.destinationCountry || '—'}</td>
                      <td className="px-3.5 py-2.5 font-mono whitespace-nowrap">
                        {(rec.items || []).length} قلم · {formatNum(total)} {rec.currency || ''}
                      </td>
                      <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEdit(rec)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#0F3A60] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>ویرایش</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadSingleDeclarationJson(rec)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Download className="w-3 h-3" />
                          <span>JSON</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(rec.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
