import { Loader2, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getGomrokAudioClip,
  playGomrokClip,
  stopAnyGomrokAudio,
  useGlobalVoice,
  type GomrokAudioClipSpec,
} from '../../utils/gomrokAudio';

interface AudioPlayButtonProps {
  spec: GomrokAudioClipSpec;
  compact?: boolean;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function AudioPlayButton({ spec, compact = false, onNotify }: AudioPlayButtonProps) {
  const [voice] = useGlobalVoice();
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [cached, setCached] = useState(false);

  useEffect(() => {
    let mounted = true;
    setCached(false);
    getGomrokAudioClip(spec.clipId, voice).then((rec) => {
      if (mounted && rec?.blob) setCached(true);
    });
    return () => {
      mounted = false;
    };
  }, [spec.clipId, voice]);

  const handleToggle = async () => {
    if (status === 'playing' || status === 'loading') {
      stopAnyGomrokAudio();
      setStatus('idle');
      return;
    }
    try {
      const mode = await playGomrokClip(
        spec,
        (state, msg) => {
          if (state === 'loading') setStatus('loading');
          else if (state === 'playing') {
            setStatus('playing');
            if (msg === 'دانلود و ذخیره شد') {
              setCached(true);
              onNotify?.('فایل صوتی دانلود و برای پخش آفلاین ذخیره شد.', 'success');
            }
          } else {
            setStatus('idle');
            if (state === 'error' && msg) onNotify?.(msg, 'error');
          }
        },
        voice
      );
      if (mode === 'downloaded') setCached(true);
    } catch {
      setStatus('idle');
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={cached ? 'پخش صوتی آفلاین' : 'پخش / دانلود صوتی'}
      className={`inline-flex items-center gap-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
        status === 'playing'
          ? 'bg-rose-600 text-white border-rose-600'
          : cached
            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-400/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-[#1D70B8]'
      } ${compact ? 'h-7 px-2' : 'h-8 px-2.5'}`}
    >
      {status === 'loading' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : status === 'playing' ? (
        <Square className="w-3 h-3 fill-current" />
      ) : (
        <Volume2 className="w-3.5 h-3.5" />
      )}
      {!compact && <span>{status === 'playing' ? 'توقف' : status === 'loading' ? 'بارگذاری...' : cached ? 'پخش آفلاین' : 'شنیدن'}</span>}
    </button>
  );
}
