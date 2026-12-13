import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import { QualityBadge } from '../components/QualityBadge';
import {
  Database,
  Sparkles,
  Table,
  BarChart3,
  FileText,
  FileDown,
  AlertTriangle,
  CheckCircle,
  Copy,
  ChevronRight,
  ShieldCheck,
  Activity,
  Layers
} from 'lucide-react';

export const DatasetProfilePage = () => {
  const { id } = useParams();
  const [dataset, setDataset] = useState(null);
  const [profile, setProfile] = useState(null);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async (versionId = null) => {
    try {
      const [dsRes, profRes] = await Promise.all([
        ApiService.getDataset(id),
        ApiService.getDatasetProfile(id, versionId),
      ]);

      if (dsRes.success) {
        setDataset(dsRes.dataset);
        if (!selectedVersion) {
          setSelectedVersion(dsRes.dataset.current_version_id);
        }
      }
      if (profRes.success) {
        setProfile(profRes.profile);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleVersionChange = (e) => {
    const vId = e.target.value;
    setSelectedVersion(vId);
    setLoading(true);
    loadData(vId);
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Profiling dataset telemetry...</div>;
  }

  if (!dataset || !profile) {
    return <div className="py-20 text-center text-xs text-rose-400">Dataset profiling data unavailable</div>;
  }

  const missingSum = profile.missing_summary || {};
  const duplicateSum = profile.duplicate_summary || {};
  const qualityBreakdown = profile.quality_breakdown || {};
  const colsProfile = profile.columns_profile || {};

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <Link to="/datasets" className="hover:text-white">Datasets</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-200">{dataset.name}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-cyan-400 font-semibold">Data Quality Profile</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white">{dataset.name}</h1>
              <QualityBadge score={profile.quality_score} />
            </div>
            <p className="mt-1 text-xs text-slate-400 max-w-3xl leading-relaxed">{dataset.description}</p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedVersion || dataset.current_version_id}
              onChange={handleVersionChange}
              className="rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs text-white font-mono focus:outline-none"
            >
              {dataset.versions?.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version_number} ({v.version_type}) - {v.row_count?.toLocaleString()} rows
                </option>
              ))}
            </select>

            <Link
              to={`/cleaning?dataset_id=${dataset.id}&version_id=${selectedVersion}`}
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-400"
            >
              <Sparkles className="h-4 w-4" />
              <span>Clean Dataset</span>
            </Link>

            <Link
              to={`/explorer?dataset_id=${dataset.id}&version_id=${selectedVersion}`}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Table className="h-4 w-4" />
              <span>Explore Grid</span>
            </Link>

            <Link
              to={`/visualizations?dataset_id=${dataset.id}&version_id=${selectedVersion}`}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Visualize</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Transparent Quality Score Breakdown */}
      <div className="glass-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Transparent Data Quality Assessment</span>
            </h3>
            <p className="text-xs text-slate-400">Deterministic scoring weighted across Completeness (40%), Uniqueness (30%), and Validity (30%)</p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-extrabold text-emerald-400 font-mono">{profile.quality_score}%</span>
            <div className="text-[10px] text-slate-500">AGGREGATE QUALITY SCORE</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="rounded-lg border border-slate-800 bg-dark-850 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Completeness Score (40%)</span>
              <span className="font-mono font-bold text-emerald-400">{qualityBreakdown.completeness || 100}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${qualityBreakdown.completeness || 100}%` }}></div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {missingSum.total_missing?.toLocaleString()} missing cells ({missingSum.missing_percentage}%)
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-dark-850 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Uniqueness Score (30%)</span>
              <span className="font-mono font-bold text-cyan-400">{qualityBreakdown.uniqueness || 100}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-500" style={{ width: `${qualityBreakdown.uniqueness || 100}%` }}></div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {duplicateSum.duplicate_count?.toLocaleString()} duplicate rows ({duplicateSum.duplicate_percentage}%)
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-dark-850 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Validity Score (30%)</span>
              <span className="font-mono font-bold text-violet-400">{qualityBreakdown.validity || 100}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-violet-500" style={{ width: `${qualityBreakdown.validity || 100}%` }}></div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {profile.outliers_summary?.total_outliers_flagged || 0} outliers & invalid entries
            </p>
          </div>
        </div>
      </div>

      {/* Column Health Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="h-4 w-4 text-cyan-400" />
          <span>Feature Column Profiling & Anomaly Detection</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(colsProfile).map(([colName, col]) => {
            const hasOutliers = col.outliers?.iqr_count > 0;
            const hasInconsistent = col.inconsistent_categories?.length > 0;
            const hasInvalid = col.invalid_values?.count > 0;
            const hasMissing = col.null_count > 0;

            return (
              <div key={colName} className="glass-panel p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white font-mono">{colName}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase font-mono text-cyan-400">
                      {col.type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{col.unique_count} distinct</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-dark-850 p-2.5 rounded-lg">
                  <div>
                    <span className="text-slate-400">Missing: </span>
                    <span className={hasMissing ? 'text-amber-400 font-bold' : 'text-slate-200'}>
                      {col.null_count} ({col.null_percentage}%)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Outliers (IQR): </span>
                    <span className={hasOutliers ? 'text-rose-400 font-bold' : 'text-slate-200'}>
                      {col.outliers?.iqr_count || 0}
                    </span>
                  </div>
                </div>

                {/* Anomaly Alerts */}
                {hasInconsistent && (
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-300">
                    <strong>Inconsistent Categories:</strong> {col.inconsistent_categories.map(c => c.variants.join(', ')).join(' | ')}
                  </div>
                )}

                {hasInvalid && (
                  <div className="rounded border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-300">
                    <strong>Invalid Values:</strong> {col.invalid_values.reasons.join(' ')}
                  </div>
                )}

                {hasOutliers && col.outliers?.sample_outliers?.length > 0 && (
                  <div className="text-[11px] text-slate-400">
                    <span>Sample Outliers: </span>
                    <span className="font-mono text-rose-400">{col.outliers.sample_outliers.join(', ')}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
