import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useCurrency } from "../contexts/CurrencyContext";
import { 
  X, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  Percent, 
  ArrowDownRight, 
  Info,
  Layers,
  FileSpreadsheet
} from "lucide-react";
import { AnalysisStats } from "../types";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";

interface AmortizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: AnalysisStats;
}

interface YearSchedule {
  year: number;
  startBalance: number;
  totalPayments: number;
  principalPaid: number;
  interestPaid: number;
  endBalance: number;
  cumulativeInterest: number;
}

export function AmortizationModal({ isOpen, onClose, stats }: AmortizationModalProps) {
  const { currencySymbol } = useCurrency();
  const principal = stats.requestedAmount;
  const annualRate = stats.estimatedRate;
  const tenureYears = stats.loanTenureYears;
  const emi = stats.proposedEmi;

  // Perform exact amortization calculation
  const scheduleData = useMemo(() => {
    const monthlyRate = (annualRate / 100) / 12;
    const totalMonths = tenureYears * 12;
    
    let currentBalance = principal;
    const monthlyPayments: {
      month: number;
      startBalance: number;
      payment: number;
      interest: number;
      principal: number;
      endBalance: number;
    }[] = [];

    // Monthly loop
    for (let m = 1; m <= totalMonths; m++) {
      const startBal = currentBalance;
      let interestPaid = startBal * monthlyRate;
      let principalPaid = emi - interestPaid;

      if (m === totalMonths || principalPaid > startBal) {
        principalPaid = startBal;
        interestPaid = Math.max(0, emi - principalPaid);
      }

      currentBalance = Math.max(0, startBal - principalPaid);

      monthlyPayments.push({
        month: m,
        startBalance: startBal,
        payment: principalPaid + interestPaid,
        interest: interestPaid,
        principal: principalPaid,
        endBalance: currentBalance
      });
    }

    // Aggregate monthly data into years
    const yearlySchedules: YearSchedule[] = [];
    let cumInterest = 0;

    for (let y = 1; y <= tenureYears; y++) {
      const startMonthIndex = (y - 1) * 12;
      const endMonthIndex = Math.min(y * 12, totalMonths);
      const yearMonths = monthlyPayments.slice(startMonthIndex, endMonthIndex);

      if (yearMonths.length === 0) break;

      const yearStartBalance = yearMonths[0].startBalance;
      const yearEndBalance = yearMonths[yearMonths.length - 1].endBalance;
      const yearPaymentsSum = yearMonths.reduce((sum, m) => sum + m.payment, 0);
      const yearPrincipalSum = yearMonths.reduce((sum, m) => sum + m.principal, 0);
      const yearInterestSum = yearMonths.reduce((sum, m) => sum + m.interest, 0);
      cumInterest += yearInterestSum;

      yearlySchedules.push({
        year: y,
        startBalance: Math.round(yearStartBalance),
        totalPayments: Math.round(yearPaymentsSum),
        principalPaid: Math.round(yearPrincipalSum),
        interestPaid: Math.round(yearInterestSum),
        endBalance: Math.round(yearEndBalance),
        cumulativeInterest: Math.round(cumInterest)
      });
    }

    return yearlySchedules;
  }, [principal, annualRate, tenureYears, emi]);

  // Aggregate Totals
  const totalPrincipalPaid = useMemo(() => {
    return scheduleData.reduce((sum, y) => sum + y.principalPaid, 0);
  }, [scheduleData]);

  const totalInterestPaid = useMemo(() => {
    return scheduleData.reduce((sum, y) => sum + y.interestPaid, 0);
  }, [scheduleData]);

  const totalCumulativePayments = totalPrincipalPaid + totalInterestPaid;
  const interestPercentage = Math.round((totalInterestPaid / totalCumulativePayments) * 100) || 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden" id="amortization-modal">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-bg/85 backdrop-blur-md cursor-pointer"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", damping: 25, stiffness: 250 }}
            className="relative w-full max-w-4xl h-[90vh] bg-brand-surface border border-brand-border shadow-2xl rounded-3xl flex flex-col z-10 overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-brand-border flex items-center justify-between bg-brand-surface-alt/40">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-accent-gold/15 rounded-xl text-brand-accent-gold">
                  <FileSpreadsheet className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold font-display text-brand-ink tracking-tight">
                    Loan Amortization Repayment Schedule
                  </h2>
                  <p className="text-xs text-brand-ink-dim">
                    Year-by-year paydown table, cumulative interest breakdown, and equity growth modeling
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-brand-surface-alt border border-brand-border hover:border-brand-border-alt text-brand-ink-dim hover:text-brand-ink transition-colors"
                id="close-amortization-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Content wrapper */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
               {/* Core lifetime stats row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-brand-surface border border-brand-border/60 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-ink-dim font-mono block">
                    Loan Principal
                  </span>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-black font-display text-brand-ink">
                      {currencySymbol}{principal.toLocaleString()}
                    </span>
                    <span className="text-xs text-brand-ink-dim font-mono">
                      @ {annualRate.toFixed(2)}%
                    </span>
                  </div>
                  <div className="text-[10px] text-brand-ink-dim font-mono mt-1">
                    Tenure: {tenureYears} Years ({tenureYears * 12} Months)
                  </div>
                </div>

                <div className="bg-brand-surface border border-brand-border/60 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent-gold font-mono block">
                    Cumulative Interest
                  </span>
                  <div className="mt-2">
                    <span className="text-2xl font-black font-display text-brand-accent-gold">
                      {currencySymbol}{totalInterestPaid.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[10px] text-brand-ink-dim font-mono mt-1">
                    Cost of credit: {interestPercentage}% of total payments
                  </div>
                </div>

                <div className="bg-brand-surface border border-brand-border/60 rounded-2xl p-4 flex flex-col justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent font-mono block">
                    Total Payments
                  </span>
                  <div className="mt-2">
                    <span className="text-2xl font-black font-display text-brand-accent">
                      {currencySymbol}{totalCumulativePayments.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[10px] text-brand-ink-dim font-mono mt-1">
                    Monthly installment (EMI): {currencySymbol}{emi.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Visual Ratio Indicator */}
              <div className="bg-brand-surface-alt/40 border border-brand-border rounded-2xl p-4">
                <div className="flex justify-between items-center text-xs font-semibold mb-2">
                  <span className="text-brand-ink flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-brand-accent" />
                    Repayment Breakdown
                  </span>
                  <span className="font-mono text-[10px] uppercase text-brand-ink-dim">
                    Principal: {100 - interestPercentage}% vs Interest: {interestPercentage}%
                  </span>
                </div>
                <div className="w-full h-3 bg-brand-surface border border-brand-border rounded-full overflow-hidden flex">
                  <div 
                    className="h-full bg-gradient-to-r from-brand-accent/70 to-brand-accent" 
                    style={{ width: `${100 - interestPercentage}%` }}
                    title="Principal portion"
                  />
                  <div 
                    className="h-full bg-gradient-to-r from-brand-accent-gold/80 to-brand-accent-gold" 
                    style={{ width: `${interestPercentage}%` }}
                    title="Interest portion"
                  />
                </div>
              </div>

              {/* Chart Visualizer */}
              <div className="bg-brand-surface border border-brand-border rounded-2xl p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim mb-4 flex items-center gap-1.5 font-mono">
                  <TrendingUp className="w-4 h-4 text-brand-accent" />
                  Loan Balance Pay-Down Curve Over Time
                </h3>

                <div className="h-60 w-full text-[10px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={scheduleData}
                      margin={{ top: 10, right: 10, left: -5, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0}/>
                        </linearGradient>
                        <linearGradient id="colorInterest" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#eab308" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#eab308" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                      <XAxis 
                        dataKey="year" 
                        stroke="#8c8c8c" 
                        tickLine={false} 
                        axisLine={false} 
                        tickFormatter={(v) => `Yr ${v}`}
                      />
                      <YAxis 
                        stroke="#8c8c8c" 
                        tickLine={false} 
                        axisLine={false} 
                        tickFormatter={(v) => `${currencySymbol}${Math.round(v).toLocaleString()}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#161616",
                          border: "1px solid #2a2a2a",
                          borderRadius: "12px",
                          color: "#f3f4f6",
                        }}
                        formatter={(value: any) => [`${currencySymbol}${Number(value).toLocaleString()}`]}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" iconSize={6} />
                      <Area
                        type="monotone"
                        name="Remaining Balance"
                        dataKey="endBalance"
                        stroke="#38bdf8"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorBalance)"
                      />
                      <Area
                        type="monotone"
                        name="Cumulative Interest"
                        dataKey="cumulativeInterest"
                        stroke="#eab308"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorInterest)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Yearly Table Breakdown */}
              <div className="bg-brand-surface border border-brand-border rounded-2xl overflow-hidden shadow-lg">
                <div className="px-5 py-4 border-b border-brand-border bg-brand-surface-alt/30 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink-dim font-mono">
                    Year-by-Year Repayment Matrix
                  </h3>
                  <span className="text-[10px] text-brand-accent-gold bg-brand-accent-gold/10 px-2 py-0.5 rounded font-mono border border-brand-accent-gold/10">
                    Fully Amortized Schedule
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse" id="amortization-table-element">
                    <thead>
                      <tr className="bg-brand-surface-alt/70 border-b border-brand-border text-[10px] font-bold uppercase font-mono text-brand-ink-dim tracking-wider">
                        <th className="p-4 pl-6 text-center w-16">Year</th>
                        <th className="p-4 text-right">Starting Balance</th>
                        <th className="p-4 text-right">Annual Payments</th>
                        <th className="p-4 text-right text-brand-accent">Principal Repaid</th>
                        <th className="p-4 text-right text-brand-accent-gold">Interest Paid</th>
                        <th className="p-4 text-right pr-6">Ending Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border/40 text-xs text-brand-ink">
                      {scheduleData.map((row) => (
                        <tr 
                          key={row.year}
                          className="hover:bg-brand-surface-alt/40 transition-colors"
                        >
                          <td className="p-4 pl-6 text-center font-bold font-mono text-brand-ink-dim bg-brand-surface-alt/10">
                            {row.year}
                          </td>
                          <td className="p-4 text-right font-mono text-brand-ink-dim/95">
                            {currencySymbol}{row.startBalance.toLocaleString()}
                          </td>
                          <td className="p-4 text-right font-mono text-brand-ink-dim/95">
                            {currencySymbol}{row.totalPayments.toLocaleString()}
                          </td>
                          <td className="p-4 text-right font-mono font-semibold text-brand-accent">
                            {currencySymbol}{row.principalPaid.toLocaleString()}
                          </td>
                          <td className="p-4 text-right font-mono font-semibold text-brand-accent-gold">
                            {currencySymbol}{row.interestPaid.toLocaleString()}
                          </td>
                          <td className="p-4 text-right pr-6 font-mono font-bold text-brand-ink">
                            {currencySymbol}{row.endBalance.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-brand-border bg-brand-surface-alt/20 flex items-center justify-between text-[10px] text-brand-ink-dim font-mono">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-brand-accent" />
                Note: Standard monthly amortization assumes compound interest calculated on the monthly residual balance.
              </span>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-brand-surface hover:bg-brand-surface-alt text-brand-ink hover:text-brand-ink border border-brand-border hover:border-brand-border-alt rounded-xl font-bold transition-all shadow"
              >
                Close Schedule
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
