import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../services/api';
import { QualityBadge } from '../components/QualityBadge';
import {
  Database,
  UploadCloud,
  Sparkles,
  Table,
  BarChart3,
  FileDown,
  ArrowRight,
  HardDrive,
  Clock,
  Layers,
  Search
} from 'lucide-react';

export const DatasetsPage = () => {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDatasets = async () => {
    try {
      const res = await ApiService.getDatasets();
      if (res.success) {
        setDatasets(res.datasets || []);
      }
    } catch (err) {
      console.error('Failed to load datasets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const filteredDatasets = datasets.filter(d =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.project_title && d.project_title.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Analytical Datasets</h1>
          <p className="text-xs text-slate-400 mt-1">Multi-format ingestion, version lineage, and high-performance Parquet storage</p>
        </div>

        <Link
          to="/datasets/upload"
          className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400 self-start sm:self-auto"
        >
          <UploadCloud className="h-4 w-4" />
          <span>Ingest Dataset</span>
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Filter datasets by name or workspace..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-dark-850 py-2 pl-9 pr-4 text-xs text-white placeholder-slate-400 focus:border-brand-500 focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">Loading datasets...</div>
      ) : filteredDatasets.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Database className="mx-auto h-12 w-12 text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-white">No datasets found</h3>
          <p className="text-xs text-slate-400 mt-1 mb-6">Upload a CSV, XLSX, JSON, or Parquet dataset to get started</p>
          <Link
            to="/datasets/upload"
            className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white"
          >
            Upload File
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDatasets.map((d) => (
            <div key={d.id} className="glass-panel-interactive p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="rounded bg-brand-500/10 px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-brand-400">
                    {d.file_format}
                  </span>
                  <QualityBadge score={95.0} showLabel={false} />
                </div>

                <h3 className="text-base font-bold text-white hover:text-brand-400 transition-colors">
                  <Link to={`/datasets/${d.id}`}>{d.name}</Link>
                </h3>
                <p className="mt-1 text-[11px] text-cyan-400 font-medium">{d.project_title}</p>
                <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {d.description || 'Raw and cleaned analytical tabular data.'}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-dark-850 p-3 text-center text-xs font-mono">
                  <div>
                    <div className="text-[10px] text-slate-400">ROWS</div>
                    <div className="font-bold text-slate-200">{d.row_count?.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">COLS</div>
                    <div className="font-bold text-slate-200">{d.column_count}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">VERSIONS</div>
                    <div className="font-bold text-brand-400">v{d.version_count || 1}</div>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-800/80 pt-4 flex items-center justify-between gap-2">
                <Link
                  to={`/explorer?dataset_id=${d.id}`}
                  className="flex items-center gap-1.5 rounded-lg bg-dark-850 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-600 hover:text-white"
                >
                  <Table className="h-3.5 w-3.5" />
                  <span>Explore Grid</span>
                </Link>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/cleaning?dataset_id=${d.id}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-400"
                    title="Quality Profile & Clean"
                  >
                    <Sparkles className="h-4 w-4" />
                  </Link>
                  <Link
                    to={`/visualizations?dataset_id=${d.id}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-brand-400"
                    title="Visualize"
                  >
                    <BarChart3 className="h-4 w-4" />
                  </Link>
                  <a
                    href={`/api/datasets/${d.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                    title="Download Parquet"
                  >
                    <FileDown className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
