import { Bookmark, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import glossaryJson from '../../data/gomrok/glossary.json';
import { normalizeFa } from '../../utils/format';
import type { GlossaryTerm } from '../../utils/gomrokTypes';
import { AudioPlayButton } from './AudioPlayButton';

const GLOSSARY = glossaryJson as GlossaryTerm[];

const COURSE_FILTERS = [
  { id: 'all', label: 'همه (۴ دوره)' },
  { id: 'commercial-card', label: 'گزینه ۰۱: کارت بازرگانی' },
  { id: 'ntsw', label: 'گزینه ۰۲: جامع تجارت' },
  { id: 'epl', label: 'گزینه ۰۳: EPL گمرک' },
  { id: 'kateb', label: 'گزینه ۰۷: کاتب' },
  { id: 'bookmarked', label: 'نشان‌شده‌ها' },
];

interface GlossarySubTabProps {
  bookmarkedTerms: string[];
  onToggleBookmark: (termId: string) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function GlossarySubTab({ bookmarkedTerms, onToggleBookmark, onToast }: GlossarySubTabProps) {
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = normalizeFa(query);
    return GLOSSARY.filter((t) => {
      if (courseFilter === 'bookmarked' && !bookmarkedTerms.includes(t.id)) return false;
      if (courseFilter !== 'all' && courseFilter !== 'bookmarked') {
        if (courseFilter === 'kateb') {
          if (!t.courses.includes('commercial-card') && !t.courses.includes('kateb')) return false;
        } else if (!t.courses.includes(courseFilter)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        normalizeFa(t.termFa).includes(q) ||
        normalizeFa(t.termEn).includes(q) ||
        normalizeFa(t.definition).includes(q) ||
        normalizeFa(t.example).includes(q)
      );
    });
  }, [query, courseFilter, bookmarkedTerms]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">اصطلاحات تخصصی (مرتبط با ۴ بخش منتخب)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {GLOSSARY.length} اصطلاح مرتبط با گزینه‌های ۰۱، ۰۲، ۰۳ و ۰۷ · نمایش {filtered.length} مورد
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در اصطلاح فارسی، انگلیسی یا تعریف..."
              className="h-9 sm:h-8 w-full pr-8 pl-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-[#1D70B8]"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap sm:flex-wrap pb-0.5 sm:pb-0">
          {COURSE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCourseFilter(f.id)}
              className={`h-8 sm:h-7 px-2.5 rounded text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                courseFilter === f.id
                  ? 'bg-[#0F3A60] text-white border-[#0F3A60]'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#1D70B8]'
              }`}
            >
              {f.label}
              {f.id === 'bookmarked' && bookmarkedTerms.length > 0 ? ` (${bookmarkedTerms.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-8 text-center text-xs text-slate-400">
            اصطلاحی مطابق جستجو یافت نشد.
          </div>
        ) : (
          filtered.map((term) => {
            const marked = bookmarkedTerms.includes(term.id);
            return (
              <div
                key={term.id}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300 break-words">{term.termFa}</h3>
                    {term.termEn && (
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 break-words" dir="ltr">
                        {term.termEn}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <AudioPlayButton
                      compact
                      spec={{
                        clipId: `term-${term.id}`,
                        label: term.termFa,
                        group: 'اصطلاحات گمرکی',
                        text: `${term.termFa}. ${term.definition}. مثال: ${term.example}`,
                      }}
                      onNotify={onToast}
                    />
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(term.id)}
                      className={`p-1.5 rounded ${marked ? 'text-amber-500' : 'text-slate-400 hover:text-[#1D70B8]'}`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${marked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{term.definition}</p>
                {term.example && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded p-2">
                    <strong className="ml-1">مثال کاربردی:</strong>
                    {term.example}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
