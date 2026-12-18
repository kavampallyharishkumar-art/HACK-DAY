import React from 'react';
import { AlertTriangle, Inbox, Loader2, Sparkles } from 'lucide-react';

export const LoadingPanel: React.FC<{ label?: string }> = ({
  label = 'Thinking with Gemini AI...',
}) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
    <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
    <p className="text-sm font-medium text-slate-200">{label}</p>
    <p className="text-xs text-slate-400">Validating structured JSON response via AI Gateway</p>
  </div>
);

export const EmptyPanel: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400">
      <Inbox className="h-5 w-5" />
    </div>
    <h3 className="text-base font-semibold text-slate-200">{title}</h3>
    <p className="max-w-md text-sm text-slate-400">{description}</p>
    {action && <div className="mt-1">{action}</div>}
  </div>
);

export const ErrorAlert: React.FC<{
  message: string;
  onUseOfflineSample?: () => void;
  offlineLabel?: string;
}> = ({ message, onUseOfflineSample, offlineLabel = 'Preview Sample Output (Offline Demo)' }) => (
  <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
      <div className="flex-1 space-y-2">
        <p className="font-medium text-rose-100">{message}</p>
        {onUseOfflineSample && (
          <button
            type="button"
            onClick={onUseOfflineSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {offlineLabel}
          </button>
        )}
      </div>
    </div>
  </div>
);

export const OfflinePreviewBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
    <Sparkles className="h-3.5 w-3.5" />
    Offline Sample Preview (start AI Gateway for live Gemini)
  </span>
);
