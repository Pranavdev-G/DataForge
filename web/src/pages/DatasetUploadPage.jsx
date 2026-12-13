import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import {
  UploadCloud,
  FileSpreadsheet,
  Cpu,
  Sparkles,
  ChevronRight,
  Database,
  Sliders,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const DatasetUploadPage = () => {
  const [searchParams] = useSearchParams();
  const defaultProjectId = searchParams.get('project_id') || '';

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('file'); // 'file' | 'synthetic'
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // File upload state
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Synthetic generator state
  const [synName, setSynName] = useState('Large Benchmark Dataset');
  const [numRows, setNumRows] = useState(25000);
  const [numNumerical, setNumNumerical] = useState(6);
  const [numCategorical, setNumCategorical] = useState(3);
  const [missingPct, setMissingPct] = useState(5.0);
  const [outlierPct, setOutlierPct] = useState(2.0);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const res = await ApiService.getProjects();
        if (res.success && res.projects.length > 0) {
          setProjects(res.projects);
          if (!projectId) {
            setProjectId(res.projects[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load projects:', err);
      } finally {
        setLoading(false);
      }
    };
    loadProjects();
  }, [projectId]);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      if (!name) {
        setName(selected.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
      }
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file || !projectId) {
      setError('Please select a file and choose a project workspace.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('project_id', projectId);
      formData.append('name', name || file.name);
      formData.append('description', description);

      const res = await ApiService.uploadDataset(formData);
      if (res.success) {
        navigate(`/datasets/${res.dataset.id}`);
      }
    } catch (err) {
      setError(err.message || 'File ingestion failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSyntheticGenerate = async (e) => {
    e.preventDefault();
    if (!projectId) {
      setError('Please select a project workspace.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const res = await ApiService.generateSyntheticDataset({
        project_id: projectId,
        name: synName,
        num_rows: Number(numRows),
        num_numerical: Number(numNumerical),
        num_categorical: Number(numCategorical),
        missing_pct: Number(missingPct),
        outlier_pct: Number(outlierPct),
      });

      if (res.success) {
        navigate(`/datasets/${res.dataset.id}`);
      }
    } catch (err) {
      setError(err.message || 'Synthetic generation failed.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading upload form...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <Link to="/datasets" className="hover:text-white">Datasets</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-200">Ingestion Gateway</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Data Ingestion Gateway</h1>
        <p className="text-xs text-slate-400 mt-1">
          Upload multi-format tabular data or generate scalable synthetic benchmark sets
        </p>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl border border-slate-800 bg-dark-850 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('file')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
            activeTab === 'file'
              ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Upload File (CSV, XLSX, JSON, Parquet)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('synthetic')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
            activeTab === 'synthetic'
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Cpu className="h-4 w-4" />
          <span>Synthetic Big Data Generator</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* File Upload Mode */}
      {activeTab === 'file' && (
        <form onSubmit={handleFileUpload} className="glass-panel p-8 space-y-6">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Target Project Workspace</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Select Dataset File</label>
            <div className="border-2 border-dashed border-slate-700 hover:border-brand-500/60 rounded-xl p-8 text-center transition-colors bg-dark-850/50">
              <UploadCloud className="mx-auto h-10 w-10 text-brand-400 mb-2" />
              <p className="text-xs font-semibold text-slate-200">
                {file ? file.name : 'Click to select or drag and drop tabular file'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Supports .csv, .xlsx, .json, and .parquet (Up to 500 MB)
              </p>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.json,.parquet"
                onChange={handleFileChange}
                className="mt-4 text-xs text-slate-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-brand-500 file:text-white hover:file:bg-brand-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Dataset Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
                placeholder="e.g. Health Survey 2025"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Description / Notes</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
                placeholder="Ingestion batch metadata..."
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading || !file}
            className="w-full py-3 rounded-lg bg-brand-500 text-xs font-bold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-400 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {uploading ? 'Ingesting, Converting to Parquet & Profiling...' : 'Upload & Initialize Lineage'}
          </button>
        </form>
      )}

      {/* Synthetic Benchmark Generator Mode */}
      {activeTab === 'synthetic' && (
        <form onSubmit={handleSyntheticGenerate} className="glass-panel p-8 space-y-6">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
            <Sliders className="h-4 w-4" />
            <span>Configurable Large-Scale Benchmark Dataset Generator</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Project Workspace</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Synthetic Dataset Title</label>
              <input
                type="text"
                value={synName}
                onChange={(e) => setSynName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Row Count</label>
              <select
                value={numRows}
                onChange={(e) => setNumRows(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white font-mono"
              >
                <option value={5000}>5,000 Rows (Quick Test)</option>
                <option value={25000}>25,000 Rows (Standard)</option>
                <option value={50000}>50,000 Rows (Chunk Stream)</option>
                <option value={100000}>100,000 Rows (Heavy Stress)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Numerical Features</label>
              <input
                type="number"
                min={1}
                max={20}
                value={numNumerical}
                onChange={(e) => setNumNumerical(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Categorical Cohorts</label>
              <input
                type="number"
                min={1}
                max={10}
                value={numCategorical}
                onChange={(e) => setNumCategorical(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Injected Missingness Rate (%)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={missingPct}
                onChange={(e) => setMissingPct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Injected Outlier Rate (%)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="20"
                value={outlierPct}
                onChange={(e) => setOutlierPct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-3 rounded-lg bg-cyan-600 text-xs font-bold text-white shadow-lg shadow-cyan-600/25 hover:bg-cyan-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            {uploading ? 'Generating Synthetic Vectors & Parquet...' : `Synthesize ${numRows.toLocaleString()} Records`}
          </button>
        </form>
      )}
    </div>
  );
};
