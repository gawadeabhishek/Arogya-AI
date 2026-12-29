import React from 'react';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`bg-surface rounded-xl border border-slate-200/80 shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-slate-900 leading-snug">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
