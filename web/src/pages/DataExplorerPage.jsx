import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import { DataTable } from '../components/DataTable';
import {
  Table,
  Database,
  ChevronRight,
  Sparkles,
  BarChart3,
  FileDown,
  Layers
} from 'lucide-react';

export const DataExplorerPage = () => {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset_id') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [dataset, setDataset] = useState(null);

  // Data table state
  const [records, setRecords] = useState([]);
  const [columns, setColumns] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchRecords = async (dId, vId, p, s, sBy, sDir) => {
    if (!dId) return;
    setLoading(true);
    try {
      const params = {
        version_id: vId || undefined,
        page: p,
        limit,
        search: s || undefined,
        sort_by: sBy || undefined,
        sort_dir: sDir || undefined,
      };
      const res = await ApiService.getDatasetRecords(dId, params);
      if (res.success) {
        setRecords(res.records || []);
        setColumns(res.columns || []);
        setTotalRows(res.total || 0);
      }
    } catch (err) {
      console.error('Failed to load records:', err);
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

          const dsRes = await ApiService.getDataset(targetId);
          if (dsRes.success) {
            setDataset(dsRes.dataset);
            const vId = dsRes.dataset.current_version_id;
            setSelectedVersionId(vId);
            await fetchRecords(targetId, vId, 1, '', '', 'asc');
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleDatasetChange = async (e) => {
    const dId = e.target.value;
    setSelectedDatasetId(dId);
    setPage(1);
    setSearch('');
    const dsRes = await ApiService.getDataset(dId);
    if (dsRes.success) {
      setDataset(dsRes.dataset);
      const vId = dsRes.dataset.current_version_id;
      setSelectedVersionId(vId);
      fetchRecords(dId, vId, 1, '', '', 'asc');
    }
  };

  const handleVersionChange = (e) => {
    const vId = e.target.value;
    setSelectedVersionId(vId);
    setPage(1);
    fetchRecords(selectedDatasetId, vId, 1, search, sortBy, sortDir);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    fetchRecords(selectedDatasetId, selectedVersionId, newPage, search, sortBy, sortDir);
  };

  const handleSearchChange = (newSearch) => {
    setSearch(newSearch);
    setPage(1);
    fetchRecords(selectedDatasetId, selectedVersionId, 1, newSearch, sortBy, sortDir);
  };

  const handleSortChange = (col, dir) => {
    setSortBy(col);
    setSortDir(dir);
    fetchRecords(selectedDatasetId, selectedVersionId, page, search, col, dir);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/datasets" className="hover:text-white">Datasets</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-brand-400 font-semibold">Data Explorer Grid</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Server-Side Data Explorer</h1>
        </div>

        {/* Dataset & Version Selectors */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedDatasetId}
            onChange={handleDatasetChange}
            className="rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs text-white focus:outline-none"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {dataset && (
            <select
              value={selectedVersionId}
              onChange={handleVersionChange}
              className="rounded-lg border border-slate-700 bg-dark-850 px-3 py-1.5 text-xs text-white font-mono focus:outline-none"
            >
              {dataset.versions?.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version_number} ({v.version_type})
                </option>
              ))}
            </select>
          )}

          {dataset && (
            <Link
              to={`/cleaning?dataset_id=${dataset.id}`}
              className="flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Clean</span>
            </Link>
          )}
        </div>
      </div>

      {/* Grid Component */}
      <DataTable
        columns={columns}
        data={records}
        totalRows={totalRows}
        page={page}
        limit={limit}
        onPageChange={handlePageChange}
        onSearchChange={handleSearchChange}
        onSortChange={handleSortChange}
        loading={loading}
      />
    </div>
  );
};
