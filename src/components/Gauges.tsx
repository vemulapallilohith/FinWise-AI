import React from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { useCurrency } from "../contexts/CurrencyContext";


interface CreditScoreGaugeProps {
  score: number;
  category: "Excellent" | "Good" | "Fair" | "Poor";
}

export const CreditScoreGauge: React.FC<CreditScoreGaugeProps> = ({ score, category }) => {
  const minScore = 300;
  const maxScore = 850;
  const clampedScore = Math.max(minScore, Math.min(maxScore, score));
  const percentage = (clampedScore - minScore) / (maxScore - minScore);
  
  // Sophisticated dark color configuration
  let colorClass = "stroke-brand-error";
  let bgTextClass = "text-brand-error bg-brand-error/10 border-brand-error/30";
  if (category === "Excellent") {
    colorClass = "stroke-brand-accent";
    bgTextClass = "text-brand-accent bg-brand-accent/10 border-brand-accent/30";
  } else if (category === "Good") {
    colorClass = "stroke-brand-accent";
    bgTextClass = "text-teal-400 bg-teal-400/10 border-teal-400/30";
  } else if (category === "Fair") {
    colorClass = "stroke-brand-accent-gold";
    bgTextClass = "text-brand-accent-gold bg-brand-accent-gold/10 border-brand-accent-gold/30";
  }

  const radius = 40;
  const strokeWidth = 8;
  const circumference = Math.PI * radius; 
  const strokeDashoffset = circumference * (1 - percentage);

  return (
    <div id="credit-score-gauge" className="flex flex-col items-center justify-center p-6 bg-brand-surface rounded-2xl border border-brand-border transition-all duration-300 hover:border-brand-accent/30">
      <h3 className="text-xs font-semibold text-brand-ink-dim tracking-wider font-display uppercase mb-4">
        Credit Rating
      </h3>
      
      <div className="relative w-40 h-24 flex items-center justify-center overflow-hidden">
        <svg className="absolute top-0 left-0 w-full h-full transform -rotate-180" viewBox="0 0 100 60">
          {/* Background Track */}
          <path
            d="M 10 50 A 40 40 0 0 1 90 50"
            fill="none"
            className="stroke-brand-border"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Colored Active Arc */}
          <path
            d="M 10 50 A 40 40 0 0 1 90 50"
            fill="none"
            className={`${colorClass} transition-all duration-1000 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        {/* Value Text Overlay */}
        <div className="absolute bottom-1 flex flex-col items-center">
          <span className="text-3xl font-bold font-display tracking-tight text-brand-ink">
            <AnimatedNumber value={score} />
          </span>
          <span className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 mt-1 rounded-full border ${bgTextClass}`}>
            {category}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 w-full mt-4 text-[10px] text-center text-brand-ink-dim font-mono">
        <div>
          <span className="block text-brand-error font-semibold">&lt;650</span>
          <span>Poor</span>
        </div>
        <div>
          <span className="block text-brand-accent-gold font-semibold">650-699</span>
          <span>Fair</span>
        </div>
        <div>
          <span className="block text-teal-400 font-semibold">700-749</span>
          <span>Good</span>
        </div>
        <div>
          <span className="block text-brand-accent font-semibold">750+</span>
          <span>Excellent</span>
        </div>
      </div>
    </div>
  );
};

interface DtiRatioGaugeProps {
  currentDti: number;
  proposedDti: number;
}

export const DtiRatioGauge: React.FC<DtiRatioGaugeProps> = ({ currentDti, proposedDti }) => {
  const maxScale = 80;
  const currentPercent = (Math.min(maxScale, currentDti) / maxScale) * 100;
  const proposedPercent = (Math.min(maxScale, proposedDti) / maxScale) * 100;

  let statusText = "Healthy";
  let statusColor = "text-brand-accent bg-brand-accent/10 border-brand-accent/30";
  if (proposedDti >= 50) {
    statusText = "Critical Burden";
    statusColor = "text-brand-error bg-brand-error/10 border-brand-error/30";
  } else if (proposedDti >= 36) {
    statusText = "Moderate Burden";
    statusColor = "text-brand-accent-gold bg-brand-accent-gold/10 border-brand-accent-gold/30";
  }

  return (
    <div id="dti-ratio-gauge" className="flex flex-col p-6 bg-brand-surface rounded-2xl border border-brand-border transition-all duration-300 hover:border-brand-accent/30">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xs font-semibold text-brand-ink-dim tracking-wider font-display uppercase">
            Debt-to-Income (DTI)
          </h3>
          <p className="text-[11px] text-brand-ink-dim/70 mt-0.5">Healthy threshold is &lt; 36%</p>
        </div>
        <span className={`text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full border ${statusColor}`}>
          {statusText}
        </span>
      </div>

      <div className="space-y-4 my-2">
        {/* Current DTI Bar */}
        <div>
          <div className="flex justify-between text-xs font-medium text-brand-ink-dim mb-1">
            <span>Existing DTI Burden</span>
            <span className="font-mono text-brand-ink">
              <AnimatedNumber value={currentDti} formatter={(v) => v.toFixed(1)} />%
            </span>
          </div>
          <div className="h-2.5 w-full bg-brand-surface-alt rounded-full overflow-hidden relative">
            <div
              className="h-full bg-brand-ink-dim/50 transition-all duration-1000 ease-out rounded-full"
              style={{ width: `${currentPercent}%` }}
            />
          </div>
        </div>

        {/* Proposed DTI Bar */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-brand-ink mb-1">
            <span className="flex items-center gap-1">
              Proposed DTI Burden
              <span className="text-[9px] text-brand-accent font-mono bg-brand-accent/15 px-1.5 py-0.2 rounded border border-brand-accent/20">With New Loan</span>
            </span>
            <span className="font-mono text-brand-accent">
              <AnimatedNumber value={proposedDti} formatter={(v) => v.toFixed(1)} />%
            </span>
          </div>
          <div className="h-3 w-full bg-brand-surface-alt rounded-full overflow-hidden relative border border-brand-border">
            <div
              className={`h-full transition-all duration-1000 ease-out rounded-full ${
                proposedDti >= 50
                  ? "bg-gradient-to-r from-brand-error to-red-400"
                  : proposedDti >= 36
                  ? "bg-gradient-to-r from-brand-accent-gold to-yellow-400"
                  : "bg-gradient-to-r from-brand-accent to-emerald-400"
              }`}
              style={{ width: `${proposedPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-between text-[10px] text-brand-ink-dim font-mono mt-3 pt-3 border-t border-brand-border">
        <span className="text-brand-accent font-semibold">0-35% Safe</span>
        <span className="text-brand-accent-gold font-semibold">36-49% Manageable</span>
        <span className="text-brand-error font-semibold">50%+ High Danger</span>
      </div>
    </div>
  );
};

interface EmiAffordabilityProps {
  proposedEmi: number;
  maxAffordableEmi: number;
  requestedAmount: number;
  maxAffordableLoan: number;
}

export const EmiAffordabilityGauge: React.FC<EmiAffordabilityProps> = ({
  proposedEmi,
  maxAffordableEmi,
  requestedAmount,
  maxAffordableLoan
}) => {
  const { currencySymbol } = useCurrency();
  const surplusPercent = maxAffordableEmi > 0 ? Math.min(100, (proposedEmi / maxAffordableEmi) * 100) : 100;
  
  let scaleColor = "bg-brand-accent";
  let bgTextClass = "text-brand-accent bg-brand-accent/10 border-brand-accent/30";
  let statusText = "Highly Manageable";

  if (proposedEmi === 0) {
    statusText = "No Proposed EMI";
    bgTextClass = "text-brand-ink-dim bg-brand-surface-alt/50 border-brand-border";
    scaleColor = "bg-brand-border";
  } else if (proposedEmi > maxAffordableEmi) {
    scaleColor = "bg-brand-error";
    bgTextClass = "text-brand-error bg-brand-error/10 border-brand-error/30";
    statusText = "Over Budget Limit";
  } else if (proposedEmi > maxAffordableEmi * 0.75) {
    scaleColor = "bg-brand-accent-gold";
    bgTextClass = "text-brand-accent-gold bg-brand-accent-gold/10 border-brand-accent-gold/30";
    statusText = "Tight Cashflow Stretch";
  }

  return (
    <div id="emi-affordability" className="flex flex-col p-6 bg-brand-surface rounded-2xl border border-brand-border transition-all duration-300 hover:border-brand-accent/30">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xs font-semibold text-brand-ink-dim tracking-wider font-display uppercase">
            EMI Affordability
          </h3>
          <p className="text-[11px] text-brand-ink-dim/70 mt-0.5">Proposed EMI vs Maximum Safe EMI</p>
        </div>
        <span className={`text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full border ${bgTextClass}`}>
          {statusText}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 my-2">
        <div className="p-3 bg-brand-surface-alt rounded-xl border border-brand-border">
          <span className="text-[10px] text-brand-ink-dim font-mono block uppercase">Proposed EMI</span>
          <span className="text-lg font-bold font-display text-brand-ink">
            {currencySymbol}<AnimatedNumber value={proposedEmi} />
            <span className="text-xs font-normal text-brand-ink-dim"> /mo</span>
          </span>
        </div>
        <div className="p-3 bg-brand-surface-alt rounded-xl border border-brand-border">
          <span className="text-[10px] text-brand-ink-dim font-mono block uppercase">Max Safe EMI Limit</span>
          <span className="text-lg font-bold font-display text-brand-accent">
            {currencySymbol}<AnimatedNumber value={maxAffordableEmi} />
            <span className="text-xs font-normal text-brand-ink-dim"> /mo</span>
          </span>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex justify-between text-xs text-brand-ink-dim mb-1">
          <span>Monthly Cash Surplus allocation</span>
          <span className="font-mono text-brand-ink">{Math.round(surplusPercent)}%</span>
        </div>
        <div className="h-2 w-full bg-brand-surface-alt rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ease-out ${scaleColor}`}
            style={{ width: `${surplusPercent}%` }}
          />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-brand-border text-[11px] text-brand-ink-dim leading-relaxed">
        {proposedEmi > maxAffordableEmi ? (
          <span className="text-brand-error font-medium flex items-start gap-1">
            <span className="mt-0.5">⚠️</span>
            <span>Warning: Proposed EMI exceeds safety limits. Reduce requested loan to <strong>{currencySymbol}{Math.round(maxAffordableLoan).toLocaleString()}</strong> or extend the tenure.</span>
          </span>
        ) : proposedEmi > 0 ? (
          <span className="text-brand-accent font-medium flex items-start gap-1">
            <span className="mt-0.5">✓</span>
            <span>Comfortable: Your monthly cash surplus of <strong>{currencySymbol}{(maxAffordableEmi - proposedEmi).toLocaleString()}</strong> provides an excellent safety cushion.</span>
          </span>
        ) : (
          <span className="text-brand-ink-dim/60">Enter financial parameters on the left to calculate manageable monthly payment limits.</span>
        )}
      </div>
    </div>
  );
};
