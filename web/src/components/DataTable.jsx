import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown, Search, Filter, RefreshCw } from 'lucide-react';

export const DataTable = ({
  columns = [],
  data = [],
  totalRows = 0,
  page = 1,
  limit = 25,
  onPageChange,
  onSearchChange,
  onSortChange,
  loading = false,
  emptyMessage = "No records found",
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState('');
  const [sortDir, setSortDir] = useState('asc');

  const totalPages = Math.ceil(totalRows / limit) || 1;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(searchTerm);
    }
  };

  const handleSort = (col) => {
    let newDir = 'asc';
    if (sortColumn === col && sortDir === 'asc') {
      newDir = 'desc';
    }
    setSortColumn(col);
    setSortDir(newDir);
    if (onSortChange) {
      onSortChange(col, newDir);
    }
  };

  return (
    <div className="glass-panel overflow-hidden border border-slate-800">
      {/* Search & Action Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 bg-dark-850/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search records across all fields..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-dark-900 py-2 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </form>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Showing {data.length} of {totalRows.toLocaleString()} rows</span>
        </div>
      </div>

      {/* Table grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3 w-12 text-slate-400">#</th>
              {columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="cursor-pointer px-4 py-3 hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col}</span>
                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
            {loading ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-center text-slate-400">
                  <RefreshCw className="mx-auto h-6 w-6 animate-spin text-brand-400 mb-2" />
                  Streaming dataset records...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-center text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-2.5 text-slate-400">{(page - 1) * limit + idx + 1}</td>
                  {columns.map((col) => {
                    const val = row[col];
                    const isNull = val === null || val === undefined;
                    return (
                      <td key={col} className="px-4 py-2.5 whitespace-nowrap">
                        {isNull ? (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 italic">null</span>
                        ) : typeof val === 'boolean' ? (
                          <span className={val ? 'text-emerald-400' : 'text-rose-400'}>{val ? 'true' : 'false'}</span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between border-t border-slate-800/80 bg-dark-850/50 px-4 py-3 text-xs text-slate-400">
        <div>
          Page <span className="font-semibold text-slate-200">{page}</span> of <span className="font-semibold text-slate-200">{totalPages}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange && onPageChange(page - 1)}
            disabled={page <= 1 || loading}
            className="flex h-8 items-center gap-1 rounded border border-slate-700 bg-dark-900 px-3 text-slate-300 transition-colors hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>
          <button
            onClick={() => onPageChange && onPageChange(page + 1)}
            disabled={page >= totalPages || loading}
            className="flex h-8 items-center gap-1 rounded border border-slate-700 bg-dark-900 px-3 text-slate-300 transition-colors hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
