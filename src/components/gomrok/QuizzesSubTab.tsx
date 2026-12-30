import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import declarationBoxesJson from '../../data/gomrok/declarationBoxes.json';
import scenariosJson from '../../data/gomrok/declarationExamScenarios.json';
import quizzesJson from '../../data/gomrok/quizzes.json';
import { normalizeFa } from '../../utils/format';
import type {
  DeclarationBoxGuide,
  GomrokProgress,
  PracticalExamScenario,
  QuizSet,
} from '../../utils/gomrokTypes';
import { AudioPlayButton } from './AudioPlayButton';

const QUIZZES_DATA = quizzesJson as { quizSets: QuizSet[]; finalQuiz: QuizSet };
const ALL_QUIZZES: QuizSet[] = [...QUIZZES_DATA.quizSets, QUIZZES_DATA.finalQuiz];
const SCENARIOS = scenariosJson as PracticalExamScenario[];
const BOXES = declarationBoxesJson as DeclarationBoxGuide[];

const INCOTERM_OPTIONS = ['EXW', 'FCA', 'FAS', 'FOB', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'];
const TRANSPORT_OPTIONS = ['دریایی', 'جاده‌ای', 'ریلی', 'هوایی'];
const CURRENCY_OPTIONS = ['USD', 'EUR', 'AED'];
const UNIT_OPTIONS = ['کیلوگرم', 'تن', 'متر مربع', 'عدد'];

interface PracticalForm {
  exporter: string;
  consignee: string;
  tradingCountry: string;
  destinationCountry: string;
  exitOffice: string;
  transportMode: string;
  incoterm: string;
  hsCode: string;
  goodsDescription: string;
  packages: string;
  grossWeight: string;
  netWeight: string;
  currency: string;
  unitPrice: string;
  unitType: string;
  requiresSamen: 'yes' | 'no';
  samenCode: string;
}

const EMPTY_FORM: PracticalForm = {
  exporter: '',
  consignee: '',
  tradingCountry: '',
  destinationCountry: '',
  exitOffice: '',
  transportMode: '',
  incoterm: '',
  hsCode: '',
  goodsDescription: '',
  packages: '',
  grossWeight: '',
  netWeight: '',
  currency: '',
  unitPrice: '',
  unitType: '',
  requiresSamen: 'no',
  samenCode: '',
};

function parseNumStrict(val: string): number {
  const n = Number(normalizeFa(val).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

interface PracticalCheck {
  label: string;
  expected: string;
  actual: string;
  ok: boolean;
}

function gradePractical(scenario: PracticalExamScenario, form: PracticalForm): { score: number; passed: boolean; checks: PracticalCheck[] } {
  const checks: PracticalCheck[] = [];
  const checkText = (label: string, expected: string, actual: string) => {
    const e = normalizeFa(expected);
    const a = normalizeFa(actual);
    const ok = Boolean(a && (a === e || a.includes(e) || e.includes(a)));
    checks.push({ label, expected, actual: actual || '—', ok });
  };
  const checkNum = (label: string, expected: number, actual: string, tol = 0.05) => {
    const a = parseNumStrict(actual);
    const ok = Number.isFinite(a) && Math.abs(a - expected) <= Math.max(tol, expected * 0.005);
    checks.push({ label, expected: String(expected), actual: actual || '—', ok });
  };
  const checkExact = (label: string, expected: string, actual: string) => {
    const ok = normalizeFa(expected).replace(/\D/g, '') === normalizeFa(actual).replace(/\D/g, '') && actual.trim() !== '';
    checks.push({ label, expected, actual: actual || '—', ok });
  };

  checkText('صادرکننده', scenario.exporter, form.exporter);
  checkText('گیرنده / خریدار', scenario.consignee, form.consignee);
  checkText('کشور طرف معامله', scenario.tradingCountry, form.tradingCountry);
  checkText('کشور مقصد نهایی', scenario.destinationCountry, form.destinationCountry);
  checkText('گمرک خروجی', scenario.exitOffice, form.exitOffice);
  checkText('روش حمل', scenario.transportMode, form.transportMode);
  checkText('اینکوترمز', scenario.incoterm, form.incoterm);
  checkExact('کد تعرفه (HS Code)', scenario.hsCode, form.hsCode);
  checkText('شرح کالا', scenario.goodsDescription, form.goodsDescription);
  checkNum('تعداد بسته', scenario.packages, form.packages, 0.5);
  checkNum('وزن ناخالص (kg)', scenario.grossWeight, form.grossWeight, 1);
  checkNum('وزن خالص (kg)', scenario.netWeight, form.netWeight, 1);
  checkText('ارز', scenario.currency, form.currency);
  checkNum('قیمت واحد', scenario.unitPrice, form.unitPrice, 0.05);
  checkText('واحد اندازه‌گیری', scenario.unitType, form.unitType);

  const reqSamen = scenario.requiresSamen ? 'yes' : 'no';
  checks.push({
    label: 'شمول سامانه ثامن',
    expected: scenario.requiresSamen ? 'بله' : 'خیر',
    actual: form.requiresSamen === 'yes' ? 'بله' : 'خیر',
    ok: form.requiresSamen === reqSamen,
  });

  if (scenario.requiresSamen && scenario.samenCode) {
    checks.push({
      label: 'کد رهگیری ثامن',
      expected: scenario.samenCode,
      actual: form.samenCode || '—',
      ok: normalizeFa(form.samenCode) === normalizeFa(scenario.samenCode),
    });
  }

  const passedCount = checks.filter((c) => c.ok).length;
  const score = checks.length > 0 ? Math.round((passedCount / checks.length) * 100) : 0;
  return { score, passed: score >= 70, checks };
}

interface QuizzesSubTabProps {
  progress: GomrokProgress;
  onRecordQuizResult: (quizId: string, score: number, wrongIds: string[]) => void;
  onRecordPracticalResult: (scenarioId: string, score: number, passed: boolean) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function QuizzesSubTab({
  progress,
  onRecordQuizResult,
  onRecordPracticalResult,
  onToast,
}: QuizzesSubTabProps) {
  const [mode, setMode] = useState<'quiz' | 'practical'>('quiz');

  // --- Quiz State ---
  const [selectedQuizId, setSelectedQuizId] = useState<string>(ALL_QUIZZES[0]?.id || 'quiz-commercial-card');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeQuiz = ALL_QUIZZES.find((q) => q.id === selectedQuizId) || ALL_QUIZZES[0];
  const visibleQuestions = useMemo(
    () => (levelFilter === 'all' ? activeQuiz.questions : activeQuiz.questions.filter((q) => q.level === levelFilter)),
    [activeQuiz, levelFilter]
  );

  const quizScore = useMemo(() => {
    if (!submitted || visibleQuestions.length === 0) return null;
    let correct = 0;
    const wrongIds: string[] = [];
    for (const q of visibleQuestions) {
      if (answers[q.id] === q.correctIndex) correct++;
      else wrongIds.push(q.id);
    }
    return { correct, total: visibleQuestions.length, pct: Math.round((correct / visibleQuestions.length) * 100), wrongIds };
  }, [submitted, visibleQuestions, answers]);

  const handleSubmitQuiz = () => {
    if (visibleQuestions.length === 0) return;
    let correct = 0;
    const wrongIds: string[] = [];
    for (const q of visibleQuestions) {
      if (answers[q.id] === q.correctIndex) correct++;
      else wrongIds.push(q.id);
    }
    const pct = Math.round((correct / visibleQuestions.length) * 100);
    setSubmitted(true);
    onRecordQuizResult(activeQuiz.id, pct, wrongIds);
    onToast(`نمره شما در «${activeQuiz.title}»: ${pct}%`, pct >= 70 ? 'success' : 'warning');
  };

  // --- Practical Export Declaration Exam (55 Random Scenarios) ---
  const [scenarioIdx, setScenarioIdx] = useState<number>(() => Math.floor(Math.random() * SCENARIOS.length));
  const [form, setForm] = useState<PracticalForm>(EMPTY_FORM);
  const [practicalResult, setPracticalResult] = useState<ReturnType<typeof gradePractical> | null>(null);
  const [showBoxesGuide, setShowBoxesGuide] = useState(false);

  const scenario = SCENARIOS[scenarioIdx] || SCENARIOS[0];
  const passedScenariosCount = Object.values(progress.practicalAttempts || {}).filter((a) => a.passed).length;

  const pickRandomScenario = () => {
    if (SCENARIOS.length <= 1) return;
    let next = scenarioIdx;
    while (next === scenarioIdx) next = Math.floor(Math.random() * SCENARIOS.length);
    setScenarioIdx(next);
    setForm(EMPTY_FORM);
    setPracticalResult(null);
  };

  const handleFillAnswerPreview = () => {
    setForm({
      exporter: scenario.exporter,
      consignee: scenario.consignee,
      tradingCountry: scenario.tradingCountry,
      destinationCountry: scenario.destinationCountry,
      exitOffice: scenario.exitOffice,
      transportMode: scenario.transportMode,
      incoterm: scenario.incoterm,
      hsCode: scenario.hsCode,
      goodsDescription: scenario.goodsDescription,
      packages: String(scenario.packages),
      grossWeight: String(scenario.grossWeight),
      netWeight: String(scenario.netWeight),
      currency: scenario.currency,
      unitPrice: String(scenario.unitPrice),
      unitType: scenario.unitType,
      requiresSamen: scenario.requiresSamen ? 'yes' : 'no',
      samenCode: scenario.samenCode || '',
    });
    setPracticalResult(null);
  };

  const handleSubmitPractical = () => {
    const res = gradePractical(scenario, form);
    setPracticalResult(res);
    onRecordPracticalResult(scenario.id, res.score, res.passed);
    onToast(`نتیجه آزمون عملی: ${res.score}% (${res.passed ? 'قبول' : 'نیاز به تمرین بیشتر'})`, res.passed ? 'success' : 'warning');
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[40px] sm:h-9 px-3 sm:px-3.5 py-2 sm:py-0 rounded text-xs font-semibold transition-colors ${
              mode === 'quiz'
                ? 'bg-[#0F3A60] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span>آزمون‌های ۴ گزینه منتخب (۰۱، ۰۲، ۰۳ و ۰۷)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('practical')}
            className={`inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[40px] sm:h-9 px-3 sm:px-3.5 py-2 sm:py-0 rounded text-xs font-semibold transition-colors ${
              mode === 'practical'
                ? 'bg-[#0F3A60] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>آزمون عملی ({SCENARIOS.length} سناریوی تصادفی)</span>
          </button>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums text-center sm:text-left">
          قبولی در سناریوهای عملی: {passedScenariosCount} / {SCENARIOS.length}
        </div>
      </div>

      {/* Mode 1: Quizzes for 01, 02, 03, 07 + Final */}
      {mode === 'quiz' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {ALL_QUIZZES.map((q) => {
              const active = q.id === activeQuiz.id;
              const best = progress.quizBestScores[q.id];
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuizId(q.id);
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className={`text-right p-3 rounded-lg border transition-all ${
                    active
                      ? 'bg-[#1D70B8] text-white border-[#1D70B8]'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-[#1D70B8]'
                  }`}
                >
                  <div className="text-xs font-bold line-clamp-2">{q.title}</div>
                  <div className={`text-[10px] mt-1.5 flex items-center justify-between tabular-nums ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    <span>{q.questions.length} سوال</span>
                    <span>{typeof best === 'number' ? `بهترین: ${best}%` : 'بدون سابقه'}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">{activeQuiz.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activeQuiz.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={levelFilter}
                  onChange={(e) => {
                    setLevelFilter(e.target.value);
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className="h-8 px-2.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="all">همه سطوح ({activeQuiz.questions.length})</option>
                  <option value="beginner">مقدماتی</option>
                  <option value="intermediate">متوسط</option>
                  <option value="advanced">پیشرفته</option>
                  <option value="professional">حرفه‌ای</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>شروع مجدد</span>
                </button>
              </div>
            </div>

            {quizScore && (
              <div
                className={`p-3 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  quizScore.pct >= 70
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                <span className="font-bold">
                  نتیجه: {quizScore.correct} پاسخ صحیح از {quizScore.total} سوال ({quizScore.pct}%)
                </span>
                <span>{quizScore.pct >= 70 ? 'قبول شدید!' : 'حداقل نمره قبولی ۷۰٪ است.'}</span>
              </div>
            )}

            <div className="space-y-4">
              {visibleQuestions.map((q, idx) => {
                const picked = answers[q.id];
                const isCorrect = submitted && picked === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-lg border space-y-2.5 ${
                      submitted
                        ? isCorrect
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/20'
                          : 'border-rose-300 dark:border-rose-800 bg-rose-50/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-relaxed flex-1">
                        <span className="font-mono text-[#1D70B8] ml-1.5">{idx + 1}.</span>
                        {q.question}
                      </div>
                      <AudioPlayButton
                        compact
                        spec={{
                          clipId: `quizq-${q.id}`,
                          label: q.question.slice(0, 60),
                          group: `سوالات ${activeQuiz.title}`,
                          text: `${q.question} گزینه‌ها: ${q.options.map((o, i) => `گزینه ${i + 1}: ${o}`).join('. ')}`,
                        }}
                        onNotify={onToast}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const selected = picked === oIdx;
                        let cls = 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 hover:border-[#1D70B8]';
                        if (submitted) {
                          if (oIdx === q.correctIndex) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                          else if (selected) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                        } else if (selected) {
                          cls = 'border-[#1D70B8] bg-blue-50 dark:bg-blue-950/40 text-[#0F3A60] dark:text-blue-200 font-semibold';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className={`text-right p-2.5 rounded border text-xs transition-colors ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded border border-slate-200 dark:border-slate-700">
                        <strong className="ml-1">توضیح:</strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!submitted && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="w-full sm:w-auto h-10 sm:h-9 px-5 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold"
                >
                  ثبت و تصحیح آزمون
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Practical Export Declaration Exam (ALL 55 Random Scenarios) */}
      {mode === 'practical' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0F3A60] text-white shrink-0">
                  سناریو {scenarioIdx + 1} از {SCENARIOS.length}
                </span>
                <h3 className="text-sm font-bold text-[#0F3A60] dark:text-blue-300">{scenario.title}</h3>
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
                <select
                  value={scenarioIdx}
                  onChange={(e) => {
                    setScenarioIdx(Number(e.target.value));
                    setForm(EMPTY_FORM);
                    setPracticalResult(null);
                  }}
                  className="h-9 sm:h-8 w-full sm:max-w-[230px] px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {SCENARIOS.map((s, i) => (
                    <option key={s.id} value={i}>
                      {i + 1}. {s.title}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={pickRandomScenario}
                    className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded bg-[#1D70B8] hover:bg-[#165A96] text-white text-xs font-medium whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5 shrink-0" />
                    <span>تصادفی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBoxesGuide((v) => !v)}
                    className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 text-xs whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>راهنمای خانه‌ها</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed text-slate-700 dark:text-slate-200 flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
              <div className="flex-1 min-w-0">{scenario.brief}</div>
              <AudioPlayButton
                compact
                spec={{
                  clipId: `scn-${scenario.id}`,
                  label: scenario.title,
                  group: 'سناریوهای آزمون عملی',
                  text: `${scenario.title}. ${scenario.brief}`,
                }}
                onNotify={onToast}
              />
            </div>

            {showBoxesGuide && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 p-3 rounded-lg bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 max-h-64 overflow-y-auto">
                {BOXES.map((b) => (
                  <div key={b.boxNumber} className="text-[11px] bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-800">
                    <div className="font-bold text-[#0F3A60] dark:text-blue-300">
                      خانه {b.boxNumber}: {b.titleFa}
                    </div>
                    <div className="text-slate-600 dark:text-slate-400 mt-0.5">{b.description}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-1">
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">صادرکننده</span>
                <input
                  value={form.exporter}
                  onChange={(e) => setForm({ ...form, exporter: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">گیرنده / خریدار</span>
                <input
                  value={form.consignee}
                  onChange={(e) => setForm({ ...form, consignee: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">کشور طرف معامله</span>
                <input
                  value={form.tradingCountry}
                  onChange={(e) => setForm({ ...form, tradingCountry: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">کشور مقصد نهایی</span>
                <input
                  value={form.destinationCountry}
                  onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">گمرک خروجی</span>
                <input
                  value={form.exitOffice}
                  onChange={(e) => setForm({ ...form, exitOffice: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">روش حمل</span>
                <select
                  value={form.transportMode}
                  onChange={(e) => setForm({ ...form, transportMode: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">انتخاب...</option>
                  {TRANSPORT_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">اینکوترمز</span>
                <select
                  value={form.incoterm}
                  onChange={(e) => setForm({ ...form, incoterm: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  <option value="">انتخاب...</option>
                  {INCOTERM_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">کد تعرفه (HS Code)</span>
                <input
                  value={form.hsCode}
                  onChange={(e) => setForm({ ...form, hsCode: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">شرح کالا</span>
                <input
                  value={form.goodsDescription}
                  onChange={(e) => setForm({ ...form, goodsDescription: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">تعداد بسته</span>
                <input
                  value={form.packages}
                  onChange={(e) => setForm({ ...form, packages: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">وزن ناخالص (kg)</span>
                <input
                  value={form.grossWeight}
                  onChange={(e) => setForm({ ...form, grossWeight: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">وزن خالص (kg)</span>
                <input
                  value={form.netWeight}
                  onChange={(e) => setForm({ ...form, netWeight: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">نوع ارز</span>
                <select
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  <option value="">انتخاب...</option>
                  {CURRENCY_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">قیمت واحد</span>
                <input
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                  dir="ltr"
                  className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">واحد اندازه‌گیری</span>
                <select
                  value={form.unitType}
                  onChange={(e) => setForm({ ...form, unitType: e.target.value })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">انتخاب...</option>
                  {UNIT_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">آیا مشمول ثامن است؟</span>
                <select
                  value={form.requiresSamen}
                  onChange={(e) => setForm({ ...form, requiresSamen: e.target.value as 'yes' | 'no' })}
                  className="h-8 w-full px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="no">خیر</option>
                  <option value="yes">بله</option>
                </select>
              </label>
              {form.requiresSamen === 'yes' && (
                <label className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">کد رهگیری ثامن</span>
                  <input
                    value={form.samenCode}
                    onChange={(e) => setForm({ ...form, samenCode: e.target.value })}
                    dir="ltr"
                    className="h-8 w-full px-2.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setPracticalResult(null);
                  }}
                  className="h-8 px-3 rounded border border-slate-300 dark:border-slate-700 text-xs"
                >
                  پاک کردن فرم
                </button>
                <button
                  type="button"
                  onClick={handleFillAnswerPreview}
                  className="h-8 px-3 rounded border border-amber-400 text-amber-700 dark:text-amber-300 text-xs"
                >
                  مشاهده پاسخ نمونه
                </button>
              </div>
              <button
                type="button"
                onClick={handleSubmitPractical}
                className="h-9 px-5 rounded bg-[#0F3A60] hover:bg-[#0B2D4B] text-white text-xs font-semibold"
              >
                تصحیح اظهارنامه
              </button>
            </div>

            {practicalResult && (
              <div className="space-y-3 pt-2">
                <div
                  className={`p-3 rounded-lg border text-xs font-bold flex items-center justify-between ${
                    practicalResult.passed
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <span>نمره عملی: {practicalResult.score}%</span>
                  <span>{practicalResult.passed ? 'قبول (حداقل ۷۰٪)' : 'مردود — موارد خطا را بررسی کنید'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {practicalResult.checks.map((c) => (
                    <div
                      key={c.label}
                      className={`p-2 rounded border text-[11px] flex items-start gap-2 ${
                        c.ok
                          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20'
                          : 'border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                      }`}
                    >
                      {c.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold">{c.label}</div>
                        <div className="text-slate-600 dark:text-slate-300 truncate">پاسخ شما: {c.actual}</div>
                        {!c.ok && <div className="text-emerald-700 dark:text-emerald-300 truncate">صحیح: {c.expected}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
