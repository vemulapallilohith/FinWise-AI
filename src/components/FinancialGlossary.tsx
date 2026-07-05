import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Search, 
  BookOpen, 
  Calculator, 
  HelpCircle, 
  TrendingUp, 
  Percent, 
  Scale, 
  ShieldAlert, 
  ChevronRight,
  BookMarked
} from "lucide-react";

interface GlossaryTerm {
  term: string;
  definition: string;
  formula?: string;
  example?: string;
  category: "metrics" | "debt" | "risk" | "general";
  importance: "High" | "Medium" | "Low";
}

const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: "Amortization",
    definition: "The process of spreading out a loan into a series of equal, periodic payments over time. Each payment is divided into paying off both the principal (the loan amount) and the interest (the cost of borrowing). In the early years of a loan, payments go mostly toward interest, while in later years, they go mostly toward principal.",
    formula: "PMT = P * [ r(1+r)^n ] / [ (1+r)^n - 1 ]",
    example: "For a $300,000 home loan at 6% interest for 30 years, your fixed monthly payment would be $1,798.65. In Month 1, $1,500 goes to interest and only $298.65 reduces the principal. By year 25, most of the $1,798.65 goes directly to reducing your principal.",
    category: "metrics",
    importance: "High"
  },
  {
    term: "Debt-to-Income (DTI) Ratio",
    definition: "A personal finance measure that compares an individual's monthly debt payments to their gross monthly income. Underwriters use DTI to measure a borrower's ability to manage monthly payments and service new debt safely. It is divided into Front-End DTI (housing costs only) and Back-End DTI (all monthly obligations).",
    formula: "DTI = (Total Monthly Debt Obligations / Gross Monthly Income) * 100",
    example: "If your gross income is $6,000/month, and you pay $1,500/month for a mortgage plus $300/month for car loans, your DTI is ($1,800 / $6,000) * 100 = 30%. Lenders generally prefer a back-end DTI of 36% or less, with 43% being the absolute traditional limit for qualified mortgages.",
    category: "debt",
    importance: "High"
  },
  {
    term: "Principal",
    definition: "The original sum of money lent or invested on which interest is paid. As you make monthly amortized payments, the outstanding principal decreases, which in turn reduces the portion of subsequent payments that go toward interest.",
    example: "If you take out a car loan for $20,000, the initial principal is $20,000. If you pay off $5,000 of that loan, your remaining principal balance is $15,000.",
    category: "metrics",
    importance: "High"
  },
  {
    term: "Equated Monthly Installment (EMI)",
    definition: "A fixed payment amount made by a borrower to a lender at a specified date each calendar month. EMIs are applied to both interest and principal each month, so that over a specified number of years, the loan is paid off in full.",
    formula: "EMI = [ P * r * (1+r)^n ] / [ (1+r)^n - 1 ]",
    example: "A personal loan of $10,000 for 3 years at an 8% annual interest rate results in an EMI of $313.36 per month.",
    category: "metrics",
    importance: "High"
  },
  {
    term: "Credit Score",
    definition: "A numerical expression based on a level analysis of a person's credit files, representing the creditworthiness of an individual. Lenders use credit scores to evaluate the potential risk posed by lending money, which directly influences the interest rate and approval conditions offered.",
    example: "Scores typically range from 300 to 850. A score of 740+ is deemed 'Excellent' and qualifies for prime rates. Scores below 620 are 'Subprime' and represent elevated underwriting risk, triggering premium interest margins or outright rejection.",
    category: "risk",
    importance: "High"
  },
  {
    term: "Loan-to-Value (LTV) Ratio",
    definition: "A financial term used by lenders to express the ratio of a loan to the value of an asset purchased. It represents the lender's exposure to collateral risk. If the LTV is high, the buyer has put down less equity, raising default risks.",
    formula: "LTV = (Loan Amount / Appraised Value of Asset) * 100",
    example: "If you buy a home appraised at $400,000 and make a down payment of $80,000, your loan amount is $320,000. Your LTV is ($320,000 / $400,000) * 100 = 80%. Lenders typically require Private Mortgage Insurance (PMI) if LTV exceeds 80%.",
    category: "metrics",
    importance: "Medium"
  },
  {
    term: "Underwriting",
    definition: "The detailed process through which an institution assesses credit risk before agreeing to provide financing. An underwriter reviews your income, assets, employment history, liabilities, and credit score to verify that you meet the bank's strict risk guidelines.",
    example: "In this application, the AI acts as an advisory underwriting assistant, checking whether your profile matches compliance benchmarks (like DTI caps, credit score bands, and net savings reserves).",
    category: "risk",
    importance: "High"
  },
  {
    term: "Stress Testing",
    definition: "A simulation technique used to determine the resilience of a financial profile or portfolio against severe macroeconomic shocks. It tests how changes in interest rates, unemployment, or income disruptions would affect your debt serviceability.",
    example: "In the Macro Stress Simulator tab, a +3% interest rate hike is modeled to check if your DTI rises to unsafe levels, indicating low resilience in a real-world financial crisis.",
    category: "risk",
    importance: "Medium"
  },
  {
    term: "Gross Income vs. Net Income",
    definition: "Gross Income is the total amount of money earned before any tax deductions or living expenses. Net Income (or take-home pay) is the residual amount left after taxes, social security, and health insurance. Underwriters calculate DTI based on Gross Income, but check net savings buffers based on actual Net Income.",
    example: "If your base salary is $100,000 per year, your Gross Monthly Income is $8,333. After taxes, your actual Net take-home pay might be $6,100.",
    category: "debt",
    importance: "Medium"
  },
  {
    term: "Tenure",
    definition: "The specified duration or life of a loan agreement, usually expressed in months or years, over which the borrower agrees to repay the credit. A longer tenure lowers your monthly payment but increases the cumulative interest paid over the life of the loan.",
    example: "A 30-year home mortgage has a tenure of 360 months. Shortening the tenure to 15 years increases the monthly payment significantly but saves tens of thousands in lifetime interest charges.",
    category: "metrics",
    importance: "Medium"
  },
  {
    term: "Existing EMIs (Debt Obligations)",
    definition: "Pre-existing monthly credit obligations that you are legally bound to service. These include car loans, student loans, minimum credit card payments, or existing mortgages. These are directly added to any proposed loan payment to compute your comprehensive DTI.",
    example: "If you pay $300/month for a car lease and $150/month for a student loan, your existing EMIs total $450/month. This directly reduces the maximum home mortgage payment you can safely afford.",
    category: "debt",
    importance: "High"
  },
  {
    term: "Savings Reserves (Liquid Buffer)",
    definition: "The amount of immediately accessible cash or cash equivalents (savings accounts, money market funds) a borrower holds. Lenders assess this as a 'post-closing reserve' to ensure you can survive sudden employment termination or financial shocks without immediate default.",
    example: "If your monthly debt is $2,000 and you have $12,000 in savings, you have a 6-month liquid buffer. Lenders consider a 3-to-6 month buffer highly favorable for approval.",
    category: "general",
    importance: "Medium"
  }
];

interface FinancialGlossaryProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FinancialGlossary({ isOpen, onClose }: FinancialGlossaryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "metrics" | "debt" | "risk" | "general">("all");
  const [selectedTerm, setSelectedTerm] = useState<GlossaryTerm | null>(GLOSSARY_TERMS[0]);

  // Filter terms based on query and category
  const filteredTerms = GLOSSARY_TERMS.filter((t) => {
    const matchesSearch = t.term.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.definition.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end overflow-hidden" id="financial-glossary-modal">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-bg/80 backdrop-blur-sm cursor-pointer"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="relative w-full max-w-2xl h-full bg-brand-surface border-l border-brand-border shadow-2xl flex flex-col z-10"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-brand-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-brand-accent/10 rounded-xl text-brand-accent">
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold font-display text-brand-ink">
                    Financial Underwriting Glossary
                  </h2>
                  <p className="text-xs text-brand-ink-dim">
                    Master key banking terms and underwriting criteria
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-brand-surface-alt border border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Categories Bar */}
            <div className="p-4 border-b border-brand-border bg-brand-surface-alt space-y-3">
              {/* Search input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-brand-ink-dim" />
                <input
                  type="text"
                  placeholder="Search terminology, metrics, or formulas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-brand-surface text-sm pl-10 pr-4 py-2.5 rounded-xl border border-brand-border focus:border-brand-accent focus:outline-none transition-all placeholder:text-brand-ink-dim/50"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3.5 top-3 text-xs font-mono text-brand-ink-dim hover:text-brand-ink"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Category selector pills */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(["all", "metrics", "debt", "risk", "general"] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      // Auto-select first in new category if terms are available
                      const matching = GLOSSARY_TERMS.filter(t => cat === "all" || t.category === cat);
                      if (matching.length > 0) {
                        setSelectedTerm(matching[0]);
                      }
                    }}
                    className={`text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 rounded-lg transition-all duration-200 border ${
                      selectedCategory === cat
                        ? "bg-brand-accent text-brand-bg border-brand-accent font-semibold"
                        : "bg-brand-surface hover:bg-brand-surface border-brand-border text-brand-ink-dim hover:text-brand-ink"
                    }`}
                  >
                    {cat === "all" ? "Show All" : cat === "metrics" ? "Loan Metrics" : cat === "debt" ? "Debt & Income" : cat === "risk" ? "Risk & Compliance" : "General"}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Interactive Split Panel */}
            <div className="flex-1 flex overflow-hidden min-h-0">
              {/* Term list (Left Panel) */}
              <div className="w-2/5 border-r border-brand-border overflow-y-auto divide-y divide-brand-border/40">
                {filteredTerms.length > 0 ? (
                  filteredTerms.map((t) => (
                    <button
                      key={t.term}
                      onClick={() => setSelectedTerm(t)}
                      className={`w-full text-left p-4 transition-all hover:bg-brand-surface-alt flex flex-col gap-1.5 ${
                        selectedTerm?.term === t.term ? "bg-brand-surface-alt border-l-2 border-brand-accent" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-brand-ink font-display line-clamp-1 leading-snug">
                          {t.term}
                        </span>
                        <span className={`text-[8px] font-mono font-bold uppercase px-1 rounded ${
                          t.importance === "High" ? "bg-brand-error/10 text-brand-error" : "bg-brand-accent-gold/10 text-brand-accent-gold"
                        }`}>
                          {t.importance}
                        </span>
                      </div>
                      <p className="text-[10px] text-brand-ink-dim line-clamp-2 leading-relaxed">
                        {t.definition}
                      </p>
                    </button>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-brand-ink-dim">
                    No results found matching your search query.
                  </div>
                )}
              </div>

              {/* Term details (Right Panel) */}
              <div className="w-3/5 p-6 overflow-y-auto bg-brand-surface-alt/30 space-y-5">
                {selectedTerm ? (
                  <div className="space-y-5">
                    {/* Header */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[9px] font-mono uppercase font-bold text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded border border-brand-accent/10">
                          {selectedTerm.category === "metrics" ? "Loan Metric" : selectedTerm.category === "debt" ? "Debt Serviceability" : selectedTerm.category === "risk" ? "Risk Assessment" : "General Banking"}
                        </span>
                        <span className="text-[9px] font-mono text-brand-ink-dim">
                          Priority Score: {selectedTerm.importance}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold font-display text-brand-ink tracking-tight">
                        {selectedTerm.term}
                      </h3>
                    </div>

                    {/* Detailed Explanation */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-brand-ink-dim font-mono">
                        Detailed Explanation
                      </h4>
                      <p className="text-xs leading-relaxed text-brand-ink font-normal bg-brand-surface border border-brand-border/60 p-4 rounded-xl shadow-sm">
                        {selectedTerm.definition}
                      </p>
                    </div>

                    {/* Mathematical Formula (If applicable) */}
                    {selectedTerm.formula && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-brand-ink-dim font-mono">
                          Underwriting Equation
                        </h4>
                        <div className="p-3.5 bg-brand-bg text-brand-ink rounded-xl font-mono text-xs border border-brand-border overflow-x-auto text-center font-medium shadow-inner">
                          {selectedTerm.formula}
                        </div>
                      </div>
                    )}

                    {/* Concrete Industry Example */}
                    {selectedTerm.example && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-brand-ink-dim font-mono">
                          Real-World Case Study
                        </h4>
                        <div className="p-4 bg-brand-accent/5 border border-brand-accent/10 text-brand-ink-dim rounded-xl text-xs leading-relaxed">
                          {selectedTerm.example}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-brand-ink-dim gap-3">
                    <BookOpen className="w-8 h-8 text-brand-border-alt" />
                    <p className="text-xs">Select a term on the left to inspect its parameters, formulas, and case examples.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer with rapid tip */}
            <div className="p-4 border-t border-brand-border bg-brand-surface flex items-center justify-between text-[10px] text-brand-ink-dim font-mono">
              <span className="flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-brand-accent" />
                Underwriting compliance threshold: DTI &lt; 36% is golden.
              </span>
              <span>v1.2 (Interactive)</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
