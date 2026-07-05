import { useState } from "react";
import { AnalysisStats } from "../types";
import { useCurrency } from "../contexts/CurrencyContext";
import { 
  AlertTriangle, 
  CheckCircle, 
  TrendingDown, 
  Percent, 
  DollarSign, 
  Scale, 
  HelpCircle,
  TrendingUp,
  RotateCcw
} from "lucide-react";

interface StressTestProps {
  stats: AnalysisStats;
}

export function StressTest({ stats }: StressTestProps) {
  const { currencySymbol } = useCurrency();
  // Local state for stress parameters
  const [incomeDrop, setIncomeDrop] = useState<number>(0);
  const [rateHike, setRateHike] = useState<number>(0);

  // Constants / Baseline values
  const baseIncome = stats.monthlyIncome;
  const baseRate = stats.estimatedRate;
  const baseEmi = stats.proposedEmi;
  const existingEmi = stats.existingEmi;
  const requestedAmount = stats.requestedAmount;
  const tenureYears = stats.loanTenureYears;

  // Stressed calculations
  const stressedIncome = Math.max(100, baseIncome * (1 - incomeDrop / 100));
  const stressedRate = Math.max(0.1, baseRate + rateHike);

  // Amortization calculation for stressed EMI
  const r = (stressedRate / 100) / 12;
  const n = tenureYears * 12;
  let stressedEmi = 0;
  if (requestedAmount > 0) {
    if (r > 0) {
      stressedEmi = (requestedAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    } else {
      stressedEmi = requestedAmount / n;
    }
  }
  const calculatedStressedEmi = Math.round(stressedEmi);

  // DTI Ratios
  const baseDti = stats.proposedDti;
  const stressedDti = Math.round(((existingEmi + calculatedStressedEmi) / stressedIncome) * 1000) / 10;
  const stressedCurrentDti = Math.round((existingEmi / stressedIncome) * 1000) / 10;

  // Resilience Assessment & Details
  let resilienceLevel: "Resilient" | "Stretched" | "Vulnerable" | "Critical" = "Resilient";
  let alertBg = "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
  let alertIcon = <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />;
  let resilienceMessage = "";

  if (stressedDti >= 55) {
    resilienceLevel = "Critical";
    alertBg = "bg-red-500/10 border-red-500/30 text-red-400";
    alertIcon = <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />;
    resilienceMessage = `Extreme risk. Under this macro stress scenario, your total debt obligations consume ${stressedDti}% of your monthly income. This severely breaches bank underwriting compliance thresholds (>50% DTI is considered default-imminent). Lenders would immediately freeze your eligibility. Action recommended: defer major borrowing, aggressively clear existing liabilities, or scale down requested principal.`;
  } else if (stressedDti >= 42) {
    resilienceLevel = "Vulnerable";
    alertBg = "bg-orange-500/10 border-orange-500/20 text-orange-400";
    alertIcon = <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />;
    resilienceMessage = `High risk profile. Compounding shocks push your DTI ratio to ${stressedDti}%, exceeding safe debt servicing buffers. You are left with very narrow cash flow margins to service basic living expenditures. Underwriting standards would require substantial security, co-signers, or premium pricing adjustments.`;
  } else if (stressedDti >= 36) {
    resilienceLevel = "Stretched";
    alertBg = "bg-yellow-500/10 border-yellow-500/20 text-yellow-400";
    alertIcon = <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />;
    resilienceMessage = `Moderate risk. Your financial obligations are absorbing ${stressedDti}% of your earnings, slightly exceeding the gold standard threshold (36% DTI). While still technically qualified under select flexible underwriting guidelines, you have a constrained savings cushion. Consider lengthening tenure or trimming secondary spending.`;
  } else {
    resilienceLevel = "Resilient";
    alertBg = "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
    alertIcon = <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />;
    resilienceMessage = `Excellent safety margins. Your loan profile remains robust even with active stress shocks. Stressed DTI stands at a healthy ${stressedDti}%, ensuring robust cash reserves and minimal default risk under macro stress events.`;
  }

  // Pre-configured macroeconomic stress scenarios
  const applyPreset = (drop: number, hike: number) => {
    setIncomeDrop(drop);
    setRateHike(hike);
  };

  const emiDifference = calculatedStressedEmi - baseEmi;
  const incomeDifference = baseIncome - stressedIncome;

  return (
    <div className="space-y-6" id="stress-test-container">
      {/* Introduction Banner */}
      <div className="p-6 rounded-2xl bg-brand-surface-alt border border-brand-border shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-error/5 rounded-full blur-3xl" />
        <div className="flex items-start gap-4">
          <div className="p-3 bg-brand-error/10 rounded-xl text-brand-error shrink-0">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold font-display tracking-tight text-brand-ink">
              Macro Stress Simulator
            </h2>
            <p className="text-xs text-brand-ink-dim mt-1 leading-relaxed">
              Stress test your financial profile against adverse macroeconomic shocks. Simulate variable interest rate resets and income disruptions to assess your real-time risk profile and underwriting elasticity.
            </p>
          </div>
        </div>
      </div>

      {/* Preset Scenarios Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => applyPreset(0, 0)}
          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition-all duration-200 ${
            incomeDrop === 0 && rateHike === 0
              ? "bg-brand-surface border-brand-accent text-brand-accent shadow"
              : "bg-brand-surface-alt border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink"
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-wider opacity-60">Base case</div>
          <div className="mt-0.5 truncate">0% Drop / +0% Hike</div>
        </button>

        <button
          onClick={() => applyPreset(15, 1.5)}
          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition-all duration-200 ${
            incomeDrop === 15 && rateHike === 1.5
              ? "bg-brand-surface border-brand-accent-gold text-brand-accent-gold shadow"
              : "bg-brand-surface-alt border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink"
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-wider opacity-60">Mild Downturn</div>
          <div className="mt-0.5 truncate">15% Drop / +1.5% Hike</div>
        </button>

        <button
          onClick={() => applyPreset(30, 3.0)}
          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition-all duration-200 ${
            incomeDrop === 30 && rateHike === 3.0
              ? "bg-brand-surface border-orange-500 text-orange-400 shadow"
              : "bg-brand-surface-alt border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink"
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-wider opacity-60">Severe Shock</div>
          <div className="mt-0.5 truncate">30% Drop / +3.0% Hike</div>
        </button>

        <button
          onClick={() => applyPreset(50, 5.0)}
          className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition-all duration-200 ${
            incomeDrop === 50 && rateHike === 5.0
              ? "bg-brand-surface border-brand-error text-brand-error shadow"
              : "bg-brand-surface-alt border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink"
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-wider opacity-60">Extreme Crisis</div>
          <div className="mt-0.5 truncate">50% Drop / +5.0% Hike</div>
        </button>
      </div>

      {/* Main Interactive Slider Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-brand-surface border border-brand-border rounded-2xl p-6">
        {/* Income Drop Slider */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim flex items-center gap-1.5 font-mono">
              <TrendingDown className="w-3.5 h-3.5 text-brand-error" />
              Monthly Income Drop
            </span>
            <span className="text-sm font-bold font-mono text-brand-error bg-brand-error/10 border border-brand-error/20 px-2.5 py-0.5 rounded-lg">
              {incomeDrop}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="50"
            step="5"
            value={incomeDrop}
            onChange={(e) => setIncomeDrop(Number(e.target.value))}
            className="w-full h-1.5 bg-brand-surface-alt border border-brand-border rounded-lg appearance-none cursor-pointer accent-brand-error"
          />
          <div className="flex justify-between text-[10px] text-brand-ink-dim font-mono">
            <span>0% (Stable)</span>
            <span>25% (Stretched)</span>
            <span>50% (Severe Loss)</span>
          </div>
        </div>

        {/* Interest Rate Hike Slider */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim flex items-center gap-1.5 font-mono">
              <TrendingUp className="w-3.5 h-3.5 text-brand-accent-gold" />
              Interest Rate Shock
            </span>
            <span className="text-sm font-bold font-mono text-brand-accent-gold bg-brand-accent-gold/10 border border-brand-accent-gold/20 px-2.5 py-0.5 rounded-lg">
              +{rateHike.toFixed(1)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="5"
            step="0.25"
            value={rateHike}
            onChange={(e) => setRateHike(Number(e.target.value))}
            className="w-full h-1.5 bg-brand-surface-alt border border-brand-border rounded-lg appearance-none cursor-pointer accent-brand-accent-gold"
          />
          <div className="flex justify-between text-[10px] text-brand-ink-dim font-mono">
            <span>+0% (Current)</span>
            <span>+2.5% (Fed Hike)</span>
            <span>+5% (Severe Reset)</span>
          </div>
        </div>
      </div>

      {/* Side by Side Diagnostic Comparison Table/Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Baseline Scenario */}
        <div className="bg-brand-surface border border-brand-border/60 rounded-2xl p-5 relative overflow-hidden">
          <span className="absolute top-4 right-4 text-[10px] font-bold uppercase font-mono tracking-widest text-brand-accent/50 bg-brand-accent/5 px-2 py-0.5 rounded border border-brand-accent/10">
            Baseline (Active)
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim font-mono mb-4">
            Underwriting Baseline
          </h3>
          
          <div className="space-y-3.5">
            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Monthly Income</span>
              <span className="text-sm font-bold font-mono text-brand-ink">
                {currencySymbol}{Math.round(baseIncome).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Advisory Interest Rate</span>
              <span className="text-sm font-bold font-mono text-brand-ink">
                {baseRate.toFixed(2)}% p.a.
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Proposed Monthly EMI</span>
              <span className="text-sm font-bold font-mono text-brand-ink">
                {currencySymbol}{Math.round(baseEmi).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-xs text-brand-ink-dim">Total Debt-to-Income (DTI)</span>
              <span className={`text-sm font-bold font-mono px-2 py-0.5 rounded ${
                baseDti >= 50
                  ? "bg-brand-error/10 text-brand-error"
                  : baseDti >= 36
                  ? "bg-brand-accent-gold/10 text-brand-accent-gold"
                  : "bg-brand-accent/15 text-brand-accent"
              }`}>
                {baseDti}%
              </span>
            </div>
          </div>
        </div>

        {/* Stressed Scenario */}
        <div className={`bg-brand-surface border rounded-2xl p-5 relative overflow-hidden transition-all duration-300 ${
          resilienceLevel === "Critical" 
            ? "border-brand-error shadow-lg shadow-brand-error/5" 
            : resilienceLevel === "Vulnerable" 
            ? "border-orange-500 shadow-lg shadow-orange-500/5" 
            : resilienceLevel === "Stretched" 
            ? "border-brand-accent-gold" 
            : "border-brand-accent"
        }`}>
          <span className={`absolute top-4 right-4 text-[10px] font-bold uppercase font-mono tracking-widest px-2 py-0.5 rounded border ${
            resilienceLevel === "Critical" 
              ? "text-brand-error bg-brand-error/10 border-brand-error/20 animate-pulse" 
              : resilienceLevel === "Vulnerable" 
              ? "text-orange-400 bg-orange-500/10 border-orange-500/20" 
              : resilienceLevel === "Stretched" 
              ? "text-brand-accent-gold bg-brand-accent-gold/10 border-brand-accent-gold/20" 
              : "text-brand-accent bg-brand-accent/10 border-brand-accent/20"
          }`}>
            Stressed Shock
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim font-mono mb-4">
            Stressed Projections
          </h3>
          
          <div className="space-y-3.5">
            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Monthly Income</span>
              <span className="text-sm font-bold font-mono text-brand-ink flex items-center gap-1.5">
                {currencySymbol}{Math.round(stressedIncome).toLocaleString()}
                {incomeDrop > 0 && (
                  <span className="text-[10px] font-bold text-brand-error font-mono">
                    (-{currencySymbol}{Math.round(incomeDifference).toLocaleString()})
                  </span>
                )}
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Advisory Interest Rate</span>
              <span className="text-sm font-bold font-mono text-brand-ink flex items-center gap-1.5">
                {stressedRate.toFixed(2)}% p.a.
                {rateHike > 0 && (
                  <span className="text-[10px] font-bold text-brand-accent-gold font-mono">
                    (+{rateHike.toFixed(2)}%)
                  </span>
                )}
              </span>
            </div>

            <div className="flex justify-between items-center border-b border-brand-border/40 pb-2.5">
              <span className="text-xs text-brand-ink-dim">Proposed Monthly EMI</span>
              <span className="text-sm font-bold font-mono text-brand-ink flex items-center gap-1.5">
                {currencySymbol}{calculatedStressedEmi.toLocaleString()}
                {emiDifference > 0 && (
                  <span className="text-[10px] font-bold text-brand-error font-mono">
                    (+{currencySymbol}{emiDifference.toLocaleString()})
                  </span>
                )}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-xs text-brand-ink-dim">Total Debt-to-Income (DTI)</span>
              <span className={`text-sm font-bold font-mono px-2 py-0.5 rounded ${
                stressedDti >= 50
                  ? "bg-brand-error/20 text-brand-error border border-brand-error/30"
                  : stressedDti >= 42
                  ? "bg-orange-500/25 text-orange-400 border border-orange-500/30"
                  : stressedDti >= 36
                  ? "bg-brand-accent-gold/25 text-brand-accent-gold border border-brand-accent-gold/30"
                  : "bg-brand-accent/20 text-brand-accent border border-brand-accent/30"
              }`}>
                {stressedDti}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Debt-to-Income Comparison Meter */}
      <div className="bg-brand-surface border border-brand-border rounded-2xl p-6">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim mb-4 flex items-center gap-2">
          <Scale className="w-4 h-4 text-brand-accent" />
          Debt Servicing Burden Visualized
        </h3>

        <div className="space-y-5">
          {/* Baseline Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-brand-ink-dim">Baseline Scenario DTI</span>
              <span className="font-mono text-brand-ink font-semibold">{baseDti}%</span>
            </div>
            <div className="w-full h-3 bg-brand-surface-alt border border-brand-border rounded-full overflow-hidden relative">
              {/* Threshold indicator marks */}
              <div className="absolute left-[36%] top-0 bottom-0 w-[1px] bg-brand-border-alt z-10" title="Ideal Limit: 36%" />
              <div className="absolute left-[50%] top-0 bottom-0 w-[1px] bg-brand-error/40 z-10" title="Dangerous Limit: 50%" />
              <div 
                className="h-full bg-gradient-to-r from-brand-accent/70 to-brand-accent rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, baseDti)}%` }}
              />
            </div>
          </div>

          {/* Stressed Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-brand-ink-dim">Macro Stressed Scenario DTI</span>
              <span className="font-mono text-brand-ink font-semibold">{stressedDti}%</span>
            </div>
            <div className="w-full h-3 bg-brand-surface-alt border border-brand-border rounded-full overflow-hidden relative">
              {/* Threshold indicator marks */}
              <div className="absolute left-[36%] top-0 bottom-0 w-[1px] bg-brand-border-alt z-10 pointer-events-none" title="Ideal Limit: 36%" />
              <div className="absolute left-[50%] top-0 bottom-0 w-[1px] bg-brand-error/40 z-10 pointer-events-none" title="Dangerous Limit: 50%" />
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  stressedDti >= 50
                    ? "bg-gradient-to-r from-red-600 to-brand-error"
                    : stressedDti >= 42
                    ? "bg-gradient-to-r from-orange-500 to-orange-400"
                    : stressedDti >= 36
                    ? "bg-gradient-to-r from-brand-accent-gold/80 to-brand-accent-gold"
                    : "bg-gradient-to-r from-brand-accent/70 to-brand-accent"
                }`}
                style={{ width: `${Math.min(100, stressedDti)}%` }}
              />
            </div>
          </div>

          {/* Scale Labels */}
          <div className="flex justify-between text-[10px] text-brand-ink-dim font-mono pt-1">
            <span className="text-emerald-400">0% (Ideal)</span>
            <span className="text-yellow-400 text-center">36% (Safe Buffer Limit)</span>
            <span className="text-brand-error text-right">50%+ (Over-leveraged / Default)</span>
          </div>
        </div>
      </div>

      {/* Resilience Advisory Alert Box */}
      <div className={`p-5 rounded-2xl border flex gap-4 shadow-md ${alertBg}`}>
        {alertIcon}
        <div className="space-y-1">
          <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
            Simulated Underwriting Assessment: {resilienceLevel}
          </h4>
          <p className="text-xs leading-relaxed text-brand-ink-dim/95">
            {resilienceMessage}
          </p>
        </div>
      </div>
    </div>
  );
}
