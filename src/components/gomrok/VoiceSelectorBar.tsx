import { Volume2 } from 'lucide-react';
import { PERSIAN_VOICES, useGlobalVoice } from '../../utils/gomrokAudio';

export function VoiceSelectorBar() {
  const [voice, setVoice] = useGlobalVoice();
  const activeMeta = PERSIAN_VOICES.find((v) => v.id === voice) || PERSIAN_VOICES[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 sm:px-3 sm:py-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#0F3A60] dark:text-blue-300 font-semibold shrink-0">
          <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>انتخاب گوینده فارسی (۵ صدا):</span>
        </div>
        <span className="sm:hidden text-[10px] text-slate-500 dark:text-slate-400 truncate">
          {activeMeta.label}
        </span>
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap sm:flex-wrap pb-0.5 sm:pb-0 -mx-0.5 px-0.5">
        {PERSIAN_VOICES.map((v) => {
          const active = v.id === voice;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setVoice(v.id)}
              title={v.desc}
              className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1D70B8] text-white border-[#1D70B8] shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#1D70B8]'
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>
      <span className="hidden xl:inline text-[11px] text-slate-500 dark:text-slate-400">
        {activeMeta.desc}
      </span>
    </div>
  );
}
