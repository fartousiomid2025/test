import { CheckCircle2, Download, Loader2, Mic, Square, Trash2, Zap, AlertCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FocusedField, ParsedSmartFill, VoiceDownloadProgress, VoiceStatus } from '../types';
import { formatMB } from '../utils/format';
import { parseSmartFillText, stripFieldClauseFromText } from '../utils/smartParser';
import {
  deleteVoicePack,
  downloadVoicePack,
  getMicPermissionState,
  startOfflineVoiceSession,
  type MicPermState,
  type OfflineVoiceSession,
} from '../utils/voiceStore';

interface VoicePanelProps {
  compact?: boolean;
  embedded?: boolean;
  voiceStatus: VoiceStatus;
  onVoiceStatusChange: (status: VoiceStatus) => void;
  focusedField?: FocusedField;
  clearSignal?: { fieldKey: string; label: string; nonce: number } | null;
  onApply: (parsed: ParsedSmartFill) => void;
  onTextChange?: (text: string) => void;
  onToast?: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

const PROMPT_KEY = 'epl_voice_prompt_v1';

const SAMPLES = [
  'صادرات عام و قطعی، حمل یکسره، کد تعرفه 09102010، بیست کارتن، وزن خالص دویست کیلو، امارات، فوب، درهم، شهید رجایی',
  'استان مبدأ کرمان، نوع صادرات عام و قطعی، کد تعرفه 08025100، 15 کارتن، آلمان، یورو، فوب',
  'حمل یکسره، استان مبدأ یزد، کد تعرفه 25232900، کل بسته 20، اقلام 10، عراق، دلار',
];

export function VoicePanel({
  compact = false,
  embedded = false,
  voiceStatus,
  onVoiceStatusChange,
  focusedField = null,
  clearSignal = null,
  onApply,
  onTextChange,
  onToast,
}: VoicePanelProps) {
  const [text, setText] = useState<string>(() => {
    try {
      return localStorage.getItem(PROMPT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [partial, setPartial] = useState('');
  const [recording, setRecording] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micPerm, setMicPerm] = useState<MicPermState>('prompt');
  const [filledCount, setFilledCount] = useState(0);
  const [progress, setProgress] = useState<VoiceDownloadProgress>({ phase: 'idle', percent: 0, message: '' });

  const sessionRef = useRef<OfflineVoiceSession | null>(null);
  const textRef = useRef(text);
  const focusedRef = useRef<FocusedField>(focusedField);
  const suppressedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    textRef.current = text;
    onTextChange?.(text);
    try {
      localStorage.setItem(PROMPT_KEY, text);
    } catch {
      // ignore
    }
  }, [text, onTextChange]);

  useEffect(() => {
    focusedRef.current = focusedField;
    if (focusedField && suppressedRef.current.has(focusedField.key)) {
      suppressedRef.current.delete(focusedField.key);
    }
  }, [focusedField]);

  // Permanent sync when user clears a field (e.g. topNotes) in the form
  useEffect(() => {
    if (!clearSignal) return;
    suppressedRef.current.add(clearSignal.fieldKey);
    const cleaned = stripFieldClauseFromText(textRef.current, clearSignal.fieldKey);
    setText(cleaned);
    textRef.current = cleaned;
    setPartial('');
    onToast?.(`عبارت «${clearSignal.label}» از متن صوتی نیز پاک شد.`, 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearSignal?.nonce]);

  useEffect(() => {
    getMicPermissionState().then(setMicPerm).catch(() => {});
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  const downloading =
    progress.phase === 'runtime' ||
    progress.phase === 'preparing' ||
    progress.phase === 'downloading' ||
    progress.phase === 'saving';

  const handleDownload = async () => {
    setErrorMsg(null);
    try {
      const updated = await downloadVoicePack((p) => setProgress(p));
      onVoiceStatusChange(updated);
      onToast?.(`بسته صوتی فارسی (${formatMB(updated.totalBytes)} MB) ذخیره شد.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در دانلود بسته صوتی فارسی.';
      setErrorMsg(msg);
      onToast?.(msg, 'error');
    }
  };

  const handleDelete = async () => {
    if (recording) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setRecording(false);
    }
    await deleteVoicePack();
    onVoiceStatusChange({
      ...voiceStatus,
      runtimeCached: false,
      modelCached: false,
      ready: false,
      runtimeBytes: 0,
      modelBytes: 0,
      totalBytes: 0,
      updatedAt: null,
    });
    setProgress({ phase: 'idle', percent: 0, message: '' });
    onToast?.('مدل صوتی از حافظه مرورگر حذف شد.', 'info');
  };

  const runQuickFill = (input: string, silent = false) => {
    const raw = input.trim();
    if (!raw) return;
    if (!silent) suppressedRef.current.clear();
    const parsed = parseSmartFillText(raw, {
      focusedField: focusedRef.current,
      suppressedFields: silent ? suppressedRef.current : new Set(),
    });
    onApply(parsed);
    setFilledCount(parsed.detectedFields.length);
    if (parsed.clearedFields.some((c) => c.key === 'topNotes')) {
      const stripped = stripFieldClauseFromText(raw, 'topNotes');
      setText(stripped);
      textRef.current = stripped;
    }
    if (!silent) {
      if (parsed.detectedFields.length === 0 && parsed.clearedFields.length === 0) {
        onToast?.('گزینه مشخصی شناسایی نشد.', 'warning');
      } else {
        onToast?.(`${parsed.detectedFields.length} فیلد تکمیل شد.`, 'success');
      }
    }
  };

  const handleToggleMic = async () => {
    setErrorMsg(null);
    if (recording) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setRecording(false);
      setPartial('');
      return;
    }

    if (!voiceStatus.ready) {
      setErrorMsg('ابتدا دکمه «دانلود صدای فارسی آفلاین (۱ بار)» را بزنید.');
      return;
    }

    setLoadingModel(true);
    try {
      const session = await startOfflineVoiceSession({
        onPartial: (p) => setPartial(p),
        onResult: (utterance) => {
          const clean = utterance.trim();
          if (!clean) return;
          const activeFocus = focusedRef.current;
          const parsed = parseSmartFillText(clean, {
            focusedField: activeFocus,
            suppressedFields: suppressedRef.current,
          });
          if (parsed.detectedFields.length > 0 || parsed.clearedFields.length > 0) {
            onApply(parsed);
            setFilledCount((n) => n + parsed.detectedFields.length);
          }

          if (parsed.clearedFields.some((c) => c.key === 'topNotes')) {
            const stripped = stripFieldClauseFromText(textRef.current, 'topNotes');
            setText(stripped);
            textRef.current = stripped;
          } else {
            const needsPrefix =
              activeFocus &&
              parsed.focusedFieldUsed &&
              !clean.includes(activeFocus.label) &&
              activeFocus.key !== 'topNotes';
            const piece = needsPrefix ? `${activeFocus.label} ${clean}` : clean;
            const merged = textRef.current ? `${textRef.current} ${piece}` : piece;
            setText(merged);
            textRef.current = merged;
          }
          setPartial('');
        },
        onError: (e) => setErrorMsg(e),
      });
      sessionRef.current = session;
      setRecording(true);
      setMicPerm('granted');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'دسترسی به میکروفون برقرار نشد.';
      setErrorMsg(msg);
      if (msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')) {
        setMicPerm('denied');
      }
    } finally {
      setLoadingModel(false);
    }
  };

  return (
    <section
      className={
        embedded
          ? 'pt-3 border-t border-slate-200 dark:border-slate-800'
          : `bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg ${
              compact ? 'p-3.5' : 'p-5'
            }`
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
        <div>
          <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300 flex items-center gap-1.5">
            <Mic className="w-4 h-4 text-[#1D70B8]" />
            <span>گفتار فارسی و تکمیل زنده فرم (کاملاً آفلاین)</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            کافیست نام گزینه را بدون برچسب بگویید (مثلاً «صادرات عام و قطعی»، «حمل یکسره»، «کارتن»، «فوب»، «امارات»)؛ متن با توقف و شروع مجدد حفظ می‌شود و فیلدها یکی‌یکی همزمان با صحبت پر می‌شوند.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          {voiceStatus.ready ? (
            <>
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>آماده آفلاین ({formatMB(voiceStatus.totalBytes)} MB)</span>
              </span>
              <button
                type="button"
                onClick={handleDelete}
                title="حذف مدل صوتی ذخیره‌شده"
                aria-label="حذف مدل صوتی ذخیره‌شده"
                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded border border-[#1D70B8]/50 bg-blue-50/70 dark:bg-blue-950/30 hover:border-[#1D70B8] text-[#0F3A60] dark:text-blue-200 font-medium whitespace-nowrap disabled:opacity-60"
            >
              {downloading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
              <span>{downloading ? `در حال دانلود ${progress.percent}٪` : 'دانلود صدای فارسی آفلاین (۱ بار)'}</span>
            </button>
          )}
        </div>
      </div>

      {downloading && (
        <div className="mb-2.5 space-y-1">
          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#1D70B8] transition-all duration-200" style={{ width: `${progress.percent}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{progress.message}</span>
            <span>{progress.percent}٪</span>
          </div>
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (!e.target.value.trim()) setFilledCount(0);
        }}
        rows={compact ? 3 : 4}
        placeholder="مثال: صادرات عام و قطعی، حمل یکسره، کد تعرفه 09102010، بیست کارتن، وزن خالص دویست کیلو، امارات، فوب، درهم، شهید رجایی..."
        className="w-full p-2.5 text-xs leading-relaxed rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#1D70B8] focus:ring-1 focus:ring-[#1D70B8]/30 resize-y"
      />

      {recording && (
        <div className="mt-2 p-2.5 rounded-md border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
          <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse mt-1.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">در حال ضبط کاملاً آفلاین (بدون محدودیت زمانی)...</span>
              {filledCount > 0 && (
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                  تکمیل زنده: {filledCount} فیلد
                </span>
              )}
            </div>
            {partial && <div className="mt-1 text-slate-800 dark:text-slate-100 break-words">{partial}</div>}
          </div>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-400 dark:text-slate-500">نمونه‌ها:</span>
        {SAMPLES.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setText(s);
              runQuickFill(s, false);
            }}
            className="text-[11px] px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D70B8] hover:text-[#0F3A60] dark:hover:text-blue-300 transition-colors"
          >
            {idx === 0 ? 'زعفران به امارات' : idx === 1 ? 'پسته به آلمان' : 'سیمان به عراق'}
          </button>
        ))}
        {focusedField && (
          <span className="mr-auto text-[11px] text-[#1D70B8] dark:text-blue-300">
            مقصد فعال گفتار: <strong>{focusedField.label}</strong>
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggleMic}
          disabled={loadingModel || downloading}
          className={`inline-flex items-center gap-1.5 h-9 px-4 rounded text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 ${
            recording ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-[#0F3A60] hover:bg-[#0B2D4B] text-white'
          }`}
        >
          {loadingModel ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : recording ? (
            <Square className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
          <span>
            {loadingModel
              ? 'بارگذاری مدل آفلاین...'
              : recording
                ? 'توقف گفتار (متن حفظ می‌شود)'
                : text.trim()
                  ? 'ادامه گفتار فارسی (آفلاین)'
                  : 'شروع گفتار فارسی (آفلاین)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => runQuickFill(text, false)}
          disabled={loadingModel}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-60"
        >
          <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>پر کردن سریع آفلاین</span>
        </button>

        {text && !recording && (
          <button
            type="button"
            onClick={() => {
              setText('');
              textRef.current = '';
              setFilledCount(0);
              suppressedRef.current.clear();
            }}
            className="text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 px-2 transition-colors"
          >
            پاک کردن متن
          </button>
        )}
      </div>

      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        این بخش کاملاً آفلاین و بدون محدودیت زمانی یا دفعات شروع کار می‌کند. پس از هر توقف و شروع دوباره، ادامه صحبت شما به انتهای متن قبلی اضافه می‌شود و تا زمانی که خودتان دکمه «پاک کردن متن» را نزنید هیچ متنی حذف نمی‌شود.
        {micPerm === 'granted' ? ' · دسترسی میکروفون تایید شده است.' : ''}
      </p>

      {errorMsg && (
        <div className="mt-3 flex items-start gap-2 p-2.5 rounded border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
    </section>
  );
}
