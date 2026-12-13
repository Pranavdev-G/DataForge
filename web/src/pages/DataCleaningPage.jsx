import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import { QualityBadge } from '../components/QualityBadge';
import { Toast } from '../components/Toast';
import {
  Sparkles,
  Database,
  Trash2,
  Plus,
  Play,
  History,
  GitBranch,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

export const DataCleaningPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';
  const navigate = useNavigate();

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [dataset, setDataset] = useState(null);
  const [profile, setProfile] = useState(null);
  const [cleaningLogs, setCleaningLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [toast, setToast] = useState(null);

  // Staged cleaning operations
  const [operations, setOperations] = useState([
    { type: 'REMOVE_DUPLICATES', column: 'ALL', params: {} }
  ]);

  const loadDatasetData = async (dId) => {
    if (!dId) return;
    try {
      const [dsRes, profRes, logsRes] = await Promise.all([
        ApiService.getDataset(dId),
        ApiService.getDatasetProfile(dId),
        ApiService.getCleaningLogs(dId),
      ]);

      if (dsRes.success) setDataset(dsRes.dataset);
      if (profRes.success) setProfile(profRes.profile);
      if (logsRes.success) setCleaningLogs(logsRes.logs || []);
    } catch (err) {
      console.error('Failed to load dataset cleaning context:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const res = await ApiService.getDatasets();
        if (res.success && res.datasets.length > 0) {
          setDatasets(res.datasets);
          const targetId = selectedDatasetId || res.datasets[0].id;
          setSelectedDatasetId(targetId);
          await loadDatasetData(targetId);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleDatasetChange = (e) => {
    const dId = e.target.value;
    setSelectedDatasetId(dId);
    setLoading(true);
    loadDatasetData(dId);
  };

  const addOperation = (type = 'FILL_MISSING') => {
    const firstCol = dataset?.columns_metadata?.[0]?.name || '';
    setOperations([
      ...operations,
      {
        type,
        column: firstCol,
        params: { strategy: 'mean', action: 'clip' }
      }
    ]);
  };

  const removeOperation = (idx) => {
    setOperations(operations.filter((_, i) => i !== idx));
  };

  const updateOpField = (idx, key, val) => {
    const updated = [...operations];
    updated[idx][key] = val;
    setOperations(updated);
  };

  const updateOpParam = (idx, paramKey, paramVal) => {
    const updated = [...operations];
    updated[idx].params = {
      ...updated[idx].params,
      [paramKey]: paramVal
    };
    setOperations(updated);
  };

  const handleApplyCleaning = async () => {
    if (!selectedDatasetId || operations.length === 0) return;
    setExecuting(true);

    try {
      const res = await ApiService.applyCleaning(selectedDatasetId, operations);
      if (res.success) {
        setToast({ type: 'success', message: res.message || 'Cleaning applied! New version generated.' });
        await loadDatasetData(selectedDatasetId);
        setOperations([]);
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Cleaning execution failed.' });
    } finally {
      setExecuting(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading cleaning engine...</div>;
  }

  const cols = dataset?.columns_metadata?.map(c => c.name) || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header & Dataset Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/datasets" className="hover:text-white">Datasets</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-cyan-400 font-semibold">Interactive Cleaning Engine</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Data Quality & Transformation Engine</h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedDatasetId}
            onChange={handleDatasetChange}
            className="rounded-lg border border-slate-700 bg-dark-850 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.row_count?.toLocaleString()} rows)</option>
            ))}
          </select>
        </div>
      </div>

      {dataset && profile && (
        <>
          {/* Version Lineage & Health Card */}
          <div className="glass-panel p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-white font-mono">{dataset.name}</span>
                  <QualityBadge score={profile.quality_score} />
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Current Lineage Version: <strong className="text-brand-400 font-mono">v{dataset.version_count || 1}</strong> • Total Iterations Preserved: <strong className="text-slate-200">{dataset.versions?.length || 1}</strong>
                </p>
              </div>

              {/* Lineage Branching Visualizer */}
              <div className="flex items-center gap-2 text-xs font-mono">
                {dataset.versions?.map((v, i) => (
                  <React.Fragment key={v.id}>
                    <div className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      v.id === dataset.current_version_id
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      v{v.version_number} ({v.version_type})
                    </div>
                    {i < dataset.versions.length - 1 && <ChevronRight className="h-3 w-3 text-slate-600" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Cleaning Operations Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span>Staged Cleaning Operations ({operations.length})</span>
              </h3>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addOperation('REMOVE_DUPLICATES')}
                  className="rounded-lg border border-slate-700 bg-dark-850 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  + Deduplicate
                </button>
                <button
                  type="button"
                  onClick={() => addOperation('FILL_MISSING')}
                  className="rounded-lg border border-slate-700 bg-dark-850 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  + Impute Missing
                </button>
                <button
                  type="button"
                  onClick={() => addOperation('HANDLE_OUTLIERS')}
                  className="rounded-lg border border-slate-700 bg-dark-850 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  + Handle Outliers
                </button>
              </div>
            </div>

            {operations.length === 0 ? (
              <div className="glass-panel p-8 text-center text-xs text-slate-400">
                No operations staged. Click "+ Impute Missing" or "+ Deduplicate" to stage cleaning rules.
              </div>
            ) : (
              <div className="space-y-3">
                {operations.map((op, idx) => (
                  <div key={idx} className="glass-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-cyan-500">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-bold text-cyan-400">#{idx + 1}</span>

                      {/* Operation Type */}
                      <select
                        value={op.type}
                        onChange={(e) => updateOpField(idx, 'type', e.target.value)}
                        className="rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-white focus:outline-none font-semibold"
                      >
                        <option value="REMOVE_DUPLICATES">Remove Duplicate Rows</option>
                        <option value="FILL_MISSING">Fill Missing Values</option>
                        <option value="DROP_MISSING_ROWS">Drop Rows with Missing Values</option>
                        <option value="HANDLE_OUTLIERS">Handle Outliers (IQR Method)</option>
                        <option value="STANDARDIZE_CATEGORIES">Standardize Text / Categories</option>
                        <option value="CONVERT_TYPE">Cast Data Type</option>
                        <option value="DROP_COLUMN">Drop Feature Column</option>
                      </select>

                      {/* Column Target */}
                      {op.type !== 'REMOVE_DUPLICATES' && (
                        <select
                          value={op.column}
                          onChange={(e) => updateOpField(idx, 'column', e.target.value)}
                          className="rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-white font-mono focus:outline-none"
                        >
                          {cols.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      )}

                      {/* Strategy params */}
                      {op.type === 'FILL_MISSING' && (
                        <select
                          value={op.params.strategy || 'mean'}
                          onChange={(e) => updateOpParam(idx, 'strategy', e.target.value)}
                          className="rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-slate-300"
                        >
                          <option value="mean">Mean (Numerical)</option>
                          <option value="median">Median (Numerical)</option>
                          <option value="mode">Mode (Most Frequent)</option>
                          <option value="forward_fill">Forward Fill</option>
                          <option value="backward_fill">Backward Fill</option>
                        </select>
                      )}

                      {op.type === 'HANDLE_OUTLIERS' && (
                        <select
                          value={op.params.action || 'clip'}
                          onChange={(e) => updateOpParam(idx, 'action', e.target.value)}
                          className="rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-slate-300"
                        >
                          <option value="clip">Clip to IQR Thresholds (Winsorize)</option>
                          <option value="remove">Remove Outlier Rows</option>
                        </select>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeOperation(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                      title="Remove Operation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  disabled={executing || operations.length === 0}
                  onClick={handleApplyCleaning}
                  className="w-full py-3 rounded-lg bg-emerald-600 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{executing ? 'Applying Transformations & Writing Parquet...' : 'Execute Staged Cleaning Pipeline'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Cleaning Lineage Logs */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="h-4 w-4 text-brand-400" />
              <span>Immutable Transformation Audit Logs ({cleaningLogs.length})</span>
            </h3>

            {cleaningLogs.length === 0 ? (
              <div className="glass-panel p-6 text-center text-xs text-slate-400">
                No cleaning operations logged yet for this dataset.
              </div>
            ) : (
              <div className="glass-panel overflow-hidden border border-slate-800 divide-y divide-slate-800">
                {cleaningLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-400">{log.operation}</span>
                        <span className="text-slate-400">on column</span>
                        <span className="font-mono text-cyan-300 font-semibold">{log.column_name || 'ALL'}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Affected rows: <span className="font-mono text-slate-200">{log.affected_rows}</span> • Logged at: {new Date(log.created_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="rounded bg-slate-800 px-2.5 py-1 text-[10px] font-mono text-slate-300">
                      Lineage Verified
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};
