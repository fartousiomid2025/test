export type TabId = 'gomrok' | 'declaration' | 'template' | 'archive';

export interface DutyRow {
  code: string;
  label: string;
  rate: string;
  amount: string;
  np: string;
}

export interface DeclarationItem {
  id: string;
  rowNumber: string;
  standardPermitNumber: string;
  standardPermitYear: string;
  standardPermitMonth: string;
  standardPermitDay: string;
  marksAndPackages: string;
  packageCount: string;
  packageType: string;
  brandName: string;
  brandType: string;
  goodsDescription: string;
  goodsModel: string;
  commodityCode: string;
  warehouseReceiptNumber: string;
  electronicWarehouseReceipt: string;
  originCountry: string;
  koderCondition: string;
  commercialDescription: string;
  billOfLadingDescription: string;
  grossWeight: string;
  netWeight: string;
  unitQuantity: string;
  unit: string;
  itemValue: string;
  insurance: string;
  freight: string;
  invoiceNumber: string;
  invoiceYear: string;
  invoiceMonth: string;
  invoiceDay: string;
  billOfLadingNumber: string;
  electronicPackingNumber: string;
  manifestNumber: string;
  manifestYear: string;
  manifestMonth: string;
  manifestDay: string;
  discountPercent: string;
  dutyRate: string;
  profitRate: string;
  duties: DutyRow[];
}

export interface Declaration {
  id: string;
  docNumber: string;
  title: string;
  updatedAt: string;
  sourceTab?: string;
  transportType: string;
  productionProvince: string;
  exportType: string;
  topNotes: string;
  customsHeader: string;
  itemCount: string;
  totalPackages: string;
  exporterName: string;
  exporterCode: string;
  exporterAddress: string;
  representativeName: string;
  representativeCode: string;
  representativeAddress: string;
  tradingCountry: string;
  exportingCountry: string;
  destinationCountry: string;
  entryVehicleNationality: string;
  entryVehicleIdentity: string;
  deliveryTerms: string;
  currency: string;
  borderTransportMode: string;
  unloadingPlace: string;
  paymentMethod: string;
  exitCustoms: string;
  assessmentLocation: string;
  calculationRateBasis: string;
  financialBankInfo: string;
  items: DeclarationItem[];
}

export interface ExamFieldCheck {
  scope: 'header' | 'item';
  key: string;
  label: string;
  box: string;
  expected: string;
  actual: string;
  matched: boolean;
}

export interface ScenarioAttempt {
  scenarioId: number;
  score: number;
  passedCount: number;
  totalCount: number;
  attemptedAt: string;
  checks: ExamFieldCheck[];
}

export interface CustomQuestion {
  id: string;
  title: string;
  prompt: string;
  expectedHeader: Record<string, string>;
  expectedItem: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  lastAttempt?: ScenarioAttempt;
}

export interface CustomSelectors {
  [fieldKey: string]: string;
}

export interface AppSnapshot {
  dark: boolean;
  declaration: Declaration;
  draftItem: DeclarationItem;
  templateDeclaration: Declaration;
  templateDraftItem: DeclarationItem;
  archive: Declaration[];
  attempts: Record<number, ScenarioAttempt>;
  customQuestions?: CustomQuestion[];
  selectors: CustomSelectors;
  gomrok?: import('./utils/gomrokTypes').GomrokDataState;
  exportedAt: string;
}

export interface VoiceStatus {
  supported: boolean;
  runtimeCached: boolean;
  modelCached: boolean;
  ready: boolean;
  modelName: string;
  lang: string;
  runtimeBytes: number;
  modelBytes: number;
  totalBytes: number;
  updatedAt: string | null;
}

export interface VoiceDownloadProgress {
  phase: 'idle' | 'runtime' | 'preparing' | 'downloading' | 'saving' | 'ready' | 'error';
  percent: number;
  message: string;
  downloadedBytes?: number;
  totalBytes?: number;
}

export interface VoicePackJson {
  type: 'epl-voice-pack';
  version: 1;
  lang: 'fa';
  modelName: string;
  exportedAt: string;
  runtime: {
    mime: string;
    sizeBytes: number;
    dataBase64: string;
  };
  model: {
    mime: string;
    sizeBytes: number;
    dataBase64: string;
  };
}

export type FocusedField = {
  scope: 'header' | 'item';
  key: string;
  label: string;
} | null;

export interface ParsedSmartFill {
  header: Partial<Declaration>;
  item: Partial<DeclarationItem>;
  detectedFields: Array<{ scope: 'header' | 'item'; key: string; label: string; value: string }>;
  clearedFields: Array<{ scope: 'header' | 'item'; key: string; label: string }>;
  warnings: string[];
  focusedFieldUsed?: string | null;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'warning' | 'error';
}
