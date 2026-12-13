import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, Calendar } from 'lucide-react';

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Researcher Profile</h1>
        <p className="text-xs text-slate-400 mt-1">Personal account settings and platform credentials</p>
      </div>

      <div className="glass-panel p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-800 pb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand-600 to-cyan-400 text-2xl font-bold text-white shadow-xl shadow-brand-500/20">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{user?.full_name || user?.username}</h3>
            <span className="rounded-full bg-brand-500/10 border border-brand-500/30 px-2.5 py-0.5 text-xs font-mono font-bold text-brand-400">
              {user?.role}
            </span>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-dark-850 border border-slate-800">
            <Mail className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-[10px] text-slate-500">EMAIL ADDRESS</div>
              <div className="font-semibold text-slate-200">{user?.email}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-dark-850 border border-slate-800">
            <User className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-[10px] text-slate-500">USERNAME</div>
              <div className="font-mono font-semibold text-slate-200">{user?.username}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-dark-850 border border-slate-800">
            <Calendar className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-[10px] text-slate-500">ACCOUNT CREATED</div>
              <div className="font-semibold text-slate-200">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
