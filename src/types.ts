export interface UserData {
  monthlyIncome: number;
  existingEmi: number;
  creditScore: number;
  requestedAmount: number;
  loanTenureYears: number;
  loanType: "home" | "personal" | "education" | "vehicle" | "business" | "gold";
  employmentType: "salaried" | "self_employed" | "business_owner" | "unemployed";
  savings: number;
}

export interface AnalysisStats {
  monthlyIncome: number;
  existingEmi: number;
  creditScore: number;
  creditCategory: "Excellent" | "Good" | "Fair" | "Poor";
  requestedAmount: number;
  proposedEmi: number;
  currentDti: number;
  proposedDti: number;
  maxAffordableEmi: number;
  maxAffordableLoan: number;
  riskLevel: "Low Risk" | "Medium Risk" | "High Risk";
  estimatedRate: number;
  loanType: "home" | "personal" | "education" | "vehicle" | "business" | "gold";
  loanTenureYears: number;
  savings: number;
  employmentType: "salaried" | "self_employed" | "business_owner" | "unemployed";
}

export interface SavedReport {
  id: string;
  stats: AnalysisStats;
  report: string;
  timestamp: string;
}
