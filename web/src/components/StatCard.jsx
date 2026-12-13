import React from 'react';

export const StatCard = ({ title, value, subtitle, icon: Icon, change, changeType = 'positive', color = 'brand' }) => {
  const colorMap = {
    brand: 'border-brand-500/30 text-brand-400 bg-brand-500/10',
    cyan: 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10',
    emerald: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
    amber: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
    rose: 'border-rose-500/30 text-rose-400 bg-rose-500/10',
    violet: 'border-violet-500/30 text-violet-400 bg-violet-500/10',
  };

  return (
    <div className="glass-panel p-5 relative overflow-hidden transition-all duration-200 hover:border-slate-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>

        {Icon && (
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${colorMap[color] || colorMap.brand}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="mt-3 flex items-center text-xs">
          <span className={`font-semibold ${changeType === 'positive' ? 'text-emerald-400' : 'text-rose-400'}`}>
            {change}
          </span>
          <span className="ml-1 text-slate-400">vs previous cycle</span>
        </div>
      )}
    </div>
  );
};
