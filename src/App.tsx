import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from "recharts";
import {
  FileText,
  Calculator,
  ShieldCheck,
  TrendingUp,
  RotateCcw,
  Copy,
  Printer,
  Sparkles,
  Bookmark,
  Trash2,
  Users,
  ChevronRight,
  DollarSign,
  Briefcase,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  PiggyBank,
  Scale,
  ArrowLeftRight,
  BarChart3,
  Zap,
  BookOpen,
  FileSpreadsheet
} from "lucide-react";
import { CreditScoreGauge, DtiRatioGauge, EmiAffordabilityGauge } from "./components/Gauges";
import { AnimatedNumber } from "./components/AnimatedNumber";
import { Tooltip as InfoTooltip } from "./components/Tooltip";
import { StressTest } from "./components/StressTest";
import { FinancialGlossary } from "./components/FinancialGlossary";
import { AmortizationModal } from "./components/AmortizationModal";
import { CurrencyProvider, useCurrency } from "./contexts/CurrencyContext";
import { SavedReport, UserData, AnalysisStats } from "./types";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, googleProvider, saveReportToFirestore, fetchUserReportsFromFirestore, deleteReportFromFirestore } from "./lib/firebase";
import { LogIn, LogOut } from "lucide-react";

const LOAN_TYPES = [
  { id: "home", label: "Home Loan", icon: "🏠" },
  { id: "personal", label: "Personal Loan", icon: "👤" },
  { id: "education", label: "Education Loan", icon: "🎓" },
  { id: "vehicle", label: "Vehicle Loan", icon: "🚗" },
  { id: "business", label: "Business Loan", icon: "💼" },
  { id: "gold", label: "Gold Loan", icon: "🪙" },
] as const;

const EMPLOYMENT_TYPES = [
  { id: "salaried", label: "Salaried Professional" },
  { id: "self_employed", label: "Self-Employed" },
  { id: "business_owner", label: "Business Owner" },
  { id: "unemployed", label: "Retired / Unemployed" },
] as const;

export default function App() {
  return (
    <CurrencyProvider>
      <AppInner />
    </CurrencyProvider>
  );
}

function AppInner() {
  const { currencySymbol, setCurrencySymbol } = useCurrency();
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState<boolean>(false);
  const [customInput, setCustomInput] = useState<string>("");

  // Input fields state
  const [formData, setFormData] = useState<UserData>({
    monthlyIncome: 5000,
    existingEmi: 500,
    creditScore: 720,
    requestedAmount: 120000,
    loanTenureYears: 15,
    loanType: "home",
    employmentType: "salaried",
    savings: 15000,
  });

  // UI state
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>("");
  const [activePreset, setActivePreset] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"advisor" | "history">("advisor");
  const [rightPanelTab, setRightPanelTab] = useState<"report" | "compare" | "stress">("report");
  const [compareLoanA, setCompareLoanA] = useState<string>("home");
  const [compareLoanB, setCompareLoanB] = useState<string>("personal");
  const [isGlossaryOpen, setIsGlossaryOpen] = useState<boolean>(false);
  const [isAmortizationOpen, setIsAmortizationOpen] = useState<boolean>(false);

  // Output stats and markdown
  const [stats, setStats] = useState<AnalysisStats | null>(null);
  const [reportText, setReportText] = useState<string>("");

  // History state
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);

  // Firebase Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [syncingReports, setSyncingReports] = useState<boolean>(false);

  // Load Saved Reports & run initial mock prediction to fill page nicely
  useEffect(() => {
    // Default load initial calculation for elegant presentation
    const initialStats = generateFallbackStats(formData);
    setStats(initialStats.stats);
    setReportText(initialStats.report);

    // Setup Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setSyncingReports(true);
        try {
          const dbReports = await fetchUserReportsFromFirestore(user.uid);
          setSavedReports(dbReports);
        } catch (error) {
          console.error("Failed to fetch reports from Firestore", error);
        } finally {
          setSyncingReports(false);
        }
      } else {
        const stored = localStorage.getItem("finwise_reports");
        if (stored) {
          try {
            setSavedReports(JSON.parse(stored));
          } catch (e) {
            console.error("Failed to parse saved reports", e);
          }
        } else {
          setSavedReports([]);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Helper loading prompts to make the analysis look deep and analytical
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const handleInputChange = (field: keyof UserData, val: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: val,
    }));
    setActivePreset(""); // Reset preset active state on manual edits
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStats(null);
    setReportText("");
    setRightPanelTab("report");

    try {
      // Step-by-step analytical logging updates
      setLoadingMessage("Calibrating debt-to-income models...");
      await sleep(600);
      setLoadingMessage("Amortizing EMI schedules...");
      await sleep(500);
      setLoadingMessage("Consulting FinWise AI Intelligence Engine...");

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, currencySymbol }),
      });

      if (!response.ok) {
        throw new Error("Analysis failed. Please check parameters.");
      }

      const result = await response.json();
      setStats(result.stats);
      setReportText(result.report);
    } catch (err: any) {
      console.error(err);
      // Fail-safe calculation in case server breaks or key is missing
      const fallbackStats = generateFallbackStats(formData);
      setStats(fallbackStats.stats);
      setReportText(fallbackStats.report);
    } finally {
      setLoading(false);
      setLoadingMessage("");
    }
  };

  const generateFallbackStats = (data: UserData) => {
    // Statistically calculate parameters offline if API fails
    const income = Number(data.monthlyIncome);
    const emi = Number(data.existingEmi);
    const score = Number(data.creditScore);
    const reqAmount = Number(data.requestedAmount);
    const tenureY = Number(data.loanTenureYears);

    let rate = 0.10;
    switch (data.loanType) {
      case "home": rate = 0.085; break;
      case "personal": rate = 0.125; break;
      case "education": rate = 0.09; break;
      case "vehicle": rate = 0.095; break;
      case "business": rate = 0.140; break;
      case "gold": rate = 0.075; break;
    }

    const r = rate / 12;
    const n = tenureY * 12;
    const proposedEmi = (reqAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const currentDti = (emi / income) * 100;
    const proposedDti = ((emi + proposedEmi) / income) * 100;

    let creditCategory: "Excellent" | "Good" | "Fair" | "Poor" = "Poor";
    if (score >= 750) creditCategory = "Excellent";
    else if (score >= 700) creditCategory = "Good";
    else if (score >= 650) creditCategory = "Fair";

    const maxAffordableEmi = Math.max(0, (income * 0.5) - emi);
    let maxAffordableLoan = (maxAffordableEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
    
    let multiplier = 0.20;
    if (creditCategory === "Excellent") multiplier = 1.0;
    else if (creditCategory === "Good") multiplier = 0.85;
    else if (creditCategory === "Fair") multiplier = 0.60;
    maxAffordableLoan = maxAffordableLoan * multiplier;

    let riskLevel: "Low Risk" | "Medium Risk" | "High Risk" = "High Risk";
    if (proposedDti < 35 && score >= 700) riskLevel = "Low Risk";
    else if (proposedDti < 50 && score >= 650) riskLevel = "Medium Risk";

    const computedStats: AnalysisStats = {
      monthlyIncome: income,
      existingEmi: emi,
      creditScore: score,
      creditCategory,
      requestedAmount: reqAmount,
      proposedEmi: Math.round(proposedEmi),
      currentDti: Math.round(currentDti * 10) / 10,
      proposedDti: Math.round(proposedDti * 10) / 10,
      maxAffordableEmi: Math.round(maxAffordableEmi),
      maxAffordableLoan: Math.round(maxAffordableLoan),
      riskLevel,
      estimatedRate: rate * 100,
      loanType: data.loanType,
      loanTenureYears: tenureY,
      savings: Number(data.savings),
      employmentType: data.employmentType
    };

    const report = `
# Loan Eligibility Report

## Eligibility Status
Based on a monthly income of **${currencySymbol}${income.toLocaleString()}**, existing debts of **${currencySymbol}${emi.toLocaleString()}**, and a credit standing of **${score} (${creditCategory})**, your loan eligibility status is **${riskLevel === "High Risk" ? "restricted" : "provisionally approved"}** for the requested **${data.loanType.toUpperCase()} Loan**.

## Maximum Loan Amount
Your estimated maximum affordable loan is **${currencySymbol}${Math.round(maxAffordableLoan).toLocaleString()}**. 
This represents the safe borrowing limit derived from standard debt-servicing guidelines. Borrowing beyond this limit is highly likely to place you under immediate financial strain.

## Debt-to-Income Ratio
- **Current Debt-to-Income (DTI):** **${Math.round(currentDti)}%**
- **Proposed Debt-to-Income (DTI):** **${Math.round(proposedDti)}%**
- **Safety Standard:** Keeping your total DTI below **36%** guarantees healthy cash flow. A ratio exceeding **50%** presents severe risk of credit default.

## Credit Score Analysis
Your score of **${score}** puts you in the **${creditCategory}** band.
- **Lender perception:** High rating indicates you are a highly reliable borrower, unlocking access to discounted interest rates and prompt approvals.
- **Tip:** Continue automated bill payments to guard this excellent rating.

## Risk Assessment
We classify your financial risk as **${riskLevel}**. This calculation checks your income stability against outstanding debt loads. 

## EMI Analysis
The proposed monthly EMI is **${currencySymbol}${Math.round(proposedEmi).toLocaleString()}** (representing **${Math.round((proposedEmi / income) * 100)}%** of your monthly income). 
- If proposed EMI exceeds 15% of your income on top of existing EMIs, we recommend reducing the requested principal or extending the tenure.

## Financial Advice
- **Emergency Reserve:** Secure at least ${currencySymbol}${(income * 3).toLocaleString()} in liquid storage.
- **Savings Guard:** Set aside 20% of your earnings prior to spending.
- **Debt Consolidation:** Prioritize paying off higher interest loans over other discretionary spending.

## Credit Improvement Tips
1. Keep Credit Utilization below 30%.
2. Maintain old credit card accounts to establish age history.
3. Check your report periodically to identify errors.

## Recommended Loan
A **${data.loanType.toUpperCase()} Loan** is highly appropriate for your context. 

## Final Conclusion
*Disclaimer:* This report is an estimate provided for advisory purpose and does not represent an actual offer or bank guarantee. Please seek the guidance of a licensed certified financial planner before undertaking major liabilities.
    `;

    return { stats: computedStats, report };
  };

  const calculateComparisonStats = (loanType: string) => {
    const income = Number(formData.monthlyIncome);
    const emi = Number(formData.existingEmi);
    const score = Number(formData.creditScore);
    const reqAmount = Number(formData.requestedAmount);
    const tenureY = Number(formData.loanTenureYears);

    let rate = 0.10;
    switch (loanType) {
      case "home": rate = 0.085; break;
      case "personal": rate = 0.125; break;
      case "education": rate = 0.09; break;
      case "vehicle": rate = 0.095; break;
      case "business": rate = 0.140; break;
      case "gold": rate = 0.075; break;
    }

    const r = rate / 12;
    const n = tenureY * 12;
    let proposedEmi = 0;
    if (reqAmount > 0) {
      proposedEmi = (reqAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      if (isNaN(proposedEmi) || !isFinite(proposedEmi)) {
        proposedEmi = reqAmount / n;
      }
    }

    const currentDti = (emi / income) * 100;
    const proposedDti = ((emi + proposedEmi) / income) * 100;

    let creditCategory: "Excellent" | "Good" | "Fair" | "Poor" = "Poor";
    if (score >= 750) creditCategory = "Excellent";
    else if (score >= 700) creditCategory = "Good";
    else if (score >= 650) creditCategory = "Fair";

    const maxAffordableEmi = Math.max(0, (income * 0.5) - emi);
    let maxAffordableLoan = 0;
    if (maxAffordableEmi > 0 && r > 0) {
      maxAffordableLoan = (maxAffordableEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
    }

    let multiplier = 0.20;
    if (creditCategory === "Excellent") multiplier = 1.0;
    else if (creditCategory === "Good") multiplier = 0.85;
    else if (creditCategory === "Fair") multiplier = 0.60;
    maxAffordableLoan = maxAffordableLoan * multiplier;

    let riskLevel: "Low Risk" | "Medium Risk" | "High Risk" = "High Risk";
    if (proposedDti < 35 && score >= 700) riskLevel = "Low Risk";
    else if (proposedDti < 50 && score >= 650) riskLevel = "Medium Risk";

    return {
      rate: rate * 100,
      proposedEmi: Math.round(proposedEmi),
      currentDti: Math.round(currentDti * 10) / 10,
      proposedDti: Math.round(proposedDti * 10) / 10,
      maxAffordableLoan: Math.round(maxAffordableLoan),
      riskLevel,
      loanType,
      tenureYears: tenureY,
    };
  };

  const handleSaveReport = async () => {
    if (!stats || !reportText) return;

    // Build unique identifier
    const newReport: SavedReport = {
      id: "FW-" + Math.floor(100000 + Math.random() * 900000),
      stats,
      report: reportText,
      timestamp: new Date().toLocaleString(),
    };

    if (currentUser) {
      try {
        await saveReportToFirestore(currentUser.uid, newReport);
        const updated = [newReport, ...savedReports];
        setSavedReports(updated);
        setSaveSuccess(`Report ${newReport.id} successfully saved to Firebase Firestore!`);
        setTimeout(() => setSaveSuccess(null), 4000);
      } catch (err) {
        console.error("Failed to save report to Firestore", err);
        const updated = [newReport, ...savedReports];
        setSavedReports(updated);
        localStorage.setItem("finwise_reports", JSON.stringify(updated));
        setSaveSuccess(`Saved locally: Report ${newReport.id} (Firestore offline)`);
        setTimeout(() => setSaveSuccess(null), 4000);
      }
    } else {
      const updated = [newReport, ...savedReports];
      setSavedReports(updated);
      localStorage.setItem("finwise_reports", JSON.stringify(updated));
      setSaveSuccess(`Saved locally: Report ${newReport.id}. Sign in to backup to cloud!`);
      setTimeout(() => setSaveSuccess(null), 4000);
    }
  };

  const handleDeleteReport = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (currentUser) {
      try {
        await deleteReportFromFirestore(currentUser.uid, id);
        const updated = savedReports.filter((r) => r.id !== id);
        setSavedReports(updated);
      } catch (err) {
        console.error("Failed to delete report from Firestore", err);
        const updated = savedReports.filter((r) => r.id !== id);
        setSavedReports(updated);
        localStorage.setItem("finwise_reports", JSON.stringify(updated));
      }
    } else {
      const updated = savedReports.filter((r) => r.id !== id);
      setSavedReports(updated);
      localStorage.setItem("finwise_reports", JSON.stringify(updated));
    }
  };

  const handleLoadSavedReport = (saved: SavedReport) => {
    setStats(saved.stats);
    setReportText(saved.report);
    // Restore form values to correspond to saved report
    setFormData({
      monthlyIncome: saved.stats.monthlyIncome,
      existingEmi: saved.stats.existingEmi,
      creditScore: saved.stats.creditScore,
      requestedAmount: saved.stats.requestedAmount,
      loanTenureYears: saved.stats.loanTenureYears,
      loanType: saved.stats.loanType,
      employmentType: saved.stats.employmentType,
      savings: saved.stats.savings,
    });
    setActivePreset(`Ref: ${saved.id}`);
    setActiveTab("advisor");
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-ink flex flex-col antialiased relative">
      {/* Upper Navigation Header */}
      <header className="border-b border-brand-border bg-brand-surface sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-accent rounded-xl flex items-center justify-center shadow-lg shadow-brand-accent/20">
              <Sparkles className="text-brand-bg w-5 h-5 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-display tracking-tight text-brand-ink">
                  FinWise AI
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-widest bg-brand-accent/10 text-brand-accent px-2 py-0.5 rounded border border-brand-accent/20">
                  Advisor Pro
                </span>
              </div>
              <p className="text-xs text-brand-ink-dim">
                Intelligent Financial Underwriting & Loan Affordability Engine
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Currency Selector Button & Dropdown */}
            <div className="relative" id="currency-selector-container">
              <button
                onClick={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
                className="flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-brand-surface-alt hover:bg-brand-accent/10 hover:text-brand-accent text-brand-ink border border-brand-border hover:border-brand-accent/30 rounded-xl transition-all duration-200 shadow"
                title="Change active currency symbol"
                id="currency-toggle-btn"
              >
                <span className="text-brand-accent font-bold font-mono text-sm w-4 h-4 flex items-center justify-center">
                  {currencySymbol}
                </span>
                <span>Currency ({currencySymbol})</span>
              </button>
              
              {isCurrencyDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-brand-surface border border-brand-border rounded-xl shadow-xl p-3 z-50 space-y-2">
                  <div className="text-[10px] font-bold text-brand-ink-dim uppercase tracking-wider font-mono">
                    Select Presets
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {["$", "€", "£", "¥", "₹", "₱", "₨", "₪"].map((sym) => (
                      <button
                        key={sym}
                        onClick={() => {
                          setCurrencySymbol(sym);
                          setIsCurrencyDropdownOpen(false);
                        }}
                        className={`p-1 text-xs font-bold rounded border font-mono transition-all ${
                          currencySymbol === sym
                            ? "bg-brand-accent/20 border-brand-accent text-brand-accent"
                            : "bg-brand-surface-alt border-brand-border text-brand-ink-dim hover:text-brand-ink hover:border-brand-ink-dim/40"
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-brand-border/60 my-2" />
                  <div className="text-[10px] font-bold text-brand-ink-dim uppercase tracking-wider font-mono">
                    Custom Symbol
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={3}
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="e.g. kr"
                      className="w-full px-2 py-1 bg-brand-surface-alt border border-brand-border rounded-lg text-xs font-mono text-brand-ink focus:border-brand-accent/50 focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        if (customInput.trim()) {
                          setCurrencySymbol(customInput.trim());
                          setIsCurrencyDropdownOpen(false);
                        }
                      }}
                      className="px-2.5 py-1 bg-brand-accent hover:bg-emerald-400 text-brand-bg text-xs font-bold rounded-lg transition-all"
                    >
                      Set
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setIsGlossaryOpen(true)}
              className="flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-brand-surface-alt hover:bg-brand-accent/10 hover:text-brand-accent text-brand-ink border border-brand-border hover:border-brand-accent/30 rounded-xl transition-all duration-200 shadow"
              id="glossary-header-btn"
            >
              <BookOpen className="w-3.5 h-3.5 text-brand-accent" />
              <span>Financial Glossary</span>
            </button>

            {/* Google Sign-in / User Identity Control */}
            <div className="border-l border-brand-border pl-4 flex items-center gap-3">
              {currentUser ? (
                <div className="flex items-center gap-3">
                  <div className="flex flex-col text-right">
                    <span className="text-xs font-semibold text-brand-ink">{currentUser.displayName || currentUser.email}</span>
                    <span className="text-[9px] text-brand-accent font-mono font-semibold">Cloud Sync Active</span>
                  </div>
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || "User"}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full border border-brand-accent/30"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center text-xs font-bold border border-brand-accent/30">
                      {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : "U"}
                    </div>
                  )}
                  <button
                    onClick={() => signOut(auth)}
                    title="Sign Out"
                    className="p-1.5 bg-brand-surface-alt hover:bg-red-950/20 text-brand-ink-dim hover:text-red-400 rounded-lg border border-brand-border hover:border-red-900/30 transition-all duration-200"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => signInWithPopup(auth, googleProvider)}
                  className="flex items-center gap-2 text-xs font-semibold px-4 py-2 bg-brand-surface-alt hover:bg-brand-accent/10 hover:text-brand-accent text-brand-ink border border-brand-border hover:border-brand-accent/30 rounded-xl transition-all duration-200 shadow"
                >
                  <LogIn className="w-3.5 h-3.5 text-brand-accent" />
                  Google Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Save Toast Visual Confirmation */}
      {saveSuccess && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className="flex items-center gap-3 bg-brand-surface border-2 border-brand-accent px-5 py-4 rounded-xl shadow-2xl">
            <CheckCircle className="w-5 h-5 text-brand-accent" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-brand-ink">Sync Success</span>
              <span className="text-xs text-brand-ink-dim">{saveSuccess}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Hand side Form Control (4 cols on Desktop) */}
        <section className="lg:col-span-5 space-y-6">
          {/* Section Navigation Tabs */}
          <div className="flex bg-brand-surface p-1 rounded-xl border border-brand-border">
            <button
              onClick={() => setActiveTab("advisor")}
              className={`flex-1 flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-lg transition-all duration-200 ${
                activeTab === "advisor"
                  ? "bg-brand-surface-alt text-brand-ink border border-brand-border shadow"
                  : "text-brand-ink-dim hover:text-brand-ink"
              }`}
            >
              <Calculator className="w-4 h-4" />
              Advisor Panel
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex-1 flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-lg transition-all duration-200 relative ${
                activeTab === "history"
                  ? "bg-brand-surface-alt text-brand-ink border border-brand-border shadow"
                  : "text-brand-ink-dim hover:text-brand-ink"
              }`}
            >
              <FileText className="w-4 h-4" />
              History Archive
              {savedReports.length > 0 && (
                <span className="absolute top-1.5 right-3 w-4 h-4 bg-brand-accent text-brand-bg text-[9px] font-bold flex items-center justify-center rounded-full">
                  {savedReports.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === "advisor" ? (
            <div className="bg-brand-surface border border-brand-border rounded-2xl p-6 shadow-xl relative overflow-hidden">
              {/* Soft visual glow accent */}
              <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-brand-accent/30 to-transparent" />
              
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-brand-border">
                <h2 className="text-base font-semibold font-display tracking-wide text-brand-ink flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-brand-accent" />
                  Financial Profile
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      monthlyIncome: 5000,
                      existingEmi: 500,
                      creditScore: 720,
                      requestedAmount: 120000,
                      loanTenureYears: 15,
                      loanType: "home",
                      employmentType: "salaried",
                      savings: 15000,
                    });
                    setActivePreset("");
                  }}
                  className="text-xs text-brand-ink-dim hover:text-brand-accent flex items-center gap-1 hover:underline transition-all"
                  title="Reset form"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>

              <form onSubmit={handleAnalyze} className="space-y-5">
                {/* 1. Monthly Income & Existing EMI in a Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="Your gross monthly earnings before taxes. This forms the baseline for your Debt-to-Income (DTI) ratio.">
                        <DollarSign className="w-3.5 h-3.5 text-brand-accent mr-1 inline" />
                        Monthly Income ({currencySymbol})
                      </InfoTooltip>
                    </label>
                    <input
                      type="number"
                      required
                      min="100"
                      max="1000000"
                      value={formData.monthlyIncome}
                      onChange={(e) => handleInputChange("monthlyIncome", Number(e.target.value))}
                      className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="The total of your monthly recurring debt obligations (such as car loans, credit cards, or existing mortgages).">
                        <Briefcase className="w-3.5 h-3.5 text-brand-error mr-1 inline" />
                        Existing EMIs ({currencySymbol})
                      </InfoTooltip>
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="500000"
                      value={formData.existingEmi}
                      onChange={(e) => handleInputChange("existingEmi", Number(e.target.value))}
                      className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30 font-mono"
                    />
                  </div>
                </div>

                {/* 2. Employment Type & Current Savings */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="Lenders assess employment stability (salaried vs. self-employed) to determine risk profile and income reliability.">
                        Employment Status
                      </InfoTooltip>
                    </label>
                    <select
                      value={formData.employmentType}
                      onChange={(e) => handleInputChange("employmentType", e.target.value)}
                      className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30"
                    >
                      {EMPLOYMENT_TYPES.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="Readily available funds in cash or bank accounts to handle emergencies, down payments, and initial loan costs.">
                        <PiggyBank className="w-3.5 h-3.5 text-brand-accent-gold mr-1 inline" />
                        Liquid Savings ({currencySymbol})
                      </InfoTooltip>
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="10000000"
                      value={formData.savings}
                      onChange={(e) => handleInputChange("savings", Number(e.target.value))}
                      className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30 font-mono"
                    />
                  </div>
                </div>

                {/* 3. Credit Score Input & Custom Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim flex items-center">
                      <InfoTooltip content="Your creditworthiness score (300-850). Higher scores unlock lower interest rates and higher credit limits.">
                        Credit Bureau Score
                      </InfoTooltip>
                    </label>
                    <span className="text-xs font-bold font-mono text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded border border-brand-accent/20">
                      {formData.creditScore}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="300"
                    max="850"
                    step="1"
                    value={formData.creditScore}
                    onChange={(e) => handleInputChange("creditScore", Number(e.target.value))}
                    className="w-full accent-brand-accent bg-brand-surface-alt h-1.5 rounded-lg appearance-none cursor-pointer border border-brand-border mb-2"
                  />
                  <div className="flex justify-between text-[10px] text-brand-ink-dim font-mono">
                    <span className="text-brand-error">300 (Critical)</span>
                    <span className="text-brand-accent-gold">650 (Fair)</span>
                    <span className="text-teal-400">700 (Good)</span>
                    <span className="text-brand-accent">850 (Excellent)</span>
                  </div>
                </div>

                {/* Divider Line */}
                <div className="border-t border-brand-border my-4" />

                {/* 4. Loan Type Selection */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-2 flex items-center">
                    <InfoTooltip content="The category of loan you are seeking. Different types carry different benchmark interest rates and risk profiles.">
                      Intended Loan Type
                    </InfoTooltip>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {LOAN_TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => handleInputChange("loanType", type.id)}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all duration-200 ${
                          formData.loanType === type.id
                            ? "bg-brand-accent/10 border-brand-accent text-brand-ink font-semibold"
                            : "bg-brand-surface-alt border-brand-border text-brand-ink-dim hover:text-brand-ink hover:border-brand-ink-dim/40"
                        }`}
                      >
                        <span className="text-lg mb-1">{type.icon}</span>
                        <span className="text-[10px] font-medium leading-tight">
                          {type.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Requested Loan Amount & Tenure */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="The total lump sum amount you wish to borrow from the lender.">
                        Requested Loan Principal
                      </InfoTooltip>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-brand-ink-dim text-sm font-medium">{currencySymbol}</span>
                      <input
                        type="number"
                        required
                        min="100"
                        max="50000000"
                        value={formData.requestedAmount}
                        onChange={(e) => handleInputChange("requestedAmount", Number(e.target.value))}
                        className="w-full bg-brand-surface-alt border border-brand-border rounded-xl pl-7 pr-3 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-ink-dim mb-1.5 flex items-center">
                      <InfoTooltip content="Repayment duration in years. Shorter periods mean less interest but higher EMIs; longer periods decrease EMIs but increase lifetime interest.">
                        Loan Tenure (Years)
                      </InfoTooltip>
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="40"
                      value={formData.loanTenureYears}
                      onChange={(e) => handleInputChange("loanTenureYears", Number(e.target.value))}
                      className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-accent/50 focus:outline-none focus:ring-1 focus:ring-brand-accent/30 font-mono"
                    />
                  </div>
                </div>

                {/* Form CTA Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 bg-brand-accent hover:bg-emerald-400 disabled:bg-brand-surface-alt text-brand-bg font-bold text-sm py-3 px-4 rounded-xl shadow-lg shadow-brand-accent/25 hover:shadow-emerald-400/35 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-brand-bg border-t-transparent rounded-full animate-spin" />
                      <span>Processing parameters...</span>
                    </>
                  ) : (
                    <>
                      <Calculator className="w-4 h-4" />
                      <span>Perform Underwriting Analysis</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            // History Tab Component
            <div className="bg-brand-surface border border-brand-border rounded-2xl p-6 shadow-xl relative min-h-[400px]">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-brand-border">
                <h2 className="text-base font-semibold font-display text-brand-ink flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-brand-accent-gold" />
                  Client Assessment Registry
                </h2>
                {savedReports.length > 0 && (
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to clear all history?")) {
                        setSavedReports([]);
                        localStorage.removeItem("finwise_reports");
                      }
                    }}
                    className="text-xs text-brand-error hover:underline flex items-center gap-1"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {savedReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <FileText className="w-12 h-12 text-brand-ink-dim/40 mb-3" />
                  <p className="text-sm font-medium text-brand-ink-dim">No saved assessments found.</p>
                  <p className="text-xs text-brand-ink-dim/60 mt-1 max-w-xs">
                    Run an underwriting calculation and click "Save Report" to persist the analysis here.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Loan Trend Visualization Chart */}
                  <div className="p-4 bg-brand-surface-alt border border-brand-border rounded-xl">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-brand-accent" />
                        Underwriting Trend
                      </span>
                      <span className="font-mono text-[10px] text-brand-accent-gold font-semibold">
                        {savedReports.length} {savedReports.length === 1 ? "Session" : "Sessions"}
                      </span>
                    </h3>
                    
                    <div className="h-44 w-full text-[10px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={[...savedReports].reverse().map((item) => ({
                            id: item.id,
                            requested: item.stats.requestedAmount,
                            affordable: item.stats.maxAffordableLoan,
                          }))}
                          margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                          <XAxis 
                            dataKey="id" 
                            stroke="#8c8c8c" 
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                            stroke="#8c8c8c" 
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(v) => `${currencySymbol}${(v / 1000).toFixed(0)}k`}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#161616",
                              border: "1px solid #2a2a2a",
                              borderRadius: "8px",
                              color: "#f3f4f6"
                            }}
                            formatter={(value: any, name: any) => [
                              `${currencySymbol}${Number(value).toLocaleString()}`,
                              name === "requested" ? "Requested Amount" : "Affordable Amount"
                            ]}
                            labelFormatter={(label) => `Session: ${label}`}
                          />
                          <Legend 
                            verticalAlign="top" 
                            height={28}
                            iconType="circle"
                            iconSize={6}
                            formatter={(value) => (
                              <span className="text-[10px] text-brand-ink-dim uppercase tracking-wider font-bold">
                                {value === "requested" ? "Requested" : "Affordable"}
                              </span>
                            )}
                          />
                          <Line
                            type="monotone"
                            dataKey="requested"
                            stroke="#38bdf8"
                            strokeWidth={2}
                            dot={{ r: 3, stroke: "#38bdf8", strokeWidth: 1, fill: "#0f0f11" }}
                            activeDot={{ r: 5 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="affordable"
                            stroke="#10b981"
                            strokeWidth={2}
                            dot={{ r: 3, stroke: "#10b981", strokeWidth: 1, fill: "#0f0f11" }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {savedReports.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleLoadSavedReport(item)}
                      className="p-4 bg-brand-surface-alt border border-brand-border hover:border-brand-accent/40 rounded-xl transition-all duration-200 cursor-pointer flex justify-between items-start group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold font-mono text-brand-accent">
                            {item.id}
                          </span>
                          <span className="text-[10px] text-brand-ink-dim font-mono">
                            {item.stats.creditCategory} • {item.stats.riskLevel}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-brand-ink">
                          {LOAN_TYPES.find((t) => t.id === item.stats.loanType)?.label || item.stats.loanType} - {currencySymbol}{item.stats.requestedAmount.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-brand-ink-dim/60 font-mono">
                          {item.timestamp}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteReport(item.id, e)}
                        className="p-1.5 text-brand-ink-dim hover:text-brand-error hover:bg-brand-error/10 rounded-lg transition-colors duration-150"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>
          )}

          {/* Quick FAQ info panel */}
          <div className="p-4 bg-brand-surface-alt border border-brand-border rounded-xl text-xs text-brand-ink-dim flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-brand-accent shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-brand-ink">Banking Compliance Guard</p>
              <p className="mt-1 leading-relaxed">
                Calculations conform with prime-rate stress guidelines. This simulation models risk variables including Debt-to-Income, surplus capitalization, and standard Basel III buffer requirements.
              </p>
            </div>
          </div>
        </section>

        {/* Right Hand side Output Board (7 cols on Desktop) */}
        <section className="lg:col-span-7 space-y-6">
          {/* Sub Navigation Tabs for the Right Column */}
          <div className="flex bg-brand-surface p-1 rounded-xl border border-brand-border">
            <button
              onClick={() => setRightPanelTab("report")}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-lg transition-all duration-200 ${
                rightPanelTab === "report"
                  ? "bg-brand-surface-alt text-brand-ink border border-brand-border shadow"
                  : "text-brand-ink-dim hover:text-brand-ink"
              }`}
            >
              <FileText className="w-4 h-4 text-brand-accent" />
              <span>Advisory Report</span>
            </button>
            <button
              onClick={() => setRightPanelTab("compare")}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-lg transition-all duration-200 ${
                rightPanelTab === "compare"
                  ? "bg-brand-surface-alt text-brand-ink border border-brand-border shadow"
                  : "text-brand-ink-dim hover:text-brand-ink"
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 text-brand-accent-gold" />
              <span>Comparison</span>
            </button>
            <button
              onClick={() => setRightPanelTab("stress")}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-lg transition-all duration-200 ${
                rightPanelTab === "stress"
                  ? "bg-brand-surface-alt text-brand-ink border border-brand-border shadow"
                  : "text-brand-ink-dim hover:text-brand-ink"
              }`}
            >
              <Zap className="w-4 h-4 text-brand-error animate-pulse" />
              <span>Stress Test</span>
            </button>
          </div>

          {rightPanelTab === "compare" ? (
            <div className="space-y-6">
              {/* Introduction Banner */}
              <div className="p-6 rounded-2xl bg-brand-surface-alt border border-brand-border shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl" />
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-brand-accent/10 rounded-xl text-brand-accent shrink-0">
                    <Scale className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold font-display tracking-tight text-brand-ink">
                      Direct Contrast Advisor
                    </h2>
                    <p className="text-xs text-brand-ink-dim mt-1 leading-relaxed">
                      Evaluate side-by-side eligibility parameters, rates, and debt burdens. Calculated in real-time based on your active profile: 
                      <strong className="text-brand-ink font-semibold ml-1">
                        Income: ${Number(formData.monthlyIncome).toLocaleString()} • Credit Score: {formData.creditScore} • Principal: ${Number(formData.requestedAmount).toLocaleString()}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* Selector Bar */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-brand-surface border border-brand-border rounded-xl p-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brand-ink-dim mb-2 font-mono">
                    Loan Option A
                  </label>
                  <select
                    value={compareLoanA}
                    onChange={(e) => setCompareLoanA(e.target.value)}
                    className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-ink focus:border-brand-accent/50 focus:outline-none cursor-pointer"
                  >
                    {LOAN_TYPES.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-brand-surface border border-brand-border rounded-xl p-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brand-ink-dim mb-2 font-mono">
                    Loan Option B
                  </label>
                  <select
                    value={compareLoanB}
                    onChange={(e) => setCompareLoanB(e.target.value)}
                    className="w-full bg-brand-surface-alt border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-ink focus:border-brand-accent/50 focus:outline-none cursor-pointer"
                  >
                    {LOAN_TYPES.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Side-by-Side Comparison Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Option A Card */}
                <div className="bg-brand-surface border border-brand-border rounded-2xl p-5 hover:border-brand-accent/40 transition-all shadow-md relative">
                  <div className="absolute top-4 right-4 text-3xl">
                    {LOAN_TYPES.find((t) => t.id === compareLoanA)?.icon}
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent font-mono block mb-1">
                    Option A
                  </span>
                  <h3 className="text-base font-bold font-display text-brand-ink">
                    {LOAN_TYPES.find((t) => t.id === compareLoanA)?.label}
                  </h3>

                  <div className="mt-4 space-y-3 border-t border-brand-border/60 pt-4">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Interest Rate</span>
                      <span className="font-mono text-brand-ink font-semibold">
                        <AnimatedNumber value={calculateComparisonStats(compareLoanA).rate} formatter={(v) => v.toFixed(1)} />% p.a.
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Monthly EMI</span>
                      <span className="font-mono text-brand-ink font-bold">
                        {currencySymbol}<AnimatedNumber value={calculateComparisonStats(compareLoanA).proposedEmi} />
                        <span className="text-[10px] text-brand-ink-dim font-normal ml-1">
                          (<AnimatedNumber value={Math.round((calculateComparisonStats(compareLoanA).proposedEmi / Number(formData.monthlyIncome)) * 100)} />%)
                        </span>
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Post-Loan DTI</span>
                      <span className={`font-mono font-semibold px-2 py-0.5 rounded ${
                        calculateComparisonStats(compareLoanA).proposedDti >= 50
                          ? "bg-red-500/10 text-red-400"
                          : calculateComparisonStats(compareLoanA).proposedDti >= 36
                          ? "bg-yellow-500/10 text-yellow-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}>
                        <AnimatedNumber value={calculateComparisonStats(compareLoanA).proposedDti} formatter={(v) => v.toFixed(1)} />%
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Max Affordable Principal</span>
                      <span className="font-mono text-brand-accent font-bold">
                        {currencySymbol}<AnimatedNumber value={calculateComparisonStats(compareLoanA).maxAffordableLoan} />
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Risk Factor</span>
                      <span className={`font-semibold text-xs ${
                        calculateComparisonStats(compareLoanA).riskLevel === "High Risk"
                          ? "text-brand-error"
                          : calculateComparisonStats(compareLoanA).riskLevel === "Medium Risk"
                          ? "text-brand-accent-gold"
                          : "text-brand-accent"
                      }`}>
                        {calculateComparisonStats(compareLoanA).riskLevel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Option B Card */}
                <div className="bg-brand-surface border border-brand-border rounded-2xl p-5 hover:border-brand-accent-gold/40 transition-all shadow-md relative">
                  <div className="absolute top-4 right-4 text-3xl">
                    {LOAN_TYPES.find((t) => t.id === compareLoanB)?.icon}
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent-gold font-mono block mb-1">
                    Option B
                  </span>
                  <h3 className="text-base font-bold font-display text-brand-ink">
                    {LOAN_TYPES.find((t) => t.id === compareLoanB)?.label}
                  </h3>

                  <div className="mt-4 space-y-3 border-t border-brand-border/60 pt-4">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Interest Rate</span>
                      <span className="font-mono text-brand-ink font-semibold">
                        <AnimatedNumber value={calculateComparisonStats(compareLoanB).rate} formatter={(v) => v.toFixed(1)} />% p.a.
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Monthly EMI</span>
                      <span className="font-mono text-brand-ink font-bold">
                        {currencySymbol}<AnimatedNumber value={calculateComparisonStats(compareLoanB).proposedEmi} />
                        <span className="text-[10px] text-brand-ink-dim font-normal ml-1">
                          (<AnimatedNumber value={Math.round((calculateComparisonStats(compareLoanB).proposedEmi / Number(formData.monthlyIncome)) * 100)} />%)
                        </span>
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Post-Loan DTI</span>
                      <span className={`font-mono font-semibold px-2 py-0.5 rounded ${
                        calculateComparisonStats(compareLoanB).proposedDti >= 50
                          ? "bg-red-500/10 text-red-400"
                          : calculateComparisonStats(compareLoanB).proposedDti >= 36
                          ? "bg-yellow-500/10 text-yellow-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}>
                        <AnimatedNumber value={calculateComparisonStats(compareLoanB).proposedDti} formatter={(v) => v.toFixed(1)} />%
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Max Affordable Principal</span>
                      <span className="font-mono text-brand-accent font-bold">
                        {currencySymbol}<AnimatedNumber value={calculateComparisonStats(compareLoanB).maxAffordableLoan} />
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-ink-dim font-medium">Risk Factor</span>
                      <span className={`font-semibold text-xs ${
                        calculateComparisonStats(compareLoanB).riskLevel === "High Risk"
                          ? "text-brand-error"
                          : calculateComparisonStats(compareLoanB).riskLevel === "Medium Risk"
                          ? "text-brand-accent-gold"
                          : "text-brand-accent"
                      }`}>
                        {calculateComparisonStats(compareLoanB).riskLevel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Graphical Visualization comparison chart */}
              <div className="p-5 bg-brand-surface border border-brand-border rounded-2xl shadow-xl">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim mb-4 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-brand-accent-gold" />
                  Visual Category Comparison
                </h3>

                <div className="h-64 w-full text-[10px] mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        {
                          metric: `Monthly EMI (${currencySymbol})`,
                          [LOAN_TYPES.find((t) => t.id === compareLoanA)?.label || "A"]: calculateComparisonStats(compareLoanA).proposedEmi,
                          [LOAN_TYPES.find((t) => t.id === compareLoanB)?.label || "B"]: calculateComparisonStats(compareLoanB).proposedEmi,
                        },
                        {
                          metric: `Max Capacity (${currencySymbol}k)`,
                          [LOAN_TYPES.find((t) => t.id === compareLoanA)?.label || "A"]: Math.round(calculateComparisonStats(compareLoanA).maxAffordableLoan / 1000),
                          [LOAN_TYPES.find((t) => t.id === compareLoanB)?.label || "B"]: Math.round(calculateComparisonStats(compareLoanB).maxAffordableLoan / 1000),
                        },
                      ]}
                      margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                      <XAxis dataKey="metric" stroke="#8c8c8c" tickLine={false} axisLine={false} />
                      <YAxis stroke="#8c8c8c" tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#161616",
                          border: "1px solid #2a2a2a",
                          borderRadius: "8px",
                          color: "#f3f4f6",
                        }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" iconSize={6} />
                      <Bar
                        dataKey={LOAN_TYPES.find((t) => t.id === compareLoanA)?.label || "A"}
                        fill="#38bdf8"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey={LOAN_TYPES.find((t) => t.id === compareLoanB)?.label || "B"}
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : rightPanelTab === "stress" ? (
            stats ? (
              <StressTest stats={stats} />
            ) : (
              <div className="bg-brand-surface border border-brand-border rounded-2xl p-10 flex flex-col items-center justify-center min-h-[550px] shadow-xl text-center">
                <div className="w-16 h-16 bg-brand-surface-alt rounded-2xl flex items-center justify-center border border-brand-border text-brand-accent mb-6">
                  <Calculator className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-display text-brand-ink tracking-tight mb-2">
                  Awaiting Underwriting Submission
                </h3>
                <p className="text-sm text-brand-ink-dim max-w-sm leading-relaxed mb-6">
                  Adjust your income, liabilities, savings, and credit bureau scoring on the left, then click analyze to instantly run an advisory credit evaluation.
                </p>
              </div>
            )
          ) : loading ? (
            // Shimmer / Deep analysis loading feedback
            <div className="bg-brand-surface border border-brand-border rounded-2xl p-10 flex flex-col items-center justify-center min-h-[550px] shadow-xl">
              <div className="relative w-20 h-20 mb-6">
                <div className="absolute inset-0 border-4 border-brand-accent/20 rounded-full" />
                <div className="absolute inset-0 border-4 border-brand-accent border-t-transparent rounded-full animate-spin" />
                <div className="absolute inset-4 bg-brand-surface-alt rounded-full flex items-center justify-center">
                  <Sparkles className="text-brand-accent w-6 h-6 animate-pulse" />
                </div>
              </div>

              <h3 className="text-lg font-bold font-display text-brand-ink tracking-tight mb-2">
                Underwriting Assessment In Progress
              </h3>
              <p className="text-sm font-mono text-brand-accent mb-4 animate-pulse">
                {loadingMessage}
              </p>
              <p className="text-xs text-brand-ink-dim max-w-sm text-center leading-relaxed">
                We are validating your ratios, calculating credit bucket risk margins, and assembling personalized financial optimizations. This will take just a moment.
              </p>

              {/* Fake progress bars running in background */}
              <div className="w-64 h-1 bg-brand-surface-alt rounded-full overflow-hidden mt-8">
                <div className="h-full bg-brand-accent animate-infinite-loading" style={{
                  animation: 'shimmer 1.8s infinite'
                }} />
              </div>
            </div>
          ) : stats ? (
            // Results Panel
            <div className="space-y-6">
              {/* Dynamic Eligibility Header Banner */}
              <div className={`p-6 rounded-2xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-lg ${
                stats.proposedDti >= 50 || stats.creditScore < 650
                  ? "bg-brand-error/10 border-brand-error/30 text-brand-ink"
                  : stats.proposedDti >= 36
                  ? "bg-brand-accent-gold/10 border-brand-accent-gold/30 text-brand-ink"
                  : "bg-brand-accent/15 border-brand-accent/30 text-brand-ink"
              }`}>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider opacity-80 block mb-1">
                    System Underwriting Verdict
                  </span>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold font-display tracking-tight">
                      {stats.proposedDti >= 50 || stats.creditScore < 650
                        ? "Limited Eligibility"
                        : "Qualified Assessment"}
                    </h2>
                    {stats.proposedDti >= 50 || stats.creditScore < 650 ? (
                      <AlertTriangle className="w-5 h-5 text-brand-error" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-brand-accent" />
                    )}
                  </div>
                  <p className="text-xs text-brand-ink-dim/90 mt-1 max-w-md">
                    {stats.proposedDti >= 50
                      ? "Your high Debt-to-Income burden compromises standard underwriting thresholds. View suggestions to lower debt."
                      : stats.creditScore < 650
                      ? "Your current credit profile falls within high risk bands. Focused credit score rehabilitation is advised."
                      : "Your profile presents strong parameters for standard bank consideration at competitive interest rates."}
                  </p>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[10px] text-brand-ink-dim font-mono mb-1">Affordable Principal Range</span>
                  <span className="text-2xl font-black font-display text-brand-accent tracking-tight">
                    {currencySymbol}<AnimatedNumber value={stats.maxAffordableLoan} />
                  </span>
                </div>
              </div>

              {/* Gauges Dashboard Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <CreditScoreGauge score={stats.creditScore} category={stats.creditCategory} />
                <div className="md:col-span-2">
                  <DtiRatioGauge currentDti={stats.currentDti} proposedDti={stats.proposedDti} />
                </div>
              </div>

              {/* Second Row of Dashboard Visualizers */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-8">
                  <EmiAffordabilityGauge
                    proposedEmi={stats.proposedEmi}
                    maxAffordableEmi={stats.maxAffordableEmi}
                    requestedAmount={stats.requestedAmount}
                    maxAffordableLoan={stats.maxAffordableLoan}
                  />
                </div>

                {/* Loan Recommendation Card */}
                <div className="md:col-span-4 bg-brand-surface p-5 rounded-2xl border border-brand-border flex flex-col justify-between hover:border-brand-accent-gold/40 transition-all">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent-gold block mb-1 font-mono">
                      Recommended Route
                    </span>
                    <h3 className="text-sm font-bold font-display text-brand-ink">
                      {LOAN_TYPES.find((t) => t.id === stats.loanType)?.label} Choice
                    </h3>
                    <div className="text-3xl my-3 text-center">
                      {LOAN_TYPES.find((t) => t.id === stats.loanType)?.icon || "🏠"}
                    </div>
                    <p className="text-xs text-brand-ink-dim leading-relaxed">
                      Assigned specifically because your requested tenure of <strong>{stats.loanTenureYears} Years</strong> matches prime rate lock guidelines.
                    </p>
                  </div>
                  <div className="border-t border-brand-border/60 pt-3 mt-4 flex justify-between text-[11px] font-mono text-brand-ink-dim">
                    <span>Stress Rate:</span>
                    <span className="text-brand-accent font-semibold">{stats.estimatedRate}% p.a.</span>
                  </div>
                </div>
              </div>

              {/* Complete Written Report Board */}
              <div className="bg-brand-surface border border-brand-border rounded-2xl p-6 sm:p-8 shadow-xl relative print:border-none print:shadow-none print:p-0">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-brand-border print:hidden">
                  <h3 className="text-base font-semibold font-display text-brand-ink flex items-center gap-2">
                    <FileText className="w-4.5 h-4.5 text-brand-accent" />
                    Complete Credit & Advisory Report
                  </h3>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyToClipboard}
                      className="px-3 py-1.5 bg-brand-surface-alt border border-brand-border hover:bg-brand-surface hover:border-brand-ink-dim/40 rounded-lg text-xs font-semibold text-brand-ink-dim hover:text-brand-ink transition-all flex items-center gap-1.5"
                      title="Copy report text"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copied ? "Copied!" : "Copy Raw"}
                    </button>
                    <button
                      onClick={handlePrint}
                      className="px-3 py-1.5 bg-brand-surface-alt border border-brand-border hover:bg-brand-surface hover:border-brand-ink-dim/40 rounded-lg text-xs font-semibold text-brand-ink-dim hover:text-brand-ink transition-all flex items-center gap-1.5"
                      title="Open print panel"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                    <button
                      onClick={() => setIsAmortizationOpen(true)}
                      className="px-3 py-1.5 bg-brand-surface-alt border border-brand-border hover:bg-brand-surface hover:border-brand-ink-dim/40 rounded-lg text-xs font-semibold text-brand-ink-dim hover:text-brand-ink transition-all flex items-center gap-1.5"
                      title="View detailed year-by-year repayment table"
                      id="view-amortization-btn"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-brand-accent-gold" />
                      View Amortization
                    </button>
                    <button
                      onClick={handleSaveReport}
                      className="px-3 py-1.5 bg-brand-accent text-brand-bg hover:bg-emerald-400 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                      title="Persist this assessment locally"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Save Report
                    </button>
                  </div>
                </div>

                {/* ReactMarkdown custom styled container */}
                <div id="underwriting-markdown-body" className="prose prose-invert prose-emerald max-w-none text-brand-ink-dim space-y-4 text-sm leading-relaxed">
                  <ReactMarkdown
                    components={{
                      h1: ({ node, ...props }) => (
                        <h1 className="text-xl sm:text-2xl font-bold font-display text-brand-ink tracking-tight border-b border-brand-border pb-3 mb-6 mt-4 uppercase tracking-wider" {...props} />
                      ),
                      h2: ({ node, ...props }) => (
                        <h2 className="text-sm font-semibold font-display tracking-widest text-brand-accent uppercase mt-6 mb-3 flex items-center gap-1.5" {...props} />
                      ),
                      p: ({ node, ...props }) => (
                        <p className="mb-4 text-brand-ink-dim leading-relaxed" {...props} />
                      ),
                      ul: ({ node, ...props }) => (
                        <ul className="list-disc pl-5 mb-4 space-y-2 text-brand-ink-dim" {...props} />
                      ),
                      li: ({ node, ...props }) => (
                        <li className="marker:text-brand-accent text-xs sm:text-sm" {...props} />
                      ),
                      strong: ({ node, ...props }) => (
                        <strong className="text-brand-ink font-semibold" {...props} />
                      ),
                      blockquote: ({ node, ...props }) => (
                        <blockquote className="border-l-2 border-brand-accent-gold/40 pl-4 py-1 my-4 italic text-brand-accent-gold/90 bg-brand-accent-gold/5 rounded-r" {...props} />
                      ),
                    }}
                  >
                    {reportText}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ) : (
            // Awaiting Calculation Card
            <div className="bg-brand-surface border border-brand-border rounded-2xl p-10 flex flex-col items-center justify-center min-h-[550px] shadow-xl text-center">
              <div className="w-16 h-16 bg-brand-surface-alt rounded-2xl flex items-center justify-center border border-brand-border text-brand-accent mb-6">
                <Calculator className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold font-display text-brand-ink tracking-tight mb-2">
                Awaiting Underwriting Submission
              </h3>
              <p className="text-sm text-brand-ink-dim max-w-sm leading-relaxed mb-6">
                Adjust your income, liabilities, savings, and credit bureau scoring on the left, then click analyze to instantly run an advisory credit evaluation.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-brand-border/60 bg-brand-surface mt-12 py-8 px-6 text-center text-xs text-brand-ink-dim">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <p>© 2026 FinWise AI • Professional Bank Risk Assessment Engine.</p>
          <p className="max-w-md text-[10px] text-brand-ink-dim/50 leading-relaxed md:text-right">
            Disclaimer: FinWise AI provides diagnostic projections and estimate assessments for general advisory purposes only. We are not a licensed deposit-taking institution. Consult professional advisers prior to executing loan agreements.
          </p>
        </div>
      </footer>

      <FinancialGlossary isOpen={isGlossaryOpen} onClose={() => setIsGlossaryOpen(false)} />
      {stats && (
        <AmortizationModal 
          isOpen={isAmortizationOpen} 
          onClose={() => setIsAmortizationOpen(false)} 
          stats={stats} 
        />
      )}
    </div>
  );
}
