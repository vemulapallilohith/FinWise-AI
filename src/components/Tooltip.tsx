import React from "react";
import { HelpCircle } from "lucide-react";

interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  return (
    <span className="relative group inline-flex items-center cursor-help">
      <span className="flex items-center">
        {children}
        <HelpCircle className="w-3.5 h-3.5 text-brand-ink-dim/60 group-hover:text-brand-accent transition-colors ml-1.5 shrink-0" />
      </span>
      <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 p-3 bg-[#111111] border border-brand-border text-[10px] text-brand-ink-dim leading-relaxed rounded-xl shadow-2xl z-50 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 text-center font-semibold normal-case tracking-normal">
        <span className="relative z-10 block whitespace-normal">{content}</span>
        <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-[#111111]" />
      </span>
    </span>
  );
};
