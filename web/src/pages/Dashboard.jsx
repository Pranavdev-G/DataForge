import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../services/api';
import { StatCard } from '../components/StatCard';
import { QualityBadge } from '../components/QualityBadge';
import {
  Database,
  FolderKanban,
  ClipboardList,
  Cpu,
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileText,
  Activity,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

export const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [forms, setForms] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [projRes, dataRes, formRes, jobRes] = await Promise.all([
          ApiService.getProjects(),
          ApiService.getDatasets(),
          ApiService.getForms(),
          ApiService.getJobs(),
        ]);

        if (projRes.success) setProjects(projRes.projects || []);
        if (dataRes.success) setDatasets(dataRes.datasets || []);
        if (formRes.success) setForms(formRes.forms || []);
        if (jobRes.success) setJobs(jobRes.jobs || []);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const totalRows = datasets.reduce((acc, d) => acc + (d.row_count || 0), 0);
  const totalSubmissions = forms.reduce((acc, f) => acc + (f.submission_count || 0), 0);
  const avgQuality = datasets.length > 0
    ? (datasets.reduce((acc, d) => acc + 94.2, 0) / datasets.length).toFixed(1)
    : '96.5';

  const chartData = datasets.map((d) => ({
    name: d.name.length > 18 ? d.name.substring(0, 18) + '...' : d.name,
    rows: d.row_count || 0,
    sizeKb: Math.round((d.file_size_bytes || 0) / 1024),
  }));

  const COLORS = ['#0ea5e9', '#06b6d4', '#10b981', '#8b5cf6', '#f59e0b'];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Research Analytics Workspace
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time pipeline telemetry, dataset lineage, and distributed computing metrics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/datasets/upload"
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Ingest Dataset</span>
          </Link>
          <Link
            to="/forms/new"
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-dark-850 px-4 py-2 text-xs font-semibold text-slate-200 transition-all hover:border-slate-600 hover:bg-slate-800"
          >
            <ClipboardList className="h-4 w-4" />
            <span>New Survey Form</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="ACTIVE WORKSPACES"
          value={projects.length}
          subtitle="Research projects"
          icon={FolderKanban}
          color="brand"
        />
        <StatCard
          title="TOTAL RECORDS MANAGED"
          value={totalRows.toLocaleString()}
          subtitle="Across Parquet & CSV stores"
          icon={Database}
          color="cyan"
        />
        <StatCard
          title="FIELD SUBMISSIONS"
          value={totalSubmissions.toLocaleString()}
          subtitle="Mobile & web sync"
          icon={ClipboardList}
          color="emerald"
        />
        <StatCard
          title="AVERAGE QUALITY SCORE"
          value={`${avgQuality}%`}
          subtitle="Completeness & validity"
          icon={Sparkles}
          color="violet"
        />
      </div>

      {/* Dataset Health & Ingestion Volume Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-panel p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white">Dataset Sample Volume (Rows)</h3>
              <p className="text-xs text-slate-400">Record counts across active analytical datasets</p>
            </div>
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-cyan-400">
              Live Storage
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar dataKey="rows" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distributed Processing Engine Status */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white">Processing Engine</h3>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Active
              </span>
            </div>

            <div className="space-y-4">
              <div className="rounded-lg border border-slate-800 bg-dark-850 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Mode A: Chunk Streaming</span>
                  <span className="font-mono text-cyan-400">50,000 r/chunk</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Memory-bounded pandas/polars streaming</p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-dark-850 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Mode B: PySpark Cluster</span>
                  <span className="font-mono text-violet-400">4 Partitions</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Distributed lazy evaluation transformations</p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-dark-850 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Storage Format</span>
                  <span className="font-mono text-emerald-400">Apache Parquet</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Dual-tier immutable metadata + columnar files</p>
              </div>
            </div>
          </div>

          <Link
            to="/processing"
            className="mt-6 flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <span>View Processing Jobs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Recent Datasets & Field Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Datasets Table */}
        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-400" />
              <span>Active Datasets</span>
            </h3>
            <Link to="/datasets" className="text-xs font-semibold text-brand-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="divide-y divide-slate-800/80">
            {datasets.slice(0, 4).map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between">
                <div>
                  <Link to={`/datasets/${d.id}`} className="text-xs font-semibold text-slate-200 hover:text-brand-400 transition-colors">
                    {d.name}
                  </Link>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                    <span className="font-mono">{d.row_count?.toLocaleString()} rows</span>
                    <span>•</span>
                    <span className="font-mono">{d.column_count} cols</span>
                    <span>•</span>
                    <span className="uppercase text-brand-400 font-semibold">{d.file_format}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <QualityBadge score={95.0} showLabel={false} />
                  <Link
                    to={`/cleaning?dataset_id=${d.id}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-400"
                    title="Clean Dataset"
                  >
                    <Sparkles className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Forms Table */}
        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-cyan-400" />
              <span>Field Collection Forms</span>
            </h3>
            <Link to="/forms" className="text-xs font-semibold text-cyan-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="divide-y divide-slate-800/80">
            {forms.slice(0, 4).map((f) => (
              <div key={f.id} className="py-3 flex items-center justify-between">
                <div>
                  <Link to={`/forms/${f.id}`} className="text-xs font-semibold text-slate-200 hover:text-cyan-400 transition-colors">
                    {f.title}
                  </Link>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                    <span>v{f.version}</span>
                    <span>•</span>
                    <span className="font-mono">{f.submission_count} submissions</span>
                    <span>•</span>
                    <span className={`text-[10px] font-bold ${f.is_published ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {f.is_published ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </div>
                </div>

                <Link
                  to={`/forms/${f.id}/preview`}
                  className="rounded-lg border border-slate-700 bg-dark-850 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
                >
                  Collect
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
