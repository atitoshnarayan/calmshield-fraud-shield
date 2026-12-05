export type RiskLevel = "SAFE" | "WARNING" | "DANGER";

export interface HookTactic {
  tactic: string;
  quote: string;
  explanation: string;
}

export interface AnalysisResult {
  riskLevel: RiskLevel;
  confidence: number;
  hookTactics: HookTactic[];
  realityCheck: string;
  whatToSay: string;
  immediateSteps: string[];
}

export interface ScamCheckRecord {
  id: string;
  transcript: string;
  source: string;
  risk_level: string;
  confidence: number;
  result: AnalysisResult;
  created_at: string;
}

export const RISK_ORDER: Record<RiskLevel, number> = {
  SAFE: 0,
  WARNING: 1,
  DANGER: 2,
};
