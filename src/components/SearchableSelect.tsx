import { ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { normalizeFa } from '../utils/format';

interface SearchableSelectProps {
  id?: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  onFocus?: () => void;
  onClear?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  dir?: 'rtl' | 'ltr';
}

export function SearchableSelect({
  id,
  value,
  options,
  onChange,
  onFocus,
  onClear,
  placeholder = 'انتخاب کنید...',
  disabled = false,
  className = '',
  dir = 'rtl',
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [openUp, setOpenUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useLayoutEffect(() => {
    if (!open || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setOpenUp(below < 260 && rect.top > below);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    if (!query.trim()) return options.slice(0, 80);
    const q = normalizeFa(query);
    return options.filter((o) => normalizeFa(o).includes(q)).slice(0, 80);
  }, [options, query]);

  return (
    <div ref={wrapRef} className={`relative ${open ? 'z-50' : ''} ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onFocus={onFocus}
        onClick={() => {
          if (disabled) return;
          onFocus?.();
          setOpen((v) => !v);
        }}
        className={`w-full h-8 px-2 text-xs rounded border flex items-center justify-between gap-1 text-right transition-colors ${
          disabled
            ? 'bg-slate-200/80 dark:bg-slate-800/70 text-slate-400 border-slate-300 dark:border-slate-700 cursor-not-allowed'
            : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] focus:outline-none focus:border-[#1D70B8] focus:ring-1 focus:ring-[#1D70B8]/30'
        }`}
      >
        <span dir={dir} className={`truncate ${value ? '' : 'text-slate-400 dark:text-slate-500'}`}>
          {value || placeholder}
        </span>
        <span className="flex items-center gap-0.5 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="پاک کردن"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                onClear?.();
              }}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && !disabled && (
        <div
          className={`absolute z-[60] w-full min-w-[210px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-xl overflow-hidden ${
            openUp ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          <div className="p-1.5 border-b border-slate-200 dark:border-slate-700 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-[11px] text-slate-400">موردی یافت نشد</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(opt);
                    setOpen(false);
                    setQuery('');
                  }}
                  dir={dir}
                  className={`w-full px-2.5 py-1.5 text-right text-xs transition-colors ${
                    opt === value
                      ? 'bg-blue-50 dark:bg-slate-800 text-[#0F3A60] dark:text-blue-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
