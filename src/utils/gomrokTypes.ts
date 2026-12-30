export type GomrokSubTab = 'systems' | 'hs-code' | 'glossary' | 'quizzes' | 'storage';

export interface CourseSource {
  label: string;
  url: string;
}

export interface CourseLesson {
  id: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'professional' | string;
  title: string;
  duration: string;
  summary: string;
  points: string[];
  tip?: string;
}

export interface NtswTabGuide {
  id: string;
  tabName: string;
  tabEn: string;
  level: string;
  purpose: string;
  subMenus: string[];
  inputs: string;
  outputs: string;
  note: string;
}

export interface Course {
  id: string;
  order: string;
  title: string;
  shortTitle: string;
  portalUrl: string;
  sources: CourseSource[];
  audience: string;
  description: string;
  imageAlt: string;
  estimatedTime: string;
  checklistTitle: string;
  checklist: string[];
  commonErrors: string[];
  lessons: CourseLesson[];
  ntswTabs?: NtswTabGuide[];
}

export interface GlossaryTerm {
  id: string;
  termFa: string;
  termEn: string;
  category: 'customs' | 'docs' | 'finance' | 'systems' | 'procedures' | string;
  definition: string;
  example: string;
  courses: string[];
}

export interface HsSection {
  section: string;
  titleFa: string;
  chapters: string;
  examples: string;
}

export interface HsCodeItem {
  code: string;
  chapter: string;
  nameFa: string;
  nameEn: string;
  category: string;
  flow: 'export' | 'import' | 'both' | string;
  unit: string;
  dutyPercent: number;
  usdMin: number;
  usdMax: number;
  permits: string[];
  notes: string;
}

export interface QuizQuestion {
  id: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'professional' | string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizSet {
  id: string;
  courseId: string;
  title: string;
  description: string;
  passScore?: number;
  questions: QuizQuestion[];
}

export interface PracticalExamScenario {
  id: string;
  title: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'professional' | string;
  brief: string;
  exporter: string;
  consignee: string;
  tradingCountry: string;
  destinationCountry: string;
  exitOffice: string;
  transportMode: string;
  incoterm: string;
  hsCode: string;
  goodsDescription: string;
  packages: number;
  grossWeight: number;
  netWeight: number;
  currency: string;
  unitPrice: number;
  unitType: string;
  requiresSamen: boolean;
  samenCode?: string;
}

export interface DeclarationBoxGuide {
  boxNumber: string;
  titleFa: string;
  titleEn?: string;
  description: string;
  example: string;
  validationRule: string;
  mistake: string;
}

export interface GomrokProgress {
  completedLessons: string[];
  checkedItems: string[];
  quizBestScores: Record<string, number>;
  wrongQuestionIds: string[];
  bookmarkedHsCodes: string[];
  bookmarkedTerms: string[];
  practicalAttempts: Record<string, { score: number; passed: boolean; attemptedAt: string }>;
}

export interface GomrokDataState {
  progress: GomrokProgress;
  customHsCodes: HsCodeItem[];
}

export const EMPTY_GOMROK_PROGRESS: GomrokProgress = {
  completedLessons: [],
  checkedItems: [],
  quizBestScores: {},
  wrongQuestionIds: [],
  bookmarkedHsCodes: [],
  bookmarkedTerms: [],
  practicalAttempts: {},
};

export const EMPTY_GOMROK_STATE: GomrokDataState = {
  progress: EMPTY_GOMROK_PROGRESS,
  customHsCodes: [],
};
