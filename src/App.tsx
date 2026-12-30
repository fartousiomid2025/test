import {
  Archive,
  FileCode2,
  FileText,
  Landmark,
  Moon,
  Save,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArchiveTab } from './components/ArchiveTab';
import { ExamTab } from './components/ExamTab';
import { GomrokTab } from './components/gomrok/GomrokTab';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { PrintPreview } from './components/PrintPreview';
import { TemplateTab } from './components/TemplateTab';
import type {
  AppSnapshot,
  CustomQuestion,
  CustomSelectors,
  Declaration,
  DeclarationItem,
  FocusedField,
  ParsedSmartFill,
  ScenarioAttempt,
  TabId,
  ToastMessage,
  VoiceStatus,
} from './types';
import {
  createEmptyDeclaration,
  createEmptyItem,
  genId,
  hasMeaningfulContent,
  mergeArchiveRecord,
} from './utils/format';
import { EMPTY_GOMROK_PROGRESS, EMPTY_GOMROK_STATE, type GomrokDataState } from './utils/gomrokTypes';
import { getVoiceStatus, stopAndReleaseMicStream, VOICE_MODEL_NAME } from './utils/voiceStore';

const STORAGE_ARCHIVE = 'epl_archive_v2';
const STORAGE_ATTEMPTS = 'epl_exam_attempts_v2';
const STORAGE_CUSTOM_QUESTIONS = 'epl_custom_questions_v1';
const STORAGE_THEME = 'epl_theme_v2';
const STORAGE_SELECTORS = 'epl_custom_selectors_v2';
const STORAGE_GOMROK = 'epl_gomrok_state_v1';

declare global {
  interface Window {
    __EPL_STANDALONE__?: boolean;
    __EPL_BOOTSTRAP__?: Partial<AppSnapshot>;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function isOrigDeclaration(raw: unknown): raw is Declaration {
  return Boolean(raw && typeof raw === 'object' && 'docNumber' in raw && 'transportType' in raw);
}

export default function App() {
  const boot = typeof window !== 'undefined' ? window.__EPL_BOOTSTRAP__ : undefined;

  const [tab, setTab] = useState<TabId>('gomrok');
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof boot?.dark === 'boolean') return boot.dark;
    return readJson<boolean>(STORAGE_THEME, true);
  });

  const [declaration, setDeclaration] = useState<Declaration>(() =>
    isOrigDeclaration(boot?.declaration) ? boot!.declaration! : createEmptyDeclaration()
  );
  const [draftItem, setDraftItem] = useState<DeclarationItem>(() =>
    boot?.draftItem && 'commodityCode' in boot.draftItem ? boot.draftItem : createEmptyItem(1)
  );
  const [editingIndex, setEditingIndex] = useState<number>(-1);

  const [templateDeclaration, setTemplateDeclaration] = useState<Declaration>(() =>
    isOrigDeclaration(boot?.templateDeclaration) ? boot!.templateDeclaration! : createEmptyDeclaration('قالب خام اظهارنامه')
  );
  const [templateDraftItem, setTemplateDraftItem] = useState<DeclarationItem>(() =>
    boot?.templateDraftItem && 'commodityCode' in boot.templateDraftItem ? boot.templateDraftItem : createEmptyItem(1)
  );
  const [templateEditingIndex, setTemplateEditingIndex] = useState<number>(-1);

  const [archive, setArchive] = useState<Declaration[]>(() => {
    const raw = Array.isArray(boot?.archive) ? boot!.archive! : readJson<Declaration[]>(STORAGE_ARCHIVE, []);
    return raw.filter(isOrigDeclaration);
  });
  const [attempts, setAttempts] = useState<Record<number, ScenarioAttempt>>(() =>
    boot?.attempts && typeof boot.attempts === 'object' ? boot.attempts : readJson(STORAGE_ATTEMPTS, {})
  );
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>(() => {
    const raw = Array.isArray(boot?.customQuestions)
      ? boot!.customQuestions!
      : readJson<CustomQuestion[]>(STORAGE_CUSTOM_QUESTIONS, []);
    return Array.isArray(raw) ? raw.filter((q) => q && typeof q.id === 'string' && typeof q.title === 'string') : [];
  });
  const [selectors, setSelectors] = useState<CustomSelectors>(() =>
    boot?.selectors && typeof boot.selectors === 'object' ? boot.selectors : readJson(STORAGE_SELECTORS, {})
  );
  const [gomrokState, setGomrokState] = useState<GomrokDataState>(() => {
    const raw = boot?.gomrok && typeof boot.gomrok === 'object' ? boot.gomrok : readJson<Partial<GomrokDataState>>(STORAGE_GOMROK, EMPTY_GOMROK_STATE);
    return {
      progress: {
        ...EMPTY_GOMROK_PROGRESS,
        ...(raw?.progress || {}),
      },
      customHsCodes: Array.isArray(raw?.customHsCodes) ? raw.customHsCodes : [],
    };
  });

  const [highlightedKeys, setHighlightedKeys] = useState<Set<string>>(new Set());
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [clearSignal, setClearSignal] = useState<{ fieldKey: string; label: string; nonce: number } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>({
    supported: true,
    runtimeCached: false,
    modelCached: false,
    ready: false,
    modelName: VOICE_MODEL_NAME,
    lang: 'fa',
    runtimeBytes: 0,
    modelBytes: 0,
    totalBytes: 0,
    updatedAt: null,
  });

  const pushToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = genId();
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(STORAGE_THEME, JSON.stringify(dark));
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ARCHIVE, JSON.stringify(archive));
    } catch {
      // ignore
    }
  }, [archive]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ATTEMPTS, JSON.stringify(attempts));
    } catch {
      // ignore
    }
  }, [attempts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_QUESTIONS, JSON.stringify(customQuestions));
    } catch {
      // ignore
    }
  }, [customQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SELECTORS, JSON.stringify(selectors));
    } catch {
      // ignore
    }
  }, [selectors]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GOMROK, JSON.stringify(gomrokState));
    } catch {
      // ignore
    }
  }, [gomrokState]);

  useEffect(() => {
    getVoiceStatus().then(setVoiceStatus).catch(() => {});
    const onPageHide = () => stopAndReleaseMicStream();
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  const autoArchive = useCallback((dec: Declaration, sourceTab: string) => {
    if (!hasMeaningfulContent(dec)) return;
    setArchive((prev) => mergeArchiveRecord(prev, dec, sourceTab));
  }, []);

  const handleHeaderChange = useCallback(
    (key: keyof Declaration, value: string) => {
      setDeclaration((prev) => {
        const next = { ...prev, [key]: value, updatedAt: new Date().toISOString() };
        autoArchive(next, 'اظهارنامه');
        return next;
      });
    },
    [autoArchive]
  );

  const handleItemChange = useCallback((key: keyof DeclarationItem, value: string) => {
    setDraftItem((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleFieldClear = useCallback((scope: 'header' | 'item', key: string, label: string) => {
    if (scope === 'header') {
      setDeclaration((prev) => ({ ...prev, [key]: '', updatedAt: new Date().toISOString() }));
    } else {
      setDraftItem((prev) => ({ ...prev, [key]: '' }));
    }
    setClearSignal({ fieldKey: key, label, nonce: Date.now() + Math.random() });
  }, []);

  const handleCommitItem = () => {
    if (editingIndex >= 0) {
      const items = [...declaration.items];
      items[editingIndex] = { ...draftItem };
      const next = { ...declaration, items, updatedAt: new Date().toISOString() };
      setDeclaration(next);
      setEditingIndex(-1);
      setDraftItem(createEmptyItem(items.length + 1));
      autoArchive(next, 'اظهارنامه');
      pushToast('ردیف کالا به‌روزرسانی و در بایگانی ذخیره شد.', 'success');
    } else {
      const row: DeclarationItem = { ...draftItem, id: genId(), rowNumber: String(declaration.items.length + 1) };
      const next = { ...declaration, items: [...declaration.items, row], updatedAt: new Date().toISOString() };
      setDeclaration(next);
      setDraftItem(createEmptyItem(next.items.length + 1));
      autoArchive(next, 'اظهارنامه');
      pushToast('ردیف کالا در جدول و بایگانی ثبت شد.', 'success');
    }
  };

  const handleApplySmartFill = useCallback(
    (parsed: ParsedSmartFill) => {
      const nextKeys = new Set<string>();
      for (const f of parsed.detectedFields) nextKeys.add(`${f.scope}.${f.key}`);

      if (Object.keys(parsed.header).length > 0) {
        setDeclaration((prev) => {
          const next = { ...prev, ...parsed.header, updatedAt: new Date().toISOString() };
          autoArchive(next, 'اظهارنامه');
          return next;
        });
      }
      if (Object.keys(parsed.item).length > 0) {
        setDraftItem((prev) => ({ ...prev, ...parsed.item }));
      }
      setHighlightedKeys(nextKeys);
      setTimeout(() => setHighlightedKeys(new Set()), 2200);
    },
    [autoArchive]
  );

  const handleSaveMain = () => {
    if (!hasMeaningfulContent(declaration) && tab !== 'template') {
      pushToast('ابتدا چند فیلد را تکمیل کنید.', 'warning');
      return;
    }
    const target = tab === 'template' ? templateDeclaration : declaration;
    const src = tab === 'template' ? 'قالب خام' : 'اظهارنامه';
    setArchive((prev) => mergeArchiveRecord(prev, target, src));
    pushToast(`اظهارنامه ${target.docNumber} در بایگانی ذخیره شد.`, 'success');
  };

  const handleTransferToTemplate = () => {
    const cloned: Declaration = JSON.parse(JSON.stringify(declaration));
    const clonedItem: DeclarationItem = JSON.parse(JSON.stringify(draftItem));
    setTemplateDeclaration({ ...cloned, updatedAt: new Date().toISOString() });
    setTemplateDraftItem(clonedItem);
    setTemplateEditingIndex(-1);
    setTab('template');
    pushToast('اطلاعات فرم به قالب خام منتقل شد.', 'success');
  };

  // Template handlers
  const handleTplHeaderChange = (key: keyof Declaration, value: string) => {
    setTemplateDeclaration((prev) => {
      const next = { ...prev, [key]: value, updatedAt: new Date().toISOString() };
      autoArchive(next, 'قالب خام');
      return next;
    });
  };

  const handleTplCommitItem = () => {
    if (templateEditingIndex >= 0) {
      const items = [...templateDeclaration.items];
      items[templateEditingIndex] = { ...templateDraftItem };
      const next = { ...templateDeclaration, items, updatedAt: new Date().toISOString() };
      setTemplateDeclaration(next);
      setTemplateEditingIndex(-1);
      setTemplateDraftItem(createEmptyItem(items.length + 1));
      autoArchive(next, 'قالب خام');
      pushToast('ردیف کالا در قالب خام به‌روزرسانی شد.', 'success');
    } else {
      const row = { ...templateDraftItem, id: genId(), rowNumber: String(templateDeclaration.items.length + 1) };
      const next = { ...templateDeclaration, items: [...templateDeclaration.items, row], updatedAt: new Date().toISOString() };
      setTemplateDeclaration(next);
      setTemplateDraftItem(createEmptyItem(next.items.length + 1));
      autoArchive(next, 'قالب خام');
      pushToast('ردیف کالا به قالب خام اضافه شد.', 'success');
    }
  };

  const snapshot: AppSnapshot = useMemo(
    () => ({
      dark,
      declaration,
      draftItem,
      templateDeclaration,
      templateDraftItem,
      archive,
      attempts,
      customQuestions,
      selectors,
      gomrok: gomrokState,
      exportedAt: new Date().toISOString(),
    }),
    [dark, declaration, draftItem, templateDeclaration, templateDraftItem, archive, attempts, customQuestions, selectors, gomrokState]
  );

  const navTabs: Array<{ id: TabId; label: string; icon: typeof FileText }> = [
    { id: 'gomrok', label: 'گمرک', icon: Landmark },
    { id: 'declaration', label: 'اظهارنامه', icon: FileText },
    { id: 'template', label: 'قالب خام', icon: FileCode2 },
    { id: 'archive', label: 'بایگانی', icon: Archive },
  ];

  const activeDocNumber = tab === 'template' ? templateDeclaration.docNumber : declaration.docNumber;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100 transition-colors">
      {/* Navy Header with dedicated second row for the 4 main tabs */}
      <header className="no-print sticky top-0 z-30 bg-[#0F3A60] text-white border-b border-[#0B2D4B]">
        {/* Row 1: Brand & Actions */}
        <div className="max-w-[1360px] mx-auto px-3 sm:px-4 lg:px-6 h-12 sm:h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded bg-white/15 flex items-center justify-center font-mono text-xs font-bold shrink-0">
              EPL
            </div>
            <span className="font-bold text-xs sm:text-sm truncate">سامانه اظهارنامه صادراتی</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleSaveMain}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3.5 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">ذخیره اظهارنامه</span>
              <span className="sm:hidden">ذخیره</span>
            </button>
          </div>
        </div>

        {/* Row 2: 4 Main Tabs — always on their own full-width row below */}
        <div className="border-t border-white/15 bg-[#0B2D4B]/60">
          <nav
            aria-label="منوی اصلی"
            className="max-w-[1360px] mx-auto px-2 sm:px-4 lg:px-6 py-1.5 grid grid-cols-4 gap-1 sm:flex sm:items-center sm:gap-1.5"
          >
            {navTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-0 sm:h-9 px-1 sm:px-3.5 rounded text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors min-w-0 ${
                    active ? 'bg-white/20 text-white shadow-sm' : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-full">
                    {item.label}
                    {item.id === 'archive' && archive.length > 0 ? ` (${archive.length})` : ''}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-2.5 sm:px-4 lg:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4">
        {/* Exact Original Sub-bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <div className="tabular-nums min-w-0 truncate">
            سند فعال: <span className="font-mono text-slate-700 dark:text-slate-200">{activeDocNumber}</span>
            <span className="hidden sm:inline mx-2 text-slate-300 dark:text-slate-600">·</span>
            <span className="hidden sm:inline">قالب: epl template</span>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="inline-flex items-center gap-1.5 h-8 sm:h-auto px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 hover:border-[#1D70B8] shrink-0"
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{dark ? 'حالت روشن' : 'حالت تیره'}</span>
          </button>
        </div>

        {/* Tab 1: گمرک (سامانه‌ها ۰۱/۰۲/۰۳/۰۷، کد تعرفه، اصطلاحات، آزمون‌ها + ۵۵ سناریوی عملی، ذخیره‌سازی) */}
        {tab === 'gomrok' && (
          <GomrokTab state={gomrokState} onChange={setGomrokState} onToast={pushToast} />
        )}

        {/* Tab 2: اظهارنامه (includes 200 scenarios, custom questions & offline Persian voice autofill) */}
        {tab === 'declaration' && (
          <ExamTab
            declaration={declaration}
            draftItem={draftItem}
            editingIndex={editingIndex}
            highlightedKeys={highlightedKeys}
            attempts={attempts}
            customQuestions={customQuestions}
            voiceStatus={voiceStatus}
            onVoiceStatusChange={setVoiceStatus}
            focusedField={focusedField}
            clearSignal={clearSignal}
            onFieldFocus={setFocusedField}
            onFieldClear={handleFieldClear}
            onHeaderChange={handleHeaderChange}
            onItemChange={handleItemChange}
            onCommitItem={handleCommitItem}
            onCancelEdit={() => {
              setEditingIndex(-1);
              setDraftItem(createEmptyItem(declaration.items.length + 1));
            }}
            onEditItem={(idx) => {
              const row = declaration.items[idx];
              if (row) {
                setEditingIndex(idx);
                setDraftItem({ ...row });
              }
            }}
            onDeleteItem={(idx) => {
              const items = declaration.items
                .filter((_, i) => i !== idx)
                .map((r, i) => ({ ...r, rowNumber: String(i + 1) }));
              setDeclaration((prev) => ({ ...prev, items, updatedAt: new Date().toISOString() }));
              if (editingIndex === idx) {
                setEditingIndex(-1);
                setDraftItem(createEmptyItem(items.length + 1));
              }
            }}
            onReplaceDeclaration={(dec, it) => {
              setDeclaration(dec);
              setDraftItem(it);
              setEditingIndex(-1);
            }}
            onApplySmartFill={handleApplySmartFill}
            onRecordAttempt={(att) => setAttempts((prev) => ({ ...prev, [att.scenarioId]: att }))}
            onSaveCustomQuestion={(q) =>
              setCustomQuestions((prev) => {
                const idx = prev.findIndex((item) => item.id === q.id);
                if (idx >= 0) {
                  const next = [...prev];
                  next[idx] = q;
                  return next;
                }
                return [q, ...prev];
              })
            }
            onDeleteCustomQuestion={(id) =>
              setCustomQuestions((prev) => prev.filter((item) => item.id !== id))
            }
            onRecordCustomAttempt={(id, att) =>
              setCustomQuestions((prev) =>
                prev.map((item) => (item.id === id ? { ...item, lastAttempt: att, updatedAt: new Date().toISOString() } : item))
              )
            }
            onTransferToTemplate={handleTransferToTemplate}
            onOpenPrintPreview={() => setPrintOpen(true)}
            onToast={pushToast}
          />
        )}

        {/* Tab 3: قالب خام (Screenshot 3) */}
        {tab === 'template' && (
          <TemplateTab
            declaration={templateDeclaration}
            draftItem={templateDraftItem}
            editingIndex={templateEditingIndex}
            selectors={selectors}
            onHeaderChange={handleTplHeaderChange}
            onItemChange={(k, v) => setTemplateDraftItem((prev) => ({ ...prev, [k]: v }))}
            onCommitItem={handleTplCommitItem}
            onCancelEdit={() => {
              setTemplateEditingIndex(-1);
              setTemplateDraftItem(createEmptyItem(templateDeclaration.items.length + 1));
            }}
            onEditItem={(idx) => {
              const row = templateDeclaration.items[idx];
              if (row) {
                setTemplateEditingIndex(idx);
                setTemplateDraftItem({ ...row });
              }
            }}
            onDeleteItem={(idx) => {
              const items = templateDeclaration.items
                .filter((_, i) => i !== idx)
                .map((r, i) => ({ ...r, rowNumber: String(i + 1) }));
              setTemplateDeclaration((prev) => ({ ...prev, items, updatedAt: new Date().toISOString() }));
            }}
            onResetTemplate={() => {
              setTemplateDeclaration(createEmptyDeclaration('قالب خام اظهارنامه'));
              setTemplateDraftItem(createEmptyItem(1));
              setTemplateEditingIndex(-1);
              pushToast('اظهارنامه خام جدید آماده شد.', 'info');
            }}
            onRestoreTemplate={(dec) => {
              setTemplateDeclaration(dec);
              setTemplateDraftItem(createEmptyItem((dec.items || []).length + 1));
              setTemplateEditingIndex(-1);
            }}
            onUpdateSelector={(k, v) => setSelectors((prev) => ({ ...prev, [k]: v }))}
            onResetSelectors={() => {
              setSelectors({});
              pushToast('سلکتورها بازنشانی شدند.', 'info');
            }}
            onOpenPrintPreview={() => setPrintOpen(true)}
            onToast={pushToast}
          />
        )}

        {/* Tab 4: بایگانی */}
        {tab === 'archive' && (
          <ArchiveTab
            archive={archive}
            snapshot={snapshot}
            voiceStatus={voiceStatus}
            onVoiceStatusChange={setVoiceStatus}
            onEdit={(rec) => {
              setDeclaration(rec);
              setDraftItem(createEmptyItem((rec.items || []).length + 1));
              setEditingIndex(-1);
              setTab('declaration');
              pushToast(`پرونده ${rec.docNumber} باز شد.`, 'info');
            }}
            onDelete={(id) => {
              setArchive((prev) => prev.filter((r) => r.id !== id));
              pushToast('پرونده از بایگانی حذف شد.', 'info');
            }}
            onRename={(id, title) => {
              setArchive((prev) => prev.map((r) => (r.id === id ? { ...r, title } : r)));
              pushToast('عنوان پرونده به‌روزرسانی شد.', 'success');
            }}
            onImportDeclarations={(items) => {
              setArchive((prev) => {
                let next = [...prev];
                for (const item of items) {
                  if (!item || typeof item !== 'object') continue;
                  next = mergeArchiveRecord(next, {
                    ...createEmptyDeclaration(),
                    ...item,
                    id: item.id || genId(),
                    items: Array.isArray(item.items) ? item.items : [],
                  });
                }
                return next;
              });
            }}
            onImportGomrok={(next) =>
              setGomrokState((prev) => ({
                progress: next.progress ? { ...prev.progress, ...next.progress } : prev.progress,
                customHsCodes: next.customHsCodes ?? prev.customHsCodes,
              }))
            }
            onToast={pushToast}
          />
        )}
      </main>
      <OfflineBanner />

      {printOpen && (
        <PrintPreview
          declaration={tab === 'template' ? templateDeclaration : declaration}
          onClose={() => setPrintOpen(false)}
        />
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-3 left-3 right-3 sm:right-auto sm:left-4 sm:bottom-4 z-50 flex flex-col gap-2 sm:max-w-sm print:hidden pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-md px-3.5 py-2.5 text-xs font-medium shadow-lg border break-words ${
              t.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : t.type === 'warning'
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : t.type === 'error'
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-slate-800 text-white border-slate-700'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
