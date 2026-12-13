import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import { Toast } from '../components/Toast';
import {
  FileText,
  Database,
  ChevronRight,
  Download,
  Plus,
  CheckCircle2,
  Calendar,
  Layers,
  FileCheck,
  Printer,
  Sparkles
} from 'lucide-react';

export const ReportsPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [toast, setToast] = useState(null);

  const fetchReports = async () => {
    try {
      const res = await ApiService.getReports();
      if (res.success) {
        setReports(res.reports || []);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [dsRes, repRes] = await Promise.all([
          ApiService.getDatasets(),
          ApiService.getReports(),
        ]);

        if (dsRes.success && dsRes.datasets.length > 0) {
          setDatasets(dsRes.datasets);
          const targetId = selectedDatasetId || dsRes.datasets[0].id;
          setSelectedDatasetId(targetId);
        }
        if (repRes.success) {
          setReports(repRes.reports || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    if (!selectedDatasetId) return;

    setGenerating(true);
    try {
      const res = await ApiService.generateReport(selectedDatasetId, reportTitle || undefined);
      if (res.success) {
        setToast({ type: 'success', message: 'Academic PDF report generated successfully!' });
        setReportTitle('');
        fetchReports();
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Report generation failed.' });
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading research reports...</div>;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-cyan-400 font-semibold">Research Publications & Reports</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Automated Research Report Generator</h1>
        </div>
      </div>

      {/* Generator Form Card */}
      <form onSubmit={handleGenerateReport} className="glass-panel p-6 space-y-4 border-l-4 border-l-brand-500">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Printer className="h-4 w-4 text-brand-400" />
          <span>Compile New Analytical PDF Report</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Target Analytical Dataset</label>
            <select
              value={selectedDatasetId}
              onChange={(e) => setSelectedDatasetId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.row_count?.toLocaleString()} rows)</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Custom Report Header Title (Optional)</label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
              placeholder="e.g., Empirical Analysis & Quality Audit"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={generating || !selectedDatasetId}
          className="rounded-lg bg-brand-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-400 disabled:opacity-50 transition-all flex items-center gap-2"
        >
          <FileCheck className="h-4 w-4" />
          <span>{generating ? 'Compiling ReportLab PDF Document...' : 'Generate Academic PDF Report'}</span>
        </button>
      </form>

      {/* Reports History */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileText className="h-4 w-4 text-cyan-400" />
          <span>Generated Research Documents ({reports.length})</span>
        </h3>

        {reports.length === 0 ? (
          <div className="glass-panel p-12 text-center text-xs text-slate-400">
            No reports generated yet. Select a dataset above and click "Generate Academic PDF Report".
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reports.map((r) => (
              <div key={r.id} className="glass-panel p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="rounded bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-400 font-mono">
                      PDF DOCUMENT
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white line-clamp-1">{r.title}</h4>
                  <div className="mt-2 text-xs text-slate-400 font-mono">
                    <span>Quality: <strong className="text-emerald-400">{r.metadata_summary?.quality_score || 95.0}%</strong></span>
                    <span className="mx-2">•</span>
                    <span>Version: <strong>v{r.metadata_summary?.version_number || 1}</strong></span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {r.metadata_summary?.filename || 'report.pdf'}
                  </span>
                  <a
                    href={`/api/reports/${r.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-slate-700 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};
