import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  ClipboardList,
  Database,
  Sparkles,
  Table,
  BarChart3,
  Binary,
  BrainCircuit,
  Cpu,
  FileText,
  Settings,
  PlusCircle,
  UploadCloud
} from 'lucide-react';

const navSections = [
  {
    title: 'CORE PLATFORM',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Projects', path: '/projects', icon: FolderKanban },
      { name: 'Form Builder', path: '/forms', icon: ClipboardList },
    ],
  },
  {
    title: 'DATA ENGINEERING',
    items: [
      { name: 'Datasets', path: '/datasets', icon: Database },
      { name: 'Data Cleaning', path: '/cleaning', icon: Sparkles },
      { name: 'Data Explorer', path: '/explorer', icon: Table },
      { name: 'Processing Engine', path: '/processing', icon: Cpu },
    ],
  },
  {
    title: 'ANALYTICS & ML',
    items: [
      { name: 'Visualizations', path: '/visualizations', icon: BarChart3 },
      { name: 'Statistical Testing', path: '/statistics', icon: Binary },
      { name: 'ML Modeling', path: '/ml-modeling', icon: BrainCircuit },
      { name: 'Research Reports', path: '/reports', icon: FileText },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { name: 'System Settings', path: '/settings', icon: Settings },
    ],
  },
];

export const Sidebar = () => {
  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 flex-col border-r border-slate-800/80 bg-dark-900/95 p-4 md:flex overflow-y-auto">
      {/* Quick Action Buttons */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        <NavLink
          to="/forms/new"
          className="flex items-center justify-center gap-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 px-2 py-2 text-xs font-semibold text-brand-400 transition-colors hover:bg-brand-500/20"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>New Form</span>
        </NavLink>
        <NavLink
          to="/datasets/upload"
          className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:bg-cyan-500/20"
        >
          <UploadCloud className="h-3.5 w-3.5" />
          <span>Ingest Data</span>
        </NavLink>
      </div>

      <nav className="flex-1 space-y-6">
        {navSections.map((section) => (
          <div key={section.title}>
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {section.title}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-brand-600/15 text-brand-400 font-semibold border-l-2 border-brand-500'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer metadata */}
      <div className="mt-auto border-t border-slate-800/80 pt-4">
        <div className="rounded-lg bg-dark-850 p-3 text-[11px] text-slate-400">
          <div className="font-semibold text-slate-300">DataForge Cluster</div>
          <div className="text-[10px] text-slate-400">Distributed Research Engine</div>
        </div>
      </div>
    </aside>
  );
};
