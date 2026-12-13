import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Settings, Cpu, HardDrive, Shield, Key, Bell, Server } from 'lucide-react';

export const SettingsPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">System Settings & Architecture</h1>
        <p className="text-xs text-slate-400 mt-1">Configure processing thresholds, cloud storage paths, and distributed engines</p>
      </div>

      <div className="space-y-6">
        {/* Processing Engine Config */}
        <div className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>Big Data Engine Thresholds</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-slate-800 bg-dark-850 p-3.5">
              <div className="text-slate-400">Default Chunk Size</div>
              <div className="text-sm font-mono font-bold text-white mt-1">50,000 Rows</div>
              <p className="text-[10px] text-slate-500 mt-1">Memory bounded streaming size</p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-dark-850 p-3.5">
              <div className="text-slate-400">Spark Automatic Switch Threshold</div>
              <div className="text-sm font-mono font-bold text-violet-400 mt-1">500,000 Rows</div>
              <p className="text-[10px] text-slate-500 mt-1">Routes datasets above threshold to PySpark</p>
            </div>
          </div>
        </div>

        {/* Storage Topology */}
        <div className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-brand-400" />
            <span>Dual-Tier Storage Architecture</span>
          </h3>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between p-2.5 rounded bg-dark-850 border border-slate-800">
              <span className="text-slate-400">Relational Database:</span>
              <span className="text-slate-200">PostgreSQL 15 / SQLite Relational Meta</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded bg-dark-850 border border-slate-800">
              <span className="text-slate-400">Processed Analytics Storage:</span>
              <span className="text-emerald-400">Apache Parquet Columnar Paths</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded bg-dark-850 border border-slate-800">
              <span className="text-slate-400">Report Engine:</span>
              <span className="text-cyan-400">ReportLab Document Compiler</span>
            </div>
          </div>
        </div>

        {/* User Role & Security */}
        <div className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-400" />
            <span>Security & Role-Based Access Control</span>
          </h3>

          <div className="rounded-lg bg-dark-850 p-4 text-xs text-slate-300 space-y-2 border border-slate-800">
            <div><strong>Active User Account:</strong> {user?.username} ({user?.email})</div>
            <div><strong>Assigned RBAC Role:</strong> <span className="font-mono text-cyan-400 font-bold">{user?.role}</span></div>
            <div><strong>JWT Encryption:</strong> HMAC-SHA256 with 24-hour expiration token</div>
          </div>
        </div>
      </div>
    </div>
  );
};
