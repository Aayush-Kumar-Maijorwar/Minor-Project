export type ModalityType = 'bloodSmearCell' | 'chestXray' | 'clinical' | 'lab' | 'clinicalLab';
export type ModalityStatus = 'available' | 'missing' | 'not_required' | 'pending';
export type Condition = 'diabetes' | 'hypertension' | 'malaria' | 'tuberculosis';

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  age: number;
  sex: 'male' | 'female' | 'other';
  scenarioId?: string;
  status: 'active' | 'inactive';
  lastAnalysisAt?: string;
  currentRisk?: 'low' | 'moderate' | 'high' | 'incomplete_data' | 'review_required';
  availableModalities: ModalityType[];
  notes?: string;
}

export interface ModalityInput {
  type: ModalityType;
  status: ModalityStatus;
  source: 'synthetic' | 'upload';
  fileRef?: string;
  capturedAt?: string;
  validation?: { ok: boolean; issues: string[] };
  preprocessing?: { steps: string[]; state: 'queued' | 'running' | 'done' | 'warning' | 'skipped' };
}

export interface ClinicalData {
  age: number;
  sex: string;
  bmi: number;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  smokingStatus: string;
  familyHistoryDiabetes: boolean;
  familyHistoryHypertension: boolean;
  symptoms: string[];
}

export interface LabResult {
  fastingGlucose: number;
  hba1c: number;
  randomGlucose?: number;
  cholesterol?: number;
  hemoglobin?: number;
  wbcCount?: number;
  plateletCount?: number;
}

export interface ModelPrediction {
  modelId: string;
  condition: Condition;
  modality: ModalityType;
  score: number;
  label: string;
  confidence: number;
  uncertainty: number;
  status: 'ok' | 'skipped_missing_input';
  simulated: boolean;
  modelVersion: string;
}

export interface FusionContribution {
  modality: ModalityType;
  modelId: string;
  weight: number;
  score: number;
  threshold: number;
}

export interface FusionConditionResult {
  condition: Condition;
  fusedScore: number;
  contributions: FusionContribution[];
  riskLevel: 'low' | 'moderate' | 'high' | 'not_assessed';
  /** diabetes only: which "best_available" strategy produced this verdict. */
  strategyUsed?: 'combined' | 'fusion' | 'lab_only' | 'clinical_only';
  /** diabetes only: model ids that ran but were excluded to avoid double-counting
   * against the combined model (e.g. diabetes_lab/diabetes_clinical when the
   * combined model's inputs were all present). */
  notUsedModelIds?: string[];
}

export interface FusionResult {
  analysisId: string;
  perCondition: FusionConditionResult[];
  overallRisk: 'low' | 'moderate' | 'high' | 'incomplete_data' | 'review_required';
  dominantCondition?: Condition;
  modalitiesUsed: ModalityType[];
  modalitiesExcluded: ModalityType[];
  assessedConditions: Condition[];
  notAssessedConditions: Condition[];
  fusionVersion: string;
  simulated: boolean;
  note: string;
}

export interface ExplainabilityFeature {
  name: string;
  contribution: number;
  direction: 'up' | 'down';
}

export interface ExplainabilityRegion {
  x: number;
  y: number;
  weight: number;
  label: string;
}

export interface ExplainabilitySegment {
  startMs: number;
  endMs: number;
  weight: number;
  label: string;
}

export interface ExplainabilityResult {
  modelId: string;
  kind: 'feature_importance' | 'heatmap';
  features?: ExplainabilityFeature[];
  heatmap?: { grid: number[][]; regions: ExplainabilityRegion[] };
  segments?: ExplainabilitySegment[];
  simulated: boolean;
}

export interface UncertaintyResult {
  confidence: number;
  uncertaintyLevel: 'low' | 'moderate' | 'high';
  reliability: 'adequate' | 'limited' | 'low';
  dataCompleteness: { available: number; total: number; missing: ModalityType[] };
  modelStatus: string;
  messages: string[];
}

export interface RiskFlag {
  id: string;
  patientId: string;
  analysisId: string;
  condition?: Condition;
  severity: 'high' | 'moderate' | 'low' | 'incomplete_data' | 'review_required';
  reason: string;
  createdAt: string;
  status: 'open' | 'acknowledged' | 'dismissed';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewAction?: string;
}

export interface NarrativeCondition {
  condition: Condition;
  level: string;
  line: string;
}

export interface Narrative {
  headline: string;
  priority: 'review' | 'routine' | 'incomplete';
  conditions: NarrativeCondition[];
  notAssessed: string;
  disclaimer: string;
  generatedBy: 'template' | 'llm';
  llmText?: string;
}

/** Deterministic, LLM-free one-sentence summary + simple per-condition JSON
 * (backend/app/final_summary.py). The frontend renders this verbatim and computes
 * nothing - real mode always populates it; mock mode may omit it. */
export interface FinalConditionSummary {
  result: 'flagged' | 'borderline' | 'no_indication' | 'not_assessed';
  score?: number;
  threshold?: number;
  basis?: string;
  reason?: string;
}

export interface FinalSummary {
  summary: string;
  conditions: Record<string, FinalConditionSummary>;
}

export interface Analysis {
  id: string;
  patientId: string;
  createdAt: string;
  inputs: ModalityInput[];
  predictions: ModelPrediction[];
  fusion: FusionResult;
  explainability: ExplainabilityResult[];
  uncertainty: UncertaintyResult;
  flags: RiskFlag[];
  versions: { models: Record<string, string>; fusion: string };
  narrative?: Narrative;
  submittedValues: { clinical: Record<string, unknown> | null; lab: Record<string, unknown> | null };
  conditionsInScope?: Condition[];
  finalSummary?: FinalSummary;
  doctorReview?: { status: 'pending' | 'reviewed'; note?: string; reviewedAt?: string };
}

export interface PredictionHistory {
  analysisId: string;
  patientId: string;
  createdAt: string;
  conditionsSummary: { condition: Condition; riskLevel: string }[];
  overallRisk: string;
  fusionVersion: string;
  modalitiesAvailable: ModalityType[];
}

export interface ModelMetadata {
  id: string;
  name: string;
  condition: Condition | 'all';
  inputModality: ModalityType | 'all';
  status: 'trained_baseline' | 'tuning' | 'planned' | 'demo_simulated';
  version: string;
  lastUpdated: string;
  explainabilitySupport: boolean;
  integrationStatus: 'mock' | 'ready_for_integration' | 'integrated';
  metrics?: { label: string; value: string; isPlaceholder: boolean }[];
  plots?: string[];
  comparisonUrl?: string;
  fusionUrl?: string;
  fake?: boolean;
}
