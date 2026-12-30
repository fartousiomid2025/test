import { AlertCircle, Download, HardDrive, Loader2, Trash2, Upload, Volume2, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatBytes } from '../../utils/format';
import {
  buildAllGomrokAudioClips,
  checkServerCachedClipIds,
  clearGomrokAudioClips,
  fetchAndCacheTtsClip,
  getGomrokAudioStats,
  PERSIAN_VOICES,
  useGlobalVoice,
  type PersianVoiceId,
} from '../../utils/gomrokAudio';
import type { GomrokDataState } from '../../utils/gomrokTypes';

interface StorageSubTabProps {
  gomrokState: GomrokDataState;
  onImportGomrokState: (next: Partial<GomrokDataState>) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function StorageSubTab({ gomrokState, onImportGomrokState, onToast }: StorageSubTabProps) {
  const [voice, setVoice] = useGlobalVoice();
  const activeVoiceMeta = PERSIAN_VOICES.find((v) => v.id === voice) || PERSIAN_VOICES[0];

  const allClips = useMemo(() => buildAllGomrokAudioClips(), []);
  const groups = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of allClips) map.set(c.group, (map.get(c.group) || 0) + 1);
    return Array.from(map.entries());
  }, [allClips]);

  const [audioStats, setAudioStats] = useState<{
    count: number;
    totalBytes: number;
    clipIds: string[];
    perVoice: Record<PersianVoiceId, { count: number; bytes: number }>;
  }>({
    count: 0,
    totalBytes: 0,
    clipIds: [],
    perVoice: {
      Kore: { count: 0, bytes: 0 },
      Charon: { count: 0, bytes: 0 },
      Zephyr: { count: 0, bytes: 0 },
      Puck: { count: 0, bytes: 0 },
      Fenrir: { count: 0, bytes: 0 },
    },
  });
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [downloadingGroup, setDownloadingGroup] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const [serverCachedIds, setServerCachedIds] = useState<string[]>([]);
  const abortRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refreshStats = useCallback(() => {
    getGomrokAudioStats(voice).then(setAudioStats).catch(() => {});
  }, [voice]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    if (!isOnline) {
      setServerCachedIds([]);
      return;
    }
    let mounted = true;
    checkServerCachedClipIds(allClips, voice).then((ids) => {
      if (mounted) setServerCachedIds(ids);
    });
    return () => {
      mounted = false;
    };
  }, [allClips, isOnline, voice]);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const totalAllVoicesCount = Object.values(audioStats.perVoice).reduce((s, x) => s + x.count, 0);
  const totalAllVoicesBytes = Object.values(audioStats.perVoice).reduce((s, x) => s + x.bytes, 0);

  const handleDownloadGroup = async (groupName: string) => {
    if (!isOnline) {
      onToast('برای دانلود صداها باید به اینترنت متصل باشید.', 'warning');
      return;
    }
    const target =
      groupName === '__SERVER_CACHED__'
        ? allClips.filter((c) => serverCachedIds.includes(c.clipId))
        : groupName === '__ALL__'
          ? allClips
          : allClips.filter((c) => c.group === groupName);
    const serverSet = new Set(serverCachedIds);
    const pending = target
      .filter((c) => !audioStats.clipIds.includes(c.clipId))
      .sort((a, b) => Number(serverSet.has(b.clipId)) - Number(serverSet.has(a.clipId)));
    if (pending.length === 0) {
      onToast(`تمام صداهای این بخش با گوینده «${activeVoiceMeta.label}» قبلاً ذخیره شده‌اند.`, 'info');
      return;
    }
    abortRef.current = false;
    setLastError(null);
    setDownloadingGroup(groupName);
    setProgressPct(0);
    let okCount = 0;
    let failCount = 0;
    let latestErr = '';
    for (let i = 0; i < pending.length; i++) {
      if (abortRef.current) break;
      const spec = pending[i];
      setProgressText(`(${i + 1}/${pending.length}) ${spec.label}`);
      try {
        await fetchAndCacheTtsClip(spec, voice);
        okCount++;
      } catch (err) {
        failCount++;
        latestErr = err instanceof Error ? err.message : 'خطای نامشخص در سرور صوتی.';
        setLastError(latestErr);
        const isQuota =
          (err as { status?: number })?.status === 429 ||
          /429|سهمیه|rate limit/i.test(latestErr);
        if (isQuota) {
          break;
        }
        // If 3 consecutive failures from start (e.g. server error), stop early with clear message
        if (okCount === 0 && failCount >= 3) {
          break;
        }
      }
      setProgressPct(Math.round(((i + 1) / pending.length) * 100));
    }
    setDownloadingGroup(null);
    setProgressText('');
    setProgressPct(0);
    refreshStats();
    if (okCount > 0) {
      onToast(
        `${okCount} فایل صوتی (${activeVoiceMeta.label}) دانلود و برای پخش آفلاین ذخیره شد.${failCount > 0 ? ` (${failCount} مورد ناموفق)` : ''}`,
        'success'
      );
    } else {
      onToast(latestErr ? `دانلود صداها ناموفق بود: ${latestErr}` : 'دانلود صداها ناموفق بود.', 'error');
    }
  };

  const handleClearVoice = async () => {
    await clearGomrokAudioClips(voice);
    refreshStats();
    onToast(`صداهای گوینده «${activeVoiceMeta.label}» پاک شد.`, 'info');
  };

  const handleClearAll = async () => {
    await clearGomrokAudioClips();
    refreshStats();
    onToast('تمام صداهای آفلاین آموزش‌ها پاک شد.', 'info');
  };

  const handleExportBackup = () => {
    const payload = {
      type: 'gomrok-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      ...gomrokState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gomrok-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed && typeof parsed === 'object' && ('progress' in parsed || 'customHsCodes' in parsed)) {
        onImportGomrokState({
          progress: parsed.progress,
          customHsCodes: Array.isArray(parsed.customHsCodes) ? parsed.customHsCodes : undefined,
        });
        onToast('پشتیبان پیشرفت و کدهای تعرفه بازیابی شد.', 'success');
      } else {
        throw new Error('ساختار فایل پشتیبان معتبر نیست.');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'خطا در بازیابی فایل JSON.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Offline Audio Manager */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300 flex items-center gap-2">
              <Volume2 className="w-4 h-4" />
              <span>مدیریت صداهای آفلاین فارسی (۵ گوینده با Gemini TTS)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              گوینده فعال: <strong className="text-[#0F3A60] dark:text-blue-300">{activeVoiceMeta.label}</strong> — {activeVoiceMeta.desc}
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded border ${
              isOnline
                ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'آنلاین — آماده دانلود' : 'آفلاین — استفاده از حافظه'}</span>
          </div>
        </div>

        {/* Per-voice overview cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {PERSIAN_VOICES.map((v) => {
            const st = audioStats.perVoice[v.id] || { count: 0, bytes: 0 };
            const active = v.id === voice;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setVoice(v.id)}
                className={`text-right p-2.5 rounded-lg border text-xs transition-colors ${
                  active
                    ? 'bg-[#0F3A60] text-white border-[#0F3A60]'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-[#1D70B8]'
                }`}
              >
                <div className="font-bold truncate">{v.label}</div>
                <div className={`text-[10px] mt-1 tabular-nums ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {st.count}/{allClips.length} کلیپ · {formatBytes(st.bytes)}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">کل کلیپ‌های آموزشی (هر گوینده)</div>
            <div className="text-lg font-bold text-[#0F3A60] dark:text-blue-300 mt-0.5 tabular-nums">{allClips.length}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">ذخیره‌شده ({activeVoiceMeta.label})</div>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {audioStats.count} <span className="text-xs font-normal text-slate-400">({formatBytes(audioStats.totalBytes)})</span>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">کل حافظه مصرفی (همه ۵ گوینده)</div>
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100 mt-0.5 tabular-nums">
              {totalAllVoicesCount} کلیپ <span className="text-xs font-normal text-slate-400">({formatBytes(totalAllVoicesBytes)})</span>
            </div>
          </div>
        </div>

        {lastError && (
          <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="break-words">
              <strong>آخرین خطا: </strong>
              {lastError}
            </div>
          </div>
        )}

        {downloadingGroup && (
          <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium text-[#0F3A60] dark:text-blue-300 truncate">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                {progressText}
              </span>
              <button
                type="button"
                onClick={() => {
                  abortRef.current = true;
                }}
                className="text-rose-600 font-medium shrink-0"
              >
                لغو
              </button>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[#1D70B8] transition-all" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
          {serverCachedIds.filter((id) => !audioStats.clipIds.includes(id)).length > 0 && (
            <button
              type="button"
              disabled={Boolean(downloadingGroup) || !isOnline}
              onClick={() => handleDownloadGroup('__SERVER_CACHED__')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>
                دریافت {serverCachedIds.filter((id) => !audioStats.clipIds.includes(id)).length} کلیپ آماده سرور (بدون سهمیه)
              </span>
            </button>
          )}
          <button
            type="button"
            disabled={Boolean(downloadingGroup) || !isOnline}
            onClick={() => handleDownloadGroup('__ALL__')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3.5 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] disabled:opacity-50 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">دانلود همه صداها ({activeVoiceMeta.label})</span>
          </button>
          <button
            type="button"
            disabled={audioStats.count === 0 || Boolean(downloadingGroup)}
            onClick={handleClearVoice}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded border border-amber-400/70 text-amber-800 dark:text-amber-300 disabled:opacity-50 text-xs font-medium"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>پاک‌سازی این گوینده</span>
          </button>
          <button
            type="button"
            disabled={totalAllVoicesCount === 0 || Boolean(downloadingGroup)}
            onClick={handleClearAll}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 disabled:opacity-50 text-xs font-medium"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>پاک‌سازی همه ۵ گوینده</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {groups.map(([groupName, total]) => {
            const cachedInGroup = allClips.filter((c) => c.group === groupName && audioStats.clipIds.includes(c.clipId)).length;
            return (
              <div
                key={groupName}
                className="flex items-center justify-between gap-2 p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{groupName}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {cachedInGroup} / {total} ذخیره شده
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(downloadingGroup) || !isOnline || cachedInGroup === total}
                  onClick={() => handleDownloadGroup(groupName)}
                  className="h-7 px-2.5 rounded border border-[#1D70B8] text-[#1D70B8] hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-40 text-[11px] font-medium shrink-0"
                >
                  دانلود
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress & HS Backup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300 flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              <span>پشتیبان‌گیری اطلاعات تب گمرک</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              درس‌های تکمیل‌شده: {gomrokState.progress.completedLessons.length} · نشان‌شده‌های HS: {gomrokState.progress.bookmarkedHsCodes.length} · کدهای سفارشی: {gomrokState.customHsCodes.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportBackup} />
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود پشتیبان JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium hover:border-[#1D70B8]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>بازیابی JSON</span>
            </button>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          نکته: برای خروجی یکپارچه HTML (شامل تمام تب‌های گمرک و اظهارنامه) و خروجی JSON تمام صداهای نرم‌افزار (موتور صوتی فارسی + کلیپ‌های همه ۵ گوینده)، به تب «بایگانی» مراجعه کنید.
        </p>
      </div>
    </div>
  );
}
