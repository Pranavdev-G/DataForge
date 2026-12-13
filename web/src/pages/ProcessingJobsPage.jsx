import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../services/api';
import { Toast } from '../components/Toast';
import {
  Cpu,
  Database,
  ChevronRight,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  Zap,
  Layers,
  RefreshCw,
  HardDrive
} from 'lucide-react';

export const ProcessingJobsPage = () => {
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [runningBenchmark, setRunningBenchmark] = useState(false);
  const [benchmarkType, setBenchmarkType] = useState('chunk'); // 'chunk' | 'spark'
  const [chunkSize, setChunkSize] = useState(50000);
  const [benchmarkResult, setBenchmarkResult] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchJobs = async () => {
    try {
      const res = await ApiService.getJobs();
      if (res.success) {
        setJobs(res.jobs || []);
      }
    } catch (err) {
      console.error('Failed to fetch processing jobs:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [dsRes, jRes] = await Promise.all([
          ApiService.getDatasets(),
          ApiService.getJobs(),
        ]);

        if (dsRes.success && dsRes.datasets.length > 0) {
          setDatasets(dsRes.datasets);
          setSelectedDatasetId(dsRes.datasets[0].id);
        }
        if (jRes.success) {
          setJobs(jRes.jobs || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleRunBenchmark = async (e) => {
    e.preventDefault();
    if (!selectedDatasetId) return;

    setRunningBenchmark(true);
    setBenchmarkResult(null);

    try {
      let res;
      if (benchmarkType === 'chunk') {
        res = await ApiService.runChunkProcess(selectedDatasetId, chunkSize);
      } else {
        res = await ApiService.runSparkProcess(selectedDatasetId, null, null);
      }

      if (res.success) {
        setBenchmarkResult(res.metrics);
        setToast({ type: 'success', message: 'Benchmark execution completed successfully!' });
        fetchJobs();
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Benchmark run failed.' });
    } finally {
      setRunningBenchmark(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading processing telemetry...</div>;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-violet-400 font-semibold">Processing Engine & Benchmarks</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Large Data Processing & Benchmarking</h1>
        </div>

        <button
          onClick={fetchJobs}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Benchmark Execution Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleRunBenchmark} className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            <span>Execute Benchmark Run</span>
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Select Target Dataset</label>
            <select
              value={selectedDatasetId}
              onChange={(e) => setSelectedDatasetId(e.target.value)}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.row_count?.toLocaleString()} rows)</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Processing Engine Paradigm</label>
            <select
              value={benchmarkType}
              onChange={(e) => setBenchmarkType(e.target.value)}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none font-semibold"
            >
              <option value="chunk">Mode A: Chunk Streaming (Pandas/Polars)</option>
              <option value="spark">Mode B: Distributed Engine (PySpark Cluster)</option>
            </select>
          </div>

          {benchmarkType === 'chunk' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Streaming Chunk Size (Rows)</label>
              <select
                value={chunkSize}
                onChange={(e) => setChunkSize(Number(e.target.value))}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono"
              >
                <option value={10000}>10,000 rows / chunk</option>
                <option value={25000}>25,000 rows / chunk</option>
                <option value={50000}>50,000 rows / chunk</option>
                <option value={100000}>100,000 rows / chunk</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={runningBenchmark}
            className="w-full py-2.5 rounded-lg bg-cyan-600 text-xs font-bold text-white shadow-lg shadow-cyan-600/25 hover:bg-cyan-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{runningBenchmark ? 'Executing Telemetry Run...' : 'Start Benchmark Job'}</span>
          </button>
        </form>

        {/* Live Measured Metrics Card */}
        <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h4 className="text-sm font-bold text-white">Measured Processing Telemetry</h4>
                <p className="text-xs text-slate-400">Authentic academic benchmarking metrics</p>
              </div>
              {benchmarkResult && (
                <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-mono font-bold text-emerald-400">
                  {benchmarkResult.processing_method || benchmarkResult.engine}
                </span>
              )}
            </div>

            {benchmarkResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono bg-dark-850 p-4 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400">THROUGHPUT:</span>
                    <div className="text-lg font-bold text-emerald-400">
                      {benchmarkResult.throughput_rows_per_sec?.toLocaleString()} <span className="text-xs font-normal">r/s</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">EXEC TIME:</span>
                    <div className="text-lg font-bold text-cyan-400">
                      {benchmarkResult.processing_time_sec} <span className="text-xs font-normal">sec</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">ROWS EVALUATED:</span>
                    <div className="text-lg font-bold text-white">
                      {benchmarkResult.total_rows_processed?.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">PARTITIONS / CHUNKS:</span>
                    <div className="text-lg font-bold text-violet-400">
                      {benchmarkResult.chunks_evaluated || benchmarkResult.num_partitions || 1}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-dark-850 p-4 text-xs text-slate-400 space-y-1">
                  <div><strong>Storage File Size:</strong> {(benchmarkResult.file_size_bytes / 1024).toFixed(1)} KB</div>
                  <div><strong>Execution Mode:</strong> {benchmarkResult.processing_method || benchmarkResult.engine}</div>
                  <div><strong>Memory Bounded:</strong> True (Streaming IO / Distributed Partitions)</div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-xs text-slate-400">
                Select an engine and trigger a benchmark run to capture execution time, throughput, and partition distribution.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Historical Jobs Table */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand-400" />
          <span>Processing Jobs & Background Telemetry ({jobs.length})</span>
        </h3>

        <div className="glass-panel overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Job ID</th>
                <th className="px-4 py-3">Dataset</th>
                <th className="px-4 py-3">Job Type</th>
                <th className="px-4 py-3">Engine</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Started At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-2.5 text-slate-400 font-mono">{j.id.substring(0, 8)}...</td>
                  <td className="px-4 py-2.5 font-bold text-white">{j.dataset_name || 'System Job'}</td>
                  <td className="px-4 py-2.5 text-cyan-400">{j.job_type}</td>
                  <td className="px-4 py-2.5">{j.processing_engine}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      j.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400' : (j.status === 'PROCESSING' ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-800 text-slate-400')
                    }`}>
                      {j.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{j.progress_percentage}%</td>
                  <td className="px-4 py-2.5 text-slate-400">{j.started_at ? new Date(j.started_at).toLocaleTimeString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};
