import { HelpCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FieldTooltipProps {
  text?: string;
  label: string;
}

export function FieldTooltip({ text, label }: FieldTooltipProps) {
  const [open, setOpen] = useState(false);
  const [flipDown, setFlipDown] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setFlipDown(rect.top < 140);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (btnRef.current && !btnRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  if (!text) return null;

  return (
    <span
      className="relative inline-flex items-center align-middle mr-1"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
        type="button"
        aria-label={`راهنمای فیلد ${label}`}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="text-slate-400 hover:text-[#1D70B8] dark:text-slate-500 dark:hover:text-blue-300 focus:outline-none transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute z-[70] w-60 right-0 px-2.5 py-2 rounded-md border border-slate-700 bg-slate-900 text-slate-50 text-[11px] leading-relaxed font-normal shadow-lg pointer-events-none ${
            flipDown ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
          }`}
        >
          <span className="block font-semibold text-blue-200 mb-0.5">{label}</span>
          {text}
        </span>
      )}
    </span>
  );
}
