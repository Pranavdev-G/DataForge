import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ApiService from '../services/api';
import { QualityBadge } from '../components/QualityBadge';
import {
  FolderKanban,
  ClipboardList,
  Database,
  FileText,
  Plus,
  Sparkles,
  ArrowRight,
  UploadCloud,
  ChevronRight,
  BarChart3
} from 'lucide-react';

export const ProjectDetailPage = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const res = await ApiService.getProject(id);
        if (res.success) {
          setProject(res.project);
        }
      } catch (err) {
        console.error('Failed to load project:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProject();
  }, [id]);

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading project details...</div>;
  }

  if (!project) {
    return <div className="py-20 text-center text-xs text-rose-400">Project not found</div>;
  }

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <Link to="/projects" className="hover:text-white">Projects</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-200">{project.title}</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{project.title}</h1>
            <p className="mt-1 text-xs text-slate-400 max-w-3xl leading-relaxed">{project.description}</p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/datasets/upload?project_id=${project.id}`}
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-400"
            >
              <UploadCloud className="h-4 w-4" />
              <span>Upload Dataset</span>
            </Link>
            <Link
              to={`/forms/new?project_id=${project.id}`}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Create Form</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Datasets Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="h-4 w-4 text-brand-400" />
            <span>Analytical Datasets ({project.datasets?.length || 0})</span>
          </h2>
        </div>

        {project.datasets?.length === 0 ? (
          <div className="glass-panel p-8 text-center text-xs text-slate-400">
            No datasets uploaded to this workspace yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.datasets?.map((d) => (
              <div key={d.id} className="glass-panel p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="rounded bg-brand-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-400">
                      {d.file_format}
                    </span>
                    <QualityBadge score={94.5} showLabel={false} />
                  </div>
                  <h3 className="text-sm font-bold text-white line-clamp-1">{d.name}</h3>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400 font-mono">
                    <span>{d.row_count?.toLocaleString()} rows</span>
                    <span>•</span>
                    <span>{d.column_count} cols</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <Link
                    to={`/explorer?dataset_id=${d.id}`}
                    className="text-xs font-semibold text-brand-400 hover:underline"
                  >
                    Explore Data
                  </Link>
                  <Link
                    to={`/cleaning?dataset_id=${d.id}`}
                    className="flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Clean</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Forms Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-cyan-400" />
            <span>Field Survey Forms ({project.forms?.length || 0})</span>
          </h2>
        </div>

        {project.forms?.length === 0 ? (
          <div className="glass-panel p-8 text-center text-xs text-slate-400">
            No dynamic survey forms created for this workspace yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.forms?.map((f) => (
              <div key={f.id} className="glass-panel p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="rounded bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-400">
                      v{f.version}
                    </span>
                    <span className={`text-[10px] font-bold ${f.is_published ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {f.is_published ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white line-clamp-1">{f.title}</h3>
                  <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{f.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <Link
                    to={`/forms/${f.id}`}
                    className="text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    Edit Schema
                  </Link>
                  <Link
                    to={`/forms/${f.id}/preview`}
                    className="rounded bg-slate-800 px-2.5 py-1 text-xs font-bold text-cyan-400 hover:bg-slate-700"
                  >
                    Collect Data
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
