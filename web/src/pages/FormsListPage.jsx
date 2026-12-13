import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../services/api';
import { ClipboardList, Plus, Eye, Edit, Archive, CheckCircle, Database, Smartphone } from 'lucide-react';

export const FormsListPage = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchForms = async () => {
    try {
      const res = await ApiService.getForms();
      if (res.success) {
        setForms(res.forms || []);
      }
    } catch (err) {
      console.error('Failed to load forms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handlePublish = async (formId) => {
    try {
      await ApiService.publishForm(formId);
      fetchForms();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleArchive = async (formId) => {
    if (!confirm('Are you sure you want to archive this form?')) return;
    try {
      await ApiService.archiveForm(formId);
      fetchForms();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Field Survey Forms</h1>
          <p className="text-xs text-slate-400 mt-1">Dynamic data collection schema definitions for web and mobile sync</p>
        </div>

        <Link
          to="/forms/new"
          className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create Form</span>
        </Link>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">Loading dynamic forms...</div>
      ) : forms.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-white">No forms created</h3>
          <p className="text-xs text-slate-400 mt-1 mb-6">Create dynamic survey fields for field data collection</p>
          <Link
            to="/forms/new"
            className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white"
          >
            Build First Form
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {forms.map((form) => (
            <div key={form.id} className="glass-panel-interactive p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-cyan-400">
                      v{form.version}
                    </span>
                    <span className={`text-[10px] font-bold ${form.is_published ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {form.is_published ? '● PUBLISHED' : '○ DRAFT'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{form.project_title}</span>
                </div>

                <h3 className="text-base font-bold text-white hover:text-cyan-400 transition-colors">
                  <Link to={`/forms/${form.id}`}>{form.title}</Link>
                </h3>
                <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {form.description || 'Dynamic field data collection instrument.'}
                </p>

                <div className="mt-4 flex items-center gap-4 text-xs text-slate-400 font-mono">
                  <div><strong className="text-slate-200">{form.field_count}</strong> fields</div>
                  <div><strong className="text-emerald-400">{form.submission_count}</strong> submissions</div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-800/80 pt-4 flex items-center justify-between gap-2">
                <Link
                  to={`/forms/${form.id}/preview`}
                  className="flex items-center gap-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Collect Data</span>
                </Link>

                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/forms/${form.id}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    title="Edit Schema"
                  >
                    <Edit className="h-4 w-4" />
                  </Link>
                  {!form.is_published && (
                    <button
                      onClick={() => handlePublish(form.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                      title="Publish Form"
                    >
                      <CheckCircle className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleArchive(form.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                    title="Archive Form"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
