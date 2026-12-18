import React from 'react';

export const ProgressBar: React.FC<{
  percent: number;
  label?: string;
  sublabel?: string;
  colorClass?: string;
}> = ({ percent, label, sublabel, colorClass = 'bg-emerald-500' }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="space-y-1.5">
      {(label || sublabel) && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-300">{label}</span>
          <span className="font-semibold text-slate-200">{sublabel ?? `${clamped}%`}</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
