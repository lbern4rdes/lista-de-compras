import React from 'react';
import { CircleCheck, Clock, ShoppingBag } from 'lucide-react';
import type { FinancialStats } from '../types/shopping';
import { formatCurrency } from '../utils/formatters';

interface FinancialSummaryProps {
  stats: FinancialStats;
}

export const FinancialSummary: React.FC<FinancialSummaryProps> = ({ stats }) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-m3-primary" />
            Total Estimado
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums tracking-tight mt-1">
            {formatCurrency(stats.total)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="inline-block text-xs font-extrabold text-m3-primary bg-m3-primary-light px-2.5 py-1 rounded-full font-mono tabular-nums">
            {Math.round(stats.percentage)}%
          </span>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1.5">
            {stats.completedItems}/{stats.totalItems} itens
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-4">
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CircleCheck className="w-3.5 h-3.5 text-m3-primary" />
            No Carrinho
          </span>
          <p className="text-base font-extrabold text-m3-primary font-mono tabular-nums truncate mt-1">
            {formatCurrency(stats.completedTotal)}
          </p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Falta Comprar
          </span>
          <p className="text-base font-extrabold text-slate-800 dark:text-slate-200 font-mono tabular-nums truncate mt-1">
            {formatCurrency(stats.remainingTotal)}
          </p>
        </div>
      </div>

      <div className="mt-4 w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-m3-primary rounded-full"
          style={{ width: `${stats.percentage}%` }}
        />
      </div>
    </div>
  );
};
