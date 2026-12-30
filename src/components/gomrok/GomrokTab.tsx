import { BookOpen, ClipboardCheck, Database, Hash, Layers } from 'lucide-react';
import { useState } from 'react';
import type { GomrokDataState, GomrokSubTab, HsCodeItem } from '../../utils/gomrokTypes';
import { GlossarySubTab } from './GlossarySubTab';
import { HsCodeSubTab } from './HsCodeSubTab';
import { QuizzesSubTab } from './QuizzesSubTab';
import { StorageSubTab } from './StorageSubTab';
import { SystemsSubTab } from './SystemsSubTab';
import { VoiceSelectorBar } from './VoiceSelectorBar';

interface GomrokTabProps {
  state: GomrokDataState;
  onChange: (next: GomrokDataState) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

const SUB_TABS: Array<{ id: GomrokSubTab; label: string; icon: typeof Layers }> = [
  { id: 'systems', label: 'سامانه‌ها', icon: Layers },
  { id: 'hs-code', label: 'کد تعرفه', icon: Hash },
  { id: 'glossary', label: 'اصطلاحات', icon: BookOpen },
  { id: 'quizzes', label: 'آزمون‌ها', icon: ClipboardCheck },
  { id: 'storage', label: 'ذخیره‌سازی', icon: Database },
];

export function GomrokTab({ state, onChange, onToast }: GomrokTabProps) {
  const [subTab, setSubTab] = useState<GomrokSubTab>('systems');

  const toggleItem = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar inside first tab "گمرک" */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-1 sm:p-1.5 grid grid-cols-5 gap-1 sm:flex sm:flex-wrap sm:items-center">
        {SUB_TABS.map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-0 sm:h-9 px-0.5 sm:px-3.5 rounded text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap min-w-0 ${
                active
                  ? 'bg-[#0F3A60] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5-Voice Persian Speaker Selector (shared across سامانه‌ها، اصطلاحات، آزمون‌ها و ذخیره‌سازی) */}
      {(subTab === 'systems' || subTab === 'glossary' || subTab === 'quizzes' || subTab === 'storage') && (
        <VoiceSelectorBar />
      )}

      {subTab === 'systems' && (
        <SystemsSubTab
          progress={state.progress}
          onToggleLesson={(lessonId) =>
            onChange({
              ...state,
              progress: { ...state.progress, completedLessons: toggleItem(state.progress.completedLessons, lessonId) },
            })
          }
          onToggleChecklist={(key) =>
            onChange({
              ...state,
              progress: { ...state.progress, checkedItems: toggleItem(state.progress.checkedItems, key) },
            })
          }
          onToast={onToast}
        />
      )}

      {subTab === 'hs-code' && (
        <HsCodeSubTab
          customHsCodes={state.customHsCodes}
          bookmarkedCodes={state.progress.bookmarkedHsCodes}
          onToggleBookmark={(code) =>
            onChange({
              ...state,
              progress: { ...state.progress, bookmarkedHsCodes: toggleItem(state.progress.bookmarkedHsCodes, code) },
            })
          }
          onAddCustomCode={(item: HsCodeItem) =>
            onChange({
              ...state,
              customHsCodes: [item, ...state.customHsCodes.filter((c) => c.code !== item.code)],
            })
          }
          onDeleteCustomCode={(code) =>
            onChange({
              ...state,
              customHsCodes: state.customHsCodes.filter((c) => c.code !== code),
            })
          }
          onImportCustomCodes={(items) => {
            const map = new Map<string, HsCodeItem>();
            for (const c of state.customHsCodes) map.set(c.code, c);
            for (const c of items) map.set(c.code, c);
            onChange({ ...state, customHsCodes: Array.from(map.values()) });
          }}
          onToast={onToast}
        />
      )}

      {subTab === 'glossary' && (
        <GlossarySubTab
          bookmarkedTerms={state.progress.bookmarkedTerms}
          onToggleBookmark={(termId) =>
            onChange({
              ...state,
              progress: { ...state.progress, bookmarkedTerms: toggleItem(state.progress.bookmarkedTerms, termId) },
            })
          }
          onToast={onToast}
        />
      )}

      {subTab === 'quizzes' && (
        <QuizzesSubTab
          progress={state.progress}
          onRecordQuizResult={(quizId, score, wrongIds) => {
            const prevBest = state.progress.quizBestScores[quizId] ?? -1;
            onChange({
              ...state,
              progress: {
                ...state.progress,
                quizBestScores: { ...state.progress.quizBestScores, [quizId]: Math.max(prevBest, score) },
                wrongQuestionIds: Array.from(new Set([...state.progress.wrongQuestionIds, ...wrongIds])),
              },
            });
          }}
          onRecordPracticalResult={(scenarioId, score, passed) =>
            onChange({
              ...state,
              progress: {
                ...state.progress,
                practicalAttempts: {
                  ...state.progress.practicalAttempts,
                  [scenarioId]: { score, passed, attemptedAt: new Date().toISOString() },
                },
              },
            })
          }
          onToast={onToast}
        />
      )}

      {subTab === 'storage' && (
        <StorageSubTab
          gomrokState={state}
          onImportGomrokState={(next) =>
            onChange({
              progress: next.progress ? { ...state.progress, ...next.progress } : state.progress,
              customHsCodes: next.customHsCodes ?? state.customHsCodes,
            })
          }
          onToast={onToast}
        />
      )}
    </div>
  );
}
