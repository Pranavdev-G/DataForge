import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';

export const QualityBadge = ({ score = 100, showLabel = true, size = 'md' }) => {
  const numScore = parseFloat(score) || 0;

  let colorConfig = {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-400',
    label: 'High Integrity',
    icon: ShieldCheck,
  };

  if (numScore < 70) {
    colorConfig = {
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/30',
      text: 'text-rose-400',
      label: 'Needs Treatment',
      icon: ShieldAlert,
    };
  } else if (numScore < 88) {
    colorConfig = {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-400',
      label: 'Moderate Quality',
      icon: AlertTriangle,
    };
  }

  const Icon = colorConfig.icon;

  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${colorConfig.bg} ${colorConfig.border} ${colorConfig.text}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="font-mono text-xs font-bold">{numScore.toFixed(1)}%</span>
      {showLabel && <span className="text-[11px] font-medium opacity-90">• {colorConfig.label}</span>}
    </div>
  );
};
