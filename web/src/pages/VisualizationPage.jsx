import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import {
  BarChart3,
  ScatterChart as ScatterIcon,
  LineChart as LineIcon,
  PieChart as PieIcon,
  Sparkles,
  ChevronRight,
  Database,
  Sliders,
  RefreshCw,
  Lightbulb
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

const COLORS = ['#0ea5e9', '#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6'];

export const VisualizationPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [dataset, setDataset] = useState(null);
  const [recommendations, setRecommendations] = useState([]);

  // Custom Chart Builder Configuration
  const [chartType, setChartType] = useState('bar');
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [aggregation, setAggregation] = useState('count');
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);

  const loadVisualizer = async (dId) => {
    if (!dId) return;
    setLoading(true);
    try {
      const [dsRes, recRes] = await Promise.all([
        ApiService.getDataset(dId),
        ApiService.getChartRecommendations(dId),
      ]);

      if (dsRes.success) {
        setDataset(dsRes.dataset);
        const cols = dsRes.dataset.columns_metadata || [];
        const firstCol = cols[0]?.name || '';
        const secondCol = cols[1]?.name || '';
        setXCol(firstCol);
        setYCol(secondCol);
        fetchChart(dId, chartType, firstCol, secondCol, aggregation);
      }
      if (recRes.success) {
        setRecommendations(recRes.recommendations || []);
      }
    } catch (err) {
      console.error('Failed to load visualizer:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChart = async (dId, type, x, y, agg) => {
    if (!dId || !x) return;
    setChartLoading(true);
    try {
      const res = await ApiService.getChartData(dId, {
        chart_type: type,
        x_col: x,
        y_col: y,
        aggregation: agg,
      });
      if (res.success) {
        setChartData(res.data || []);
      }
    } catch (err) {
      console.error('Failed to compute chart data:', err);
    } finally {
      setChartLoading(false);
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
          await loadVisualizer(targetId);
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
    loadVisualizer(dId);
  };

  const applyRecommendation = (rec) => {
    setChartType(rec.chart_type);
    if (rec.x_axis && rec.x_axis !== 'Frequency') setXCol(rec.x_axis);
    if (rec.y_axis && rec.y_axis !== 'Count' && rec.y_axis !== 'Frequency') setYCol(rec.y_axis);
    fetchChart(selectedDatasetId, rec.chart_type, rec.x_axis, rec.y_axis, aggregation);
  };

  const handleUpdateChart = () => {
    fetchChart(selectedDatasetId, chartType, xCol, yCol, aggregation);
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading visualizer...</div>;
  }

  const columns = dataset?.columns_metadata || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/datasets" className="hover:text-white">Datasets</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-amber-400 font-semibold">Exploratory Visualizer</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Automated & Custom Visualizations</h1>
        </div>

        <select
          value={selectedDatasetId}
          onChange={handleDatasetChange}
          className="rounded-lg border border-slate-700 bg-dark-850 px-3 py-2 text-xs text-white focus:outline-none"
        >
          {datasets.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {/* Auto Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Lightbulb className="h-4 w-4" />
            <span>Automated Chart Recommendations (Based on Variable Distribution)</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {recommendations.map((rec, i) => (
              <button
                key={i}
                type="button"
                onClick={() => applyRecommendation(rec)}
                className="glass-panel p-4 text-left transition-all hover:border-amber-500/50 hover:bg-slate-800/60"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                    {rec.chart_type}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-white line-clamp-1">{rec.title}</h4>
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{rec.reason}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom Chart Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Panel */}
        <div className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <span>Chart Controls</span>
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Chart Type</label>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none"
            >
              <option value="bar">Bar Chart (Categorical / Aggregates)</option>
              <option value="line">Line Chart (Trend / Sequence)</option>
              <option value="histogram">Histogram (Distribution / Bins)</option>
              <option value="scatter">Scatter Plot (Correlation)</option>
              <option value="pie">Donut / Pie Chart (Proportions)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">X-Axis Variable</label>
            <select
              value={xCol}
              onChange={(e) => setXCol(e.target.value)}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
            >
              {columns.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
              ))}
            </select>
          </div>

          {chartType !== 'histogram' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Y-Axis Variable (Optional)</label>
              <select
                value={yCol}
                onChange={(e) => setYCol(e.target.value)}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
              >
                <option value="">-- Frequency Count --</option>
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
          )}

          {yCol && chartType !== 'scatter' && chartType !== 'histogram' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Aggregation Function</label>
              <select
                value={aggregation}
                onChange={(e) => setAggregation(e.target.value)}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none"
              >
                <option value="mean">Mean (Average)</option>
                <option value="sum">Sum</option>
                <option value="median">Median</option>
                <option value="count">Count</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleUpdateChart}
            className="w-full py-2.5 rounded-lg bg-brand-500 text-xs font-bold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-400 transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${chartLoading ? 'animate-spin' : ''}`} />
            <span>Render Chart</span>
          </button>
        </div>

        {/* Visualizer Canvas */}
        <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white font-mono">
                {chartType.toUpperCase()}: {xCol} {yCol ? `vs ${yCol}` : ''}
              </h3>
              <p className="text-xs text-slate-400">Rendered with responsive interactive Recharts</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 font-semibold">{chartData.length} data points</span>
          </div>

          <div className="h-80 w-full flex items-center justify-center">
            {chartLoading ? (
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <RefreshCw className="h-5 w-5 animate-spin text-brand-400" />
                <span>Aggregating data points...</span>
              </div>
            ) : chartData.length === 0 ? (
              <div className="text-xs text-slate-400">No chart data available for selected variables.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' && (
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                    <Bar dataKey="value" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}

                {chartType === 'line' && (
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                    <Line type="monotone" dataKey="value" stroke="#06b6d4" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                )}

                {chartType === 'histogram' && (
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="bin_range" stroke="#64748b" fontSize={9} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}

                {chartType === 'scatter' && (
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" dataKey="x" name={xCol} stroke="#64748b" fontSize={10} />
                    <YAxis type="number" dataKey="y" name={yCol} stroke="#64748b" fontSize={10} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                    <Scatter name="Data Points" data={chartData} fill="#10b981" />
                  </ScatterChart>
                )}

                {chartType === 'pie' && (
                  <PieChart>
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                    <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
