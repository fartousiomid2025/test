import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  Layers,
  ListChecks,
} from 'lucide-react';
import { useState } from 'react';
import coursesJson from '../../data/gomrok/courses.json';
import type { Course, GomrokProgress } from '../../utils/gomrokTypes';
import { AudioPlayButton } from './AudioPlayButton';

const COURSES = coursesJson as Course[];

const LEVEL_LABELS: Record<string, { label: string; cls: string }> = {
  beginner: { label: 'مقدماتی', cls: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  intermediate: { label: 'متوسط', cls: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  advanced: { label: 'پیشرفته', cls: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  professional: { label: 'حرفه‌ای', cls: 'bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800' },
};

interface SystemsSubTabProps {
  progress: GomrokProgress;
  onToggleLesson: (lessonId: string) => void;
  onToggleChecklist: (itemKey: string) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function SystemsSubTab({ progress, onToggleLesson, onToggleChecklist, onToast }: SystemsSubTabProps) {
  const [selectedId, setSelectedId] = useState<string>(COURSES[0]?.id || 'commercial-card');
  const [expandedLesson, setExpandedLesson] = useState<string | null>(COURSES[0]?.lessons[0]?.id || null);
  const [sectionView, setSectionView] = useState<'lessons' | 'ntsw-tabs' | 'checklist' | 'errors'>('lessons');

  const course = COURSES.find((c) => c.id === selectedId) || COURSES[0];

  const handleSelectCourse = (c: Course) => {
    setSelectedId(c.id);
    setExpandedLesson(c.lessons[0]?.id || null);
    setSectionView('lessons');
  };

  const courseDoneCount = course.lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
  const coursePct = course.lessons.length > 0 ? Math.round((courseDoneCount / course.lessons.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* 4 Selected Courses Selector (01, 02, 03, 07) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">انتخاب دوره آموزشی سامانه‌ها (۴ گزینه منتخب)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              دوره‌های فعال: گزینه ۰۱ (کارت بازرگانی)، گزینه ۰۲ (سامانه جامع تجارت)، گزینه ۰۳ (EPL گمرک)، گزینه ۰۷ (کاتب)
            </p>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium tabular-nums">
            {COURSES.length} دوره فعال
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {COURSES.map((c) => {
            const active = c.id === course.id;
            const done = c.lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
            const pct = c.lessons.length > 0 ? Math.round((done / c.lessons.length) * 100) : 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCourse(c)}
                className={`text-right p-3 rounded-lg border transition-all ${
                  active
                    ? 'bg-[#0F3A60] text-white border-[#0F3A60] shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#1D70B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-[#0F3A60]/10 text-[#0F3A60] dark:bg-blue-500/20 dark:text-blue-300'
                    }`}
                  >
                    گزینه {c.order}
                  </span>
                  <span className={`text-[10px] tabular-nums ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {done}/{c.lessons.length} درس
                  </span>
                </div>
                <div className="text-xs font-bold truncate">{c.shortTitle}</div>
                <div className={`text-[10px] mt-0.5 font-mono truncate ${active ? 'text-blue-100/80' : 'text-slate-500 dark:text-slate-400'}`} dir="ltr">
                  {c.portalUrl}
                </div>
                <div className={`mt-2 h-1 rounded-full overflow-hidden ${active ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-800'}`}>
                  <div className={`h-full transition-all ${active ? 'bg-emerald-300' : 'bg-[#1D70B8]'}`} style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Course Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F3A60] text-white">
                  دوره {course.order}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock className="w-3 h-3" />
                  {course.estimatedTime}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  پیشرفت: {coursePct}%
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0F3A60] dark:text-blue-200">{course.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{course.description}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-300">مخاطبان:</strong> {course.audience}
              </p>
            </div>
            <AudioPlayButton
              spec={{
                clipId: `course-${course.id}`,
                label: `معرفی دوره ${course.shortTitle}`,
                group: course.shortTitle,
                text: `${course.title}. ${course.description}`,
              }}
              onNotify={onToast}
            />
          </div>

          {/* Official Links */}
          {course.sources?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {course.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[#0F3A60] dark:text-blue-300 hover:border-[#1D70B8]"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>{s.label}</span>
                </a>
              ))}
            </div>
          )}

          {/* Inner Course View Switcher */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSectionView('lessons')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                sectionView === 'lessons'
                  ? 'bg-[#1D70B8] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>درس‌ها ({course.lessons.length})</span>
            </button>

            {course.ntswTabs && course.ntswTabs.length > 0 && (
              <button
                type="button"
                onClick={() => setSectionView('ntsw-tabs')}
                className={`inline-flex items-center justify-center sm:justify-start gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                  sectionView === 'ntsw-tabs'
                    ? 'bg-[#1D70B8] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>تب‌به‌تب ({course.ntswTabs.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSectionView('checklist')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                sectionView === 'checklist'
                  ? 'bg-[#1D70B8] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 shrink-0" />
              <span>چک‌لیست ({course.checklist.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSectionView('errors')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                sectionView === 'errors'
                  ? 'bg-[#1D70B8] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>خطاهای رایج ({course.commonErrors.length})</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-4">
          {sectionView === 'lessons' && (
            <div className="space-y-2.5">
              {course.lessons.map((lesson, idx) => {
                const isOpen = expandedLesson === lesson.id;
                const isDone = progress.completedLessons.includes(lesson.id);
                const lvl = LEVEL_LABELS[lesson.level] || LEVEL_LABELS.beginner;
                const narration = `${lesson.title}. ${lesson.summary}. ${lesson.points.join('. ')}. ${lesson.tip ? `نکته اجرایی: ${lesson.tip}` : ''}`;
                return (
                  <div
                    key={lesson.id}
                    className={`rounded-lg border transition-colors ${
                      isDone
                        ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/10'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 p-3">
                      <button
                        type="button"
                        onClick={() => setExpandedLesson(isOpen ? null : lesson.id)}
                        className="flex items-center gap-2.5 text-right flex-1 min-w-0"
                      >
                        <span className="font-mono text-xs font-bold text-[#0F3A60] dark:text-blue-300 shrink-0 w-6">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2 sm:truncate leading-snug">{lesson.title}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded border ${lvl.cls}`}>{lvl.label}</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">{lesson.duration}</span>
                          </div>
                        </div>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <AudioPlayButton
                          compact
                          spec={{ clipId: lesson.id, label: lesson.title, group: course.shortTitle, text: narration }}
                          onNotify={onToast}
                        />
                        <button
                          type="button"
                          onClick={() => onToggleLesson(lesson.id)}
                          title={isDone ? 'لغو تکمیل درس' : 'علامت تکمیل درس'}
                          className={`p-1.5 rounded transition-colors ${
                            isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 hover:text-[#1D70B8]'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs leading-relaxed">
                        <p className="text-slate-700 dark:text-slate-200 font-medium">{lesson.summary}</p>
                        <ul className="space-y-1.5 list-disc pr-5 text-slate-600 dark:text-slate-300">
                          {lesson.points.map((pt, pIdx) => (
                            <li key={pIdx}>{pt}</li>
                          ))}
                        </ul>
                        {lesson.tip && (
                          <div className="rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-3 text-blue-900 dark:text-blue-200">
                            <strong className="ml-1">نکته اجرایی:</strong>
                            {lesson.tip}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {sectionView === 'ntsw-tabs' && course.ntswTabs && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {course.ntswTabs.map((t) => {
                const narration = `${t.tabName}. ${t.purpose}. زیرمنوها: ${t.subMenus.join('، ')}. ورودی‌ها: ${t.inputs}. خروجی: ${t.outputs}. نکته: ${t.note}`;
                return (
                  <div
                    key={t.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">{t.tabName}</h4>
                        <span className="font-mono text-[10px] text-slate-400" dir="ltr">
                          {t.tabEn}
                        </span>
                      </div>
                      <AudioPlayButton
                        compact
                        spec={{ clipId: `ntsw-tab-${t.id}`, label: `تب ${t.tabName}`, group: course.shortTitle, text: narration }}
                        onNotify={onToast}
                      />
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{t.purpose}</p>
                    <div className="text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
                      <div>
                        <strong>زیرمنوها:</strong> {t.subMenus.join(' · ')}
                      </div>
                      <div>
                        <strong>ورودی‌ها:</strong> {t.inputs}
                      </div>
                      <div>
                        <strong>خروجی:</strong> {t.outputs}
                      </div>
                      <div className="text-amber-700 dark:text-amber-300 pt-1">
                        <strong>نکته:</strong> {t.note}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {sectionView === 'checklist' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">{course.checklistTitle}</h4>
                <AudioPlayButton
                  compact
                  spec={{
                    clipId: `chk-${course.id}`,
                    label: course.checklistTitle,
                    group: course.shortTitle,
                    text: `${course.checklistTitle}. ${course.checklist.join('. ')}`,
                  }}
                  onNotify={onToast}
                />
              </div>
              <div className="space-y-2">
                {course.checklist.map((item, idx) => {
                  const key = `${course.id}:${idx}`;
                  const checked = progress.checkedItems.includes(key);
                  return (
                    <label
                      key={key}
                      className={`flex items-start gap-2.5 p-2.5 rounded border cursor-pointer text-xs transition-colors ${
                        checked
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800 line-through text-slate-500'
                          : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#1D70B8]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleChecklist(key)}
                        className="mt-0.5 accent-[#1D70B8]"
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {sectionView === 'errors' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">خطاهای رایج و هشدارهای اجرایی</h4>
                <AudioPlayButton
                  compact
                  spec={{
                    clipId: `err-${course.id}`,
                    label: `خطاهای رایج ${course.shortTitle}`,
                    group: course.shortTitle,
                    text: `خطاهای رایج ${course.shortTitle}. ${course.commonErrors.join('. ')}`,
                  }}
                  onNotify={onToast}
                />
              </div>
              <div className="space-y-2">
                {course.commonErrors.map((err, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 text-xs text-rose-900 dark:text-rose-200"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
