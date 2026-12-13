import React from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export const Toast = ({ message, type = 'success', onClose }) => {
  if (!message) return null;

  const typeConfig = {
    success: { icon: CheckCircle, border: 'border-emerald-500/40', bg: 'bg-emerald-950/90', text: 'text-emerald-300' },
    error: { icon: AlertCircle, border: 'border-rose-500/40', bg: 'bg-rose-950/90', text: 'text-rose-300' },
    info: { icon: Info, border: 'border-cyan-500/40', bg: 'bg-cyan-950/90', text: 'text-cyan-300' },
  };

  const config = typeConfig[type] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border p-4 shadow-2xl backdrop-blur-md ${config.bg} ${config.border} ${config.text} max-w-md animate-slide-up`}>
      <Icon className="h-5 w-5 shrink-0" />
      <span className="text-xs font-medium leading-relaxed">{message}</span>
      {onClose && (
        <button onClick={onClose} className="ml-auto opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
