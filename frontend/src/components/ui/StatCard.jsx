import React from 'react';

export function StatCard({ label, value, meta, icon: Icon, accent = 'default' }) {
  const iconWrap = {
    default: 'bg-slate-100 text-slate-600',
    brand: 'bg-brand-50 text-brand-700',
    danger: 'bg-rose-50 text-rose-600',
    warning: 'bg-amber-50 text-amber-700',
  };

  return (
    <div className="bg-surface rounded-xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 tracking-wide uppercase">{label}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconWrap[accent] || iconWrap.default}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div className="text-2xl font-bold font-display text-slate-900 tabular-nums leading-tight">
          {value}
        </div>
        {meta && <p className="text-xs text-slate-500 mt-1">{meta}</p>}
      </div>
    </div>
  );
}
