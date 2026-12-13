import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import {
  Binary,
  Database,
  ChevronRight,
  TrendingUp,
  FlaskConical,
  Play,
  CheckCircle2,
  AlertCircle,
  BarChart2,
  Layers
} from 'lucide-react';

export const StatisticalAnalysisPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [dataset, setDataset] = useState(null);
  const [statsData, setStatsData] = useState(null);
  const [corrData, setCorrData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hypothesis Testing state
  const [testType, setTestType] = useState('ttest');
  const [numCol, setNumCol] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [groupA, setGroupA] = useState('');
  const [groupB, setGroupB] = useState('');
  const [catVar1, setCatVar1] = useState('');
  const [catVar2, setCatVar2] = useState('');
  const [testResults, setTestResults] = useState(null);
  const [runningTest, setRunningTest] = useState(false);
  const [testError, setTestError] = useState('');

  const loadStats = async (dId) => {
    if (!dId) return;
    setLoading(true);
    try {
      const [dsRes, descRes, corrRes] = await Promise.all([
        ApiService.getDataset(dId),
        ApiService.getDescriptiveStats(dId),
        ApiService.getCorrelations(dId),
      ]);

      if (dsRes.success) setDataset(dsRes.dataset);
      if (descRes.success) setStatsData(descRes.stats);
      if (corrRes.success) setCorrData(corrRes.correlations);

      // Auto set default hypothesis testing columns
      const cols = dsRes.dataset?.columns_metadata || [];
      const numCols = cols.filter(c => ['integer', 'float', 'number'].includes(c.type));
      const catCols = cols.filter(c => ['string', 'categorical'].includes(c.type));

      if (numCols.length > 0) setNumCol(numCols[0].name);
      if (catCols.length > 0) {
        setGroupCol(catCols[0].name);
        setCatVar1(catCols[0].name);
        setCatVar2(catCols[1]?.name || catCols[0].name);
      }
    } catch (err) {
      console.error('Failed to load statistical suite:', err);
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
          await loadStats(targetId);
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
    setTestResults(null);
    loadStats(dId);
  };

  const handleRunHypothesisTest = async (e) => {
    e.preventDefault();
    setRunningTest(true);
    setTestError('');
    setTestResults(null);

    try {
      const payload = {
        test_type: testType,
        numerical_col: numCol,
        grouping_col: groupCol,
        group_a: groupA,
        group_b: groupB,
        var_1: catVar1,
        var_2: catVar2,
      };

      const res = await ApiService.runHypothesisTest(selectedDatasetId, payload);
      if (res.success) {
        setTestResults(res.results);
      }
    } catch (err) {
      setTestError(err.message || 'Hypothesis test failed. Check variable assumptions.');
    } finally {
      setRunningTest(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Computing statistical parameters...</div>;
  }

  const numStats = statsData?.numerical_columns || {};
  const catStats = statsData?.categorical_columns || {};
  const corrCols = corrData?.columns || [];
  const corrMatrix = corrData?.matrix || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/datasets" className="hover:text-white">Datasets</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-violet-400 font-semibold">Statistical Computing</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Descriptive & Inferential Statistics</h1>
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

      {/* 1. Descriptive Statistics Tables */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <BarChart2 className="h-4 w-4 text-cyan-400" />
          <span>Numerical Descriptive Statistics Summary</span>
        </h3>

        <div className="glass-panel overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3">Count</th>
                <th className="px-4 py-3">Mean</th>
                <th className="px-4 py-3">Std Dev</th>
                <th className="px-4 py-3">Min</th>
                <th className="px-4 py-3">Median</th>
                <th className="px-4 py-3">Max</th>
                <th className="px-4 py-3">IQR</th>
                <th className="px-4 py-3">Skewness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {Object.entries(numStats).map(([colName, s]) => (
                <tr key={colName} className="hover:bg-slate-800/40">
                  <td className="px-4 py-2.5 font-bold text-white">{colName}</td>
                  <td className="px-4 py-2.5">{s.count?.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-cyan-400">{s.mean}</td>
                  <td className="px-4 py-2.5">{s.std}</td>
                  <td className="px-4 py-2.5">{s.min}</td>
                  <td className="px-4 py-2.5 text-emerald-400">{s.median}</td>
                  <td className="px-4 py-2.5">{s.max}</td>
                  <td className="px-4 py-2.5">{s.iqr}</td>
                  <td className="px-4 py-2.5">{s.skewness}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Pairwise Correlation Heatmap Matrix */}
      {corrCols.length >= 2 && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span>Pearson Correlation Matrix (|r| ≥ 0.5 highlights strong covariance)</span>
          </h3>

          <div className="glass-panel overflow-x-auto p-4">
            <table className="w-full text-center text-xs text-slate-300">
              <thead className="text-[11px] font-mono text-slate-400">
                <tr>
                  <th className="p-2 text-left">Variable</th>
                  {corrCols.map((c) => (
                    <th key={c} className="p-2 font-bold text-white">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                {corrMatrix.map((row) => (
                  <tr key={row.feature} className="hover:bg-slate-800/30">
                    <td className="p-2 text-left font-bold text-white">{row.feature}</td>
                    {corrCols.map((colKey) => {
                      const val = row.correlations?.[colKey];
                      const absVal = Math.abs(val || 0);
                      let bgClass = 'bg-slate-900';
                      if (absVal === 1) bgClass = 'bg-brand-600/30 text-white font-bold';
                      else if (absVal >= 0.7) bgClass = 'bg-emerald-600/30 text-emerald-300 font-bold';
                      else if (absVal >= 0.4) bgClass = 'bg-cyan-600/20 text-cyan-300';

                      return (
                        <td key={colKey} className={`p-2.5 rounded ${bgClass}`}>
                          {val !== null ? val.toFixed(2) : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Inferential Hypothesis Testing Lab */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-violet-400" />
          <span>Inferential Hypothesis Testing Suite</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Test Setup Form */}
          <form onSubmit={handleRunHypothesisTest} className="glass-panel p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Statistical Test</label>
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value)}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none"
              >
                <option value="ttest">Welch's Two-Sample Independent T-Test</option>
                <option value="anova">One-Way ANOVA (Multi-Group Variance)</option>
                <option value="chisquare">Chi-Square Test of Independence</option>
              </select>
            </div>

            {testType !== 'chisquare' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Continuous Numerical Variable</label>
                <select
                  value={numCol}
                  onChange={(e) => setNumCol(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
                >
                  {Object.keys(numStats).map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            )}

            {testType === 'ttest' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Grouping Feature</label>
                  <select
                    value={groupCol}
                    onChange={(e) => setGroupCol(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
                  >
                    {Object.keys(catStats).map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Cohort A Value</label>
                    <input
                      type="text"
                      required
                      value={groupA}
                      onChange={(e) => setGroupA(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-white"
                      placeholder="e.g. Male"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Cohort B Value</label>
                    <input
                      type="text"
                      required
                      value={groupB}
                      onChange={(e) => setGroupB(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-white"
                      placeholder="e.g. Female"
                    />
                  </div>
                </div>
              </>
            )}

            {testType === 'anova' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Categorical Group Variable</label>
                <select
                  value={groupCol}
                  onChange={(e) => setGroupCol(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
                >
                  {Object.keys(catStats).map((col) => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            )}

            {testType === 'chisquare' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Categorical Variable 1</label>
                  <select
                    value={catVar1}
                    onChange={(e) => setCatVar1(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
                  >
                    {Object.keys(catStats).map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Categorical Variable 2</label>
                  <select
                    value={catVar2}
                    onChange={(e) => setCatVar2(e.target.value)}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
                  >
                    {Object.keys(catStats).map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={runningTest}
              className="w-full py-2.5 rounded-lg bg-violet-600 text-xs font-bold text-white shadow-lg shadow-violet-600/25 hover:bg-violet-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{runningTest ? 'Calculating p-values...' : 'Execute Hypothesis Test'}</span>
            </button>
          </form>

          {/* Test Results Output */}
          <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between">
            {testError ? (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{testError}</span>
              </div>
            ) : testResults ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-xs font-bold text-cyan-400 font-mono uppercase">{testResults.test_type}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">Empirical Statistical Output</h4>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    testResults.statistically_significant ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {testResults.statistically_significant ? 'p < 0.05 (Statistically Significant)' : 'p >= 0.05 (Fail to Reject H0)'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono bg-dark-850 p-4 rounded-xl border border-slate-800">
                  {testResults.t_statistic !== undefined && (
                    <div>
                      <span className="text-slate-400 text-[10px]">T-STATISTIC:</span>
                      <div className="text-base font-bold text-white">{testResults.t_statistic}</div>
                    </div>
                  )}
                  {testResults.f_statistic !== undefined && (
                    <div>
                      <span className="text-slate-400 text-[10px]">F-STATISTIC:</span>
                      <div className="text-base font-bold text-white">{testResults.f_statistic}</div>
                    </div>
                  )}
                  {testResults.chi2_statistic !== undefined && (
                    <div>
                      <span className="text-slate-400 text-[10px]">CHI2 STAT:</span>
                      <div className="text-base font-bold text-white">{testResults.chi2_statistic}</div>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 text-[10px]">P-VALUE:</span>
                    <div className="text-base font-bold text-cyan-400">{testResults.p_value}</div>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">ALPHA:</span>
                    <div className="text-base font-bold text-slate-200">0.05</div>
                  </div>
                  {testResults.cramers_v !== undefined && (
                    <div>
                      <span className="text-slate-400 text-[10px]">CRAMER'S V:</span>
                      <div className="text-base font-bold text-amber-400">{testResults.cramers_v}</div>
                    </div>
                  )}
                </div>

                <div className="rounded-lg bg-dark-850 p-4 border border-slate-800">
                  <h5 className="text-xs font-bold text-slate-300 mb-1">Academic Interpretation:</h5>
                  <p className="text-xs text-slate-400 leading-relaxed">{testResults.interpretation}</p>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-xs text-slate-400">
                Configure test parameters and click "Execute Hypothesis Test" to evaluate p-values and effect sizes.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
