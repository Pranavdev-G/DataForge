import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import {
  BrainCircuit,
  Database,
  ChevronRight,
  Play,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Layers,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export const MLAnalysisPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);

  // ML configuration
  const [taskType, setTaskType] = useState('classification'); // classification, regression, clustering
  const [modelName, setModelName] = useState('Random Forest');
  const [targetCol, setTargetCol] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [testSize, setTestSize] = useState(0.2);
  const [nClusters, setNClusters] = useState(3);

  // ML training output
  const [trainingResults, setTrainingResults] = useState(null);
  const [training, setTraining] = useState(false);
  const [error, setError] = useState('');

  const loadDataset = async (dId) => {
    if (!dId) return;
    setLoading(true);
    try {
      const dsRes = await ApiService.getDataset(dId);
      if (dsRes.success) {
        setDataset(dsRes.dataset);
        const cols = dsRes.dataset.columns_metadata || [];
        const colNames = cols.map(c => c.name);

        if (colNames.length > 0) {
          setTargetCol(colNames[colNames.length - 1]);
          setSelectedFeatures(colNames.slice(0, colNames.length - 1));
        }
      }
    } catch (err) {
      console.error(err);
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
          await loadDataset(targetId);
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
    setTrainingResults(null);
    loadDataset(dId);
  };

  const handleFeatureToggle = (colName) => {
    if (selectedFeatures.includes(colName)) {
      setSelectedFeatures(selectedFeatures.filter(f => f !== colName));
    } else {
      setSelectedFeatures([...selectedFeatures, colName]);
    }
  };

  const handleTrain = async (e) => {
    e.preventDefault();
    if (taskType !== 'clustering' && !targetCol) {
      setError('Please select a target variable for supervised model training.');
      return;
    }
    if (selectedFeatures.length === 0) {
      setError('Please select at least one feature column.');
      return;
    }

    setTraining(true);
    setError('');
    setTrainingResults(null);

    try {
      const payload = {
        task_type: taskType,
        model_name: modelName,
        target_col: targetCol,
        feature_cols: selectedFeatures,
        test_size: Number(testSize),
        n_clusters: Number(nClusters),
      };

      const res = await ApiService.trainMLModel(selectedDatasetId, payload);
      if (res.success) {
        setTrainingResults(res.results);
      }
    } catch (err) {
      setError(err.message || 'Model training failed.');
    } finally {
      setTraining(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading ML studio...</div>;
  }

  const columns = dataset?.columns_metadata || [];

  const importanceData = trainingResults?.feature_importances
    ? Object.entries(trainingResults.feature_importances).map(([k, v]) => ({
        feature: k,
        importance: Math.round(v * 1000) / 1000,
      }))
    : [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/datasets" className="hover:text-white">Datasets</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-violet-400 font-semibold">Applied Machine Learning</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Machine Learning & Predictive Modeling</h1>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ML Configuration Form */}
        <form onSubmit={handleTrain} className="glass-panel p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <span>Model Setup</span>
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Learning Paradigm</label>
            <select
              value={taskType}
              onChange={(e) => {
                const t = e.target.value;
                setTaskType(t);
                if (t === 'classification') setModelName('Random Forest');
                else if (t === 'regression') setModelName('Linear Regression');
                else if (t === 'clustering') setModelName('K-Means');
              }}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none font-semibold"
            >
              <option value="classification">Classification (Discrete Targets)</option>
              <option value="regression">Regression (Continuous Targets)</option>
              <option value="clustering">Clustering (Unsupervised Partitioning)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Algorithm</label>
            <select
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:outline-none"
            >
              {taskType === 'classification' && (
                <>
                  <option value="Random Forest">Random Forest Classifier</option>
                  <option value="Decision Tree">Decision Tree Classifier</option>
                  <option value="Logistic Regression">Logistic Regression</option>
                </>
              )}
              {taskType === 'regression' && (
                <>
                  <option value="Linear Regression">Ordinary Least Squares (OLS)</option>
                  <option value="Random Forest">Random Forest Regressor</option>
                  <option value="Decision Tree">Decision Tree Regressor</option>
                </>
              )}
              {taskType === 'clustering' && (
                <option value="K-Means">K-Means Clustering</option>
              )}
            </select>
          </div>

          {taskType !== 'clustering' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Variable (Y)</label>
              <select
                value={targetCol}
                onChange={(e) => setTargetCol(e.target.value)}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:outline-none"
              >
                {columns.map((c) => (
                  <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
          )}

          {taskType === 'clustering' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Number of Clusters (k)</label>
              <input
                type="number"
                min={2}
                max={10}
                value={nClusters}
                onChange={(e) => setNClusters(e.target.value)}
                className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Feature Matrix (X)</label>
            <div className="max-h-40 overflow-y-auto space-y-1 rounded border border-slate-700 bg-dark-850 p-2.5">
              {columns
                .filter((c) => c.name !== targetCol)
                .map((col) => (
                  <label key={col.name} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedFeatures.includes(col.name)}
                      onChange={() => handleFeatureToggle(col.name)}
                      className="rounded border-slate-700 bg-dark-900 text-brand-500 focus:ring-0"
                    />
                    <span className="font-mono text-[11px]">{col.name}</span>
                  </label>
                ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={training}
            className="w-full py-2.5 rounded-lg bg-violet-600 text-xs font-bold text-white shadow-lg shadow-violet-600/25 hover:bg-violet-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{training ? 'Training Model & Computing Metrics...' : 'Train Model'}</span>
          </button>
        </form>

        {/* Training Results Output */}
        <div className="glass-panel p-6 lg:col-span-2 flex flex-col justify-between space-y-6">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {trainingResults ? (
            <div className="space-y-6">
              {/* Output Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="rounded bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-400 font-mono">
                    {trainingResults.task_type}
                  </span>
                  <h4 className="text-base font-bold text-white mt-1">{trainingResults.model_name}</h4>
                </div>
                <div className="text-right text-xs font-mono text-slate-400">
                  <span>{trainingResults.train_samples} Train • {trainingResults.test_samples} Test</span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono bg-dark-850 p-4 rounded-xl border border-slate-800">
                {trainingResults.task_type === 'classification' && (
                  <>
                    <div>
                      <span className="text-[10px] text-slate-400">ACCURACY:</span>
                      <div className="text-lg font-bold text-emerald-400">
                        {(trainingResults.metrics.accuracy * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">PRECISION:</span>
                      <div className="text-lg font-bold text-cyan-400">
                        {(trainingResults.metrics.precision * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">RECALL:</span>
                      <div className="text-lg font-bold text-brand-400">
                        {(trainingResults.metrics.recall * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">F1 SCORE:</span>
                      <div className="text-lg font-bold text-violet-400">
                        {trainingResults.metrics.f1_score.toFixed(3)}
                      </div>
                    </div>
                  </>
                )}

                {trainingResults.task_type === 'regression' && (
                  <>
                    <div>
                      <span className="text-[10px] text-slate-400">R² SCORE:</span>
                      <div className="text-lg font-bold text-emerald-400">
                        {trainingResults.metrics.r2_score.toFixed(3)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">RMSE:</span>
                      <div className="text-lg font-bold text-cyan-400">
                        {trainingResults.metrics.rmse.toFixed(3)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">MAE:</span>
                      <div className="text-lg font-bold text-amber-400">
                        {trainingResults.metrics.mae.toFixed(3)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">MSE:</span>
                      <div className="text-lg font-bold text-slate-200">
                        {trainingResults.metrics.mse.toFixed(3)}
                      </div>
                    </div>
                  </>
                )}

                {trainingResults.task_type === 'clustering' && (
                  <>
                    <div>
                      <span className="text-[10px] text-slate-400">CLUSTERS:</span>
                      <div className="text-lg font-bold text-cyan-400">{trainingResults.metrics.n_clusters}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">INERTIA:</span>
                      <div className="text-lg font-bold text-violet-400">{trainingResults.metrics.inertia}</div>
                    </div>
                  </>
                )}
              </div>

              {/* Feature Importance Chart */}
              {importanceData.length > 0 && (
                <div>
                  <h5 className="text-xs font-bold text-slate-300 mb-2">Feature Importance Weights</h5>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={importanceData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis type="number" stroke="#64748b" fontSize={10} />
                        <YAxis dataKey="feature" type="category" stroke="#64748b" fontSize={10} width={90} />
                        <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                        <Bar dataKey="importance" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-24 text-center text-xs text-slate-400">
              Select model parameters and click "Train Model" to evaluate performance on the active dataset.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
