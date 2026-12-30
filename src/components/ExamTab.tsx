import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Download,
  FileDown,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Shuffle,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { ORIG_DIFFICULTIES, ORIG_SCENARIOS } from '../data/origScenarios';
import type {
  CustomQuestion,
  Declaration,
  DeclarationItem,
  FocusedField,
  ParsedSmartFill,
  ScenarioAttempt,
  VoiceStatus,
} from '../types';
import { buildEplScript, downloadSingleDeclarationJson, downloadTextFile } from '../utils/eplScripts';
import {
  createEmptyDeclaration,
  createEmptyItem,
  evaluateCustomQuestion,
  evaluateOrigScenario,
  extractExpectedFromForm,
  genId,
} from '../utils/format';
import { parseSmartFillText } from '../utils/smartParser';
import { DeclarationForm } from './DeclarationForm';
import { VoicePanel } from './VoicePanel';

interface ExamTabProps {
  declaration: Declaration;
  draftItem: DeclarationItem;
  editingIndex: number;
  highlightedKeys: Set<string>;
  attempts: Record<number, ScenarioAttempt>;
  customQuestions: CustomQuestion[];
  voiceStatus: VoiceStatus;
  onVoiceStatusChange: (status: VoiceStatus) => void;
  focusedField: FocusedField;
  clearSignal: { fieldKey: string; label: string; nonce: number } | null;
  onFieldFocus: (field: FocusedField) => void;
  onFieldClear: (scope: 'header' | 'item', key: string, label: string) => void;
  onHeaderChange: (key: keyof Declaration, value: string) => void;
  onItemChange: (key: keyof DeclarationItem, value: string) => void;
  onCommitItem: () => void;
  onCancelEdit: () => void;
  onEditItem: (index: number) => void;
  onDeleteItem: (index: number) => void;
  onReplaceDeclaration: (dec: Declaration, item: DeclarationItem) => void;
  onApplySmartFill: (parsed: ParsedSmartFill) => void;
  onRecordAttempt: (attempt: ScenarioAttempt) => void;
  onSaveCustomQuestion: (question: CustomQuestion) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onRecordCustomAttempt: (id: string, attempt: ScenarioAttempt) => void;
  onTransferToTemplate: () => void;
  onOpenPrintPreview: () => void;
  onToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

type ReportTarget = 'scenario' | 'custom';

export function ExamTab({
  declaration,
  draftItem,
  editingIndex,
  highlightedKeys,
  attempts,
  customQuestions,
  voiceStatus,
  onVoiceStatusChange,
  focusedField,
  clearSignal,
  onFieldFocus,
  onFieldClear,
  onHeaderChange,
  onItemChange,
  onCommitItem,
  onCancelEdit,
  onEditItem,
  onDeleteItem,
  onReplaceDeclaration,
  onApplySmartFill,
  onRecordAttempt,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
  onRecordCustomAttempt,
  onTransferToTemplate,
  onOpenPrintPreview,
  onToast,
}: ExamTabProps) {
  const [difficulty, setDifficulty] = useState<string>('همه');
  const [selectedId, setSelectedId] = useState<number>(1);
  const [scenarioOpen, setScenarioOpen] = useState<boolean>(true);
  const [customBoxOpen, setCustomBoxOpen] = useState<boolean>(true);

  const [selectedCustomId, setSelectedCustomId] = useState<string>('');
  const [designerOpen, setDesignerOpen] = useState<boolean>(false);
  const [editingCustomId, setEditingCustomId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftPrompt, setDraftPrompt] = useState<string>('');
  const [voiceText, setVoiceText] = useState<string>('');

  const [showReport, setShowReport] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget>('scenario');

  const filtered = useMemo(() => {
    if (difficulty === 'همه') return ORIG_SCENARIOS;
    return ORIG_SCENARIOS.filter((s) => s.difficulty === difficulty);
  }, [difficulty]);

  const scenario = useMemo(
    () => filtered.find((s) => s.id === selectedId) || filtered[0] || ORIG_SCENARIOS[0],
    [filtered, selectedId]
  );

  const activeCustom = useMemo(
    () => customQuestions.find((q) => q.id === selectedCustomId) || null,
    [customQuestions, selectedCustomId]
  );

  const bestAttempt = attempts[scenario.id];
  const completedCount = Object.keys(attempts).length;
  const avgScore = useMemo(() => {
    const list = Object.values(attempts);
    if (list.length === 0) return 0;
    return Math.round(list.reduce((s, a) => s + a.score, 0) / list.length);
  }, [attempts]);

  const handleVoiceTextChange = useCallback((val: string) => {
    setVoiceText(val);
  }, []);

  const navigate = (delta: number) => {
    const idx = filtered.findIndex((s) => s.id === scenario.id);
    const nextIdx = (idx + delta + filtered.length) % filtered.length;
    setSelectedId(filtered[nextIdx].id);
    setShowReport(false);
  };

  const pickRandom = () => {
    const next = filtered[Math.floor(Math.random() * filtered.length)];
    if (next) {
      setSelectedId(next.id);
      setShowReport(false);
    }
  };

  const handleGradeScenario = () => {
    const evalRes = evaluateOrigScenario(scenario, declaration, draftItem);
    const att: ScenarioAttempt = {
      scenarioId: scenario.id,
      attemptedAt: new Date().toISOString(),
      ...evalRes,
    };
    onRecordAttempt(att);
    setReportTarget('scenario');
    setShowReport(true);
    onToast(
      `نتیجه آزمون ${scenario.code}: ${evalRes.passedCount} از ${evalRes.totalCount} (${evalRes.score}٪)`,
      evalRes.score >= 80 ? 'success' : 'warning'
    );
  };

  const handleGradeCustom = () => {
    if (!activeCustom) {
      onToast('ابتدا یک سوال از «سوال‌های من» انتخاب یا طراحی کنید.', 'warning');
      return;
    }
    const evalRes = evaluateCustomQuestion(activeCustom, declaration, draftItem);
    if (evalRes.totalCount === 0) {
      onToast('برای این سوال کلید پاسخی ذخیره نشده است.', 'warning');
      return;
    }
    const att: ScenarioAttempt = {
      scenarioId: 0,
      attemptedAt: new Date().toISOString(),
      ...evalRes,
    };
    onRecordCustomAttempt(activeCustom.id, att);
    setReportTarget('custom');
    setShowReport(true);
    onToast(
      `نتیجه سوال «${activeCustom.title}»: ${evalRes.passedCount} از ${evalRes.totalCount} (${evalRes.score}٪)`,
      evalRes.score >= 80 ? 'success' : 'warning'
    );
  };

  const openNewDesigner = () => {
    setEditingCustomId(null);
    setDraftTitle(`سوال من ${customQuestions.length + 1}`);
    setDraftPrompt(voiceText.trim());
    setCustomBoxOpen(true);
    setDesignerOpen(true);
  };

  const openEditDesigner = () => {
    if (!activeCustom) return;
    setEditingCustomId(activeCustom.id);
    setDraftTitle(activeCustom.title);
    setDraftPrompt(activeCustom.prompt);
    setCustomBoxOpen(true);
    setDesignerOpen(true);
  };

  const saveQuestion = (keySource: 'form' | 'voice' | 'keep') => {
    const title = draftTitle.trim() || `سوال من ${customQuestions.length + 1}`;
    const prompt = draftPrompt.trim() || voiceText.trim();
    const existing = editingCustomId ? customQuestions.find((q) => q.id === editingCustomId) : undefined;

    let expectedHeader: Record<string, string> = existing?.expectedHeader ? { ...existing.expectedHeader } : {};
    let expectedItem: Record<string, string> = existing?.expectedItem ? { ...existing.expectedItem } : {};

    if (keySource === 'form') {
      const extracted = extractExpectedFromForm(declaration, draftItem);
      if (extracted.count === 0) {
        onToast('فرم فعلی خالی است؛ ابتدا چند فیلد را با دست یا گفتار پر کنید.', 'warning');
        return;
      }
      expectedHeader = extracted.expectedHeader;
      expectedItem = extracted.expectedItem;
    } else if (keySource === 'voice') {
      const sourceText = prompt || voiceText.trim();
      if (!sourceText) {
        onToast('متن گفتار یا صورت سوال خالی است.', 'warning');
        return;
      }
      const parsed = parseSmartFillText(sourceText);
      const nextHeader: Record<string, string> = {};
      const nextItem: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed.header)) {
        const s = String(v ?? '').trim();
        if (s) nextHeader[k] = s;
      }
      for (const [k, v] of Object.entries(parsed.item)) {
        const s = String(v ?? '').trim();
        if (s) nextItem[k] = s;
      }
      const count = Object.keys(nextHeader).length + Object.keys(nextItem).length;
      if (count === 0) {
        onToast('از متن فعلی فیلد قابل ارزیابی شناسایی نشد.', 'warning');
        return;
      }
      expectedHeader = nextHeader;
      expectedItem = nextItem;
      onApplySmartFill(parsed);
    }

    const totalExpected = Object.keys(expectedHeader).length + Object.keys(expectedItem).length;
    if (totalExpected === 0) {
      onToast('حداقل یک فیلد برای کلید پاسخ سوال لازم است.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const record: CustomQuestion = {
      id: existing?.id || genId(),
      title,
      prompt: prompt || `سوال طراحی‌شده با ${totalExpected} فیلد فعال`,
      expectedHeader,
      expectedItem,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      lastAttempt: keySource === 'keep' ? existing?.lastAttempt : undefined,
    };

    onSaveCustomQuestion(record);
    setSelectedCustomId(record.id);
    setDesignerOpen(false);
    setEditingCustomId(null);
    onToast(`سوال «${record.title}» با ${totalExpected} فیلد کلید پاسخ ذخیره شد.`, 'success');
  };

  const handleDeleteCustom = () => {
    if (!activeCustom) return;
    const deletedTitle = activeCustom.title;
    onDeleteCustomQuestion(activeCustom.id);
    setSelectedCustomId('');
    setDesignerOpen(false);
    setEditingCustomId(null);
    if (reportTarget === 'custom') setShowReport(false);
    onToast(`سوال «${deletedTitle}» حذف شد.`, 'info');
  };

  const totalActive = Object.keys(scenario.expectedHeader).length + Object.keys(scenario.expectedItem).length;
  const activeCustomFieldCount = activeCustom
    ? Object.keys(activeCustom.expectedHeader).length + Object.keys(activeCustom.expectedItem).length
    : 0;
  const activeReport = reportTarget === 'custom' ? activeCustom?.lastAttempt : bestAttempt;
  const activeReportTitle =
    reportTarget === 'custom' && activeCustom
      ? `گزارش تصحیح سوال من: «${activeCustom.title}»`
      : `گزارش تصحیح فیلدهای فعال سناریو ${scenario.code} (فیلدهای غیرفعال و خودکار ارزیابی نشده‌اند)`;

  return (
    <div className="space-y-4">
      {/* Card 1: Official 200-Scenario Exam Card (Collapsible so page stays uncluttered) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">
              آزمون عملی اظهارنامه صادراتی (۲۰۰ سناریو)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              تکمیل‌شده {completedCount} از ۲۰۰ · میانگین نمره {avgScore}٪ · ارزیابی تمام ۳۷ فیلد فعال قالب epl template
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <select
              aria-label="فیلتر سطح سناریو"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="h-9 sm:h-8 w-full sm:w-auto px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1D70B8]"
            >
              {ORIG_DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  سطح: {d}
                </option>
              ))}
            </select>
            <select
              aria-label="انتخاب سناریو"
              value={scenario.id}
              onChange={(e) => {
                setSelectedId(Number(e.target.value));
                setShowReport(false);
                setScenarioOpen(true);
              }}
              className="h-9 sm:h-8 w-full sm:max-w-[230px] px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1D70B8]"
            >
              {filtered.map((s) => {
                const att = attempts[s.id];
                return (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title} {att ? `(${att.score}٪)` : ''}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="سناریوی قبلی"
              className="h-8 w-8 inline-flex items-center justify-center rounded border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] text-slate-700 dark:text-slate-200"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="سناریوی بعدی"
              className="h-8 w-8 inline-flex items-center justify-center rounded border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] text-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={pickRandom}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>تصادفی</span>
            </button>
            <button
              type="button"
              onClick={() => setScenarioOpen((v) => !v)}
              aria-label={scenarioOpen ? 'جمع کردن کادر سناریوها' : 'باز کردن کادر سناریوها'}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              {scenarioOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{scenarioOpen ? 'بستن' : 'باز کردن'}</span>
            </button>
          </div>
        </div>

        {scenarioOpen && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-mono font-bold text-[#0F3A60] dark:text-blue-300">{scenario.code}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{scenario.title}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-slate-500 dark:text-slate-400">{scenario.difficulty}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">{totalActive} فیلد فعال</span>
                {bestAttempt && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                      بهترین ثبت: {bestAttempt.score}٪
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  onReplaceDeclaration(
                    createEmptyDeclaration(`تمرین ${scenario.code}: ${scenario.title}`),
                    createEmptyItem(1)
                  );
                  setShowReport(false);
                  onToast('فرم برای تلاش جدید پاک‌سازی شد.', 'info');
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>پاک‌سازی فرم</span>
              </button>
            </div>

            <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs leading-7 text-slate-800 dark:text-slate-200 whitespace-pre-line">
              {scenario.prompt}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{scenario.hint}</p>
          </div>
        )}
      </section>

      {/* Card 2: Merged Custom Questions & Offline Persian Voice Autofill (Cleanly separated below Card 1) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300 flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-[#1D70B8]" />
              <span>سوال‌های من و تکمیل خودکار (متن / گفتار فارسی آفلاین)</span>
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {customQuestions.length > 0 ? `${customQuestions.length} سوال ذخیره‌شده` : 'بدون سوال ذخیره‌شده'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openNewDesigner}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>طراحی سوال جدید</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomBoxOpen((v) => !v)}
              aria-label={customBoxOpen ? 'جمع کردن کادر سوال من' : 'باز کردن کادر سوال من'}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              {customBoxOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{customBoxOpen ? 'بستن' : 'باز کردن'}</span>
            </button>
          </div>
        </div>

        {customBoxOpen && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {/* Saved custom question selector & actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <select
                  aria-label="انتخاب سوال ذخیره‌شده من"
                  value={selectedCustomId}
                  onChange={(e) => {
                    setSelectedCustomId(e.target.value);
                    setDesignerOpen(false);
                    setShowReport(false);
                  }}
                  className="h-9 sm:h-8 w-full sm:min-w-[200px] sm:max-w-[300px] px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1D70B8]"
                >
                  <option value="">انتخاب سوال از سوال‌های من ({customQuestions.length})...</option>
                  {customQuestions.map((q) => {
                    const count = Object.keys(q.expectedHeader).length + Object.keys(q.expectedItem).length;
                    return (
                      <option key={q.id} value={q.id}>
                        {q.title} ({count} فیلد){q.lastAttempt ? ` — ${q.lastAttempt.score}٪` : ''}
                      </option>
                    );
                  })}
                </select>

                {activeCustom && !designerOpen && (
                  <>
                    <button
                      type="button"
                      onClick={openEditDesigner}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8] text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>ویرایش</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteCustom}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 hover:border-rose-500 hover:text-rose-600 dark:hover:text-rose-400 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>حذف</span>
                    </button>
                  </>
                )}
              </div>

              {activeCustom && !designerOpen && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReplaceDeclaration(
                        createEmptyDeclaration(`تمرین سوال: ${activeCustom.title}`),
                        createEmptyItem(1)
                      );
                      setShowReport(false);
                      onToast('فرم برای پاسخ به سوال شما پاک‌سازی شد.', 'info');
                    }}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>پاک‌سازی برای تمرین</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGradeCustom}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>بررسی پاسخ سوال من</span>
                  </button>
                </div>
              )}
            </div>

            {/* Inline Custom Question Designer */}
            {designerOpen && (
              <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">
                    {editingCustomId ? 'ویرایش سوال طراحی‌شده' : 'طراحی سوال جدید'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftPrompt(voiceText.trim());
                      if (!voiceText.trim()) onToast('کادر متن گفتار خالی است.', 'info');
                    }}
                    className="text-[11px] text-[#1D70B8] dark:text-blue-300 hover:underline"
                  >
                    دریافت متن فعلی گفتار به‌عنوان صورت سوال
                  </button>
                </div>

                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="عنوان سوال (مثلاً: صادرات پسته به آلمان)"
                  className="w-full h-8 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#1D70B8]"
                />

                <textarea
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  rows={2}
                  placeholder="متن یا صورت سوال خود را بنویسید (یا از دکمه دریافت متن گفتار استفاده کنید)..."
                  className="w-full p-2.5 text-xs leading-relaxed rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#1D70B8] resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => saveQuestion('form')}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>ذخیره با کلید پاسخ از فرم فعلی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveQuestion('voice')}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-[#1D70B8]/60 bg-white dark:bg-slate-900 hover:border-[#1D70B8] text-[#0F3A60] dark:text-blue-200 text-xs font-medium whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>ذخیره و استخراج کلید از متن</span>
                    </button>
                    {editingCustomId && (
                      <button
                        type="button"
                        onClick={() => saveQuestion('keep')}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200 hover:border-[#1D70B8] whitespace-nowrap"
                      >
                        <span>ذخیره متن (کلید حفظ شود)</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDesignerOpen(false);
                      setEditingCustomId(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 px-2"
                  >
                    انصراف
                  </button>
                </div>
              </div>
            )}

            {/* Selected Custom Question Prompt Box */}
            {activeCustom && !designerOpen && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{activeCustom.title}</span>
                  <span className="text-slate-300 dark:text-slate-600">·</span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeCustomFieldCount} فیلد کلید پاسخ
                  </span>
                  {activeCustom.lastAttempt && (
                    <>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                        آخرین نمره: {activeCustom.lastAttempt.score}٪
                      </span>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs leading-7 text-slate-800 dark:text-slate-200 whitespace-pre-line">
                  {activeCustom.prompt}
                </div>
              </div>
            )}

            {/* Embedded Full Offline Persian Voice & Quick-Fill Panel */}
            <VoicePanel
              compact
              embedded
              voiceStatus={voiceStatus}
              onVoiceStatusChange={onVoiceStatusChange}
              focusedField={focusedField}
              clearSignal={clearSignal}
              onApply={onApplySmartFill}
              onTextChange={handleVoiceTextChange}
              onToast={onToast}
            />
          </div>
        )}
      </section>

      {/* Unified EPL Form — Exact original layout & fields untouched */}
      <DeclarationForm
        declaration={declaration}
        draftItem={draftItem}
        editingIndex={editingIndex}
        highlightedKeys={highlightedKeys}
        focusedField={focusedField}
        onFieldFocus={onFieldFocus}
        onFieldClear={onFieldClear}
        onTogglePrintPreview={onOpenPrintPreview}
        onHeaderChange={onHeaderChange}
        onItemChange={onItemChange}
        onCommitItem={onCommitItem}
        onCancelEdit={onCancelEdit}
        onEditItem={onEditItem}
        onDeleteItem={onDeleteItem}
      />

      {/* Bottom Action Bar — Exact match to Screenshot 2 */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGradeScenario}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>بررسی و نمره‌دهی فیلدهای فعال</span>
          </button>
          {activeCustom && (
            <button
              type="button"
              onClick={handleGradeCustom}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-[#1D70B8]/60 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-[#0F3A60] dark:text-blue-200 text-xs font-medium whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>بررسی پاسخ سوال من</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPrintPreview}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>خروجی PDF</span>
          </button>
          <button
            type="button"
            onClick={() => downloadSingleDeclarationJson(declaration)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود JSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadTextFile(
                `epl-script-${declaration.docNumber}.js`,
                buildEplScript(declaration, {}, draftItem),
                'application/javascript;charset=utf-8'
              );
              onToast('اسکریپت EPL دانلود شد.', 'success');
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1D70B8] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>اسکریپت EPL</span>
          </button>
          <button
            type="button"
            onClick={onTransferToTemplate}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>انتقال به قالب خام</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grading Report Table */}
      {showReport && activeReport && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[#0F3A60] dark:text-blue-300">{activeReportTitle}</h3>
            <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {activeReport.passedCount} / {activeReport.totalCount} · {activeReport.score}٪
            </span>
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 sticky top-0">
                <tr>
                  <th className="px-3 py-2">وضعیت</th>
                  <th className="px-3 py-2">باکس</th>
                  <th className="px-3 py-2">فیلد</th>
                  <th className="px-3 py-2">پاسخ صحیح</th>
                  <th className="px-3 py-2">ثبت‌شده شما</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeReport.checks.map((c) => (
                  <tr key={`${c.scope}.${c.key}`}>
                    <td className="px-3 py-1.5">
                      {c.matched ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500" />
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-slate-500 whitespace-nowrap">{c.box}</td>
                    <td className="px-3 py-1.5 font-medium">{c.label}</td>
                    <td className="px-3 py-1.5 text-emerald-700 dark:text-emerald-300">{c.expected}</td>
                    <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300">{c.actual || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
