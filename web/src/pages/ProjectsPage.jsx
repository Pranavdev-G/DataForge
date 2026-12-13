import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ApiService from '../services/api';
import { Modal } from '../components/Modal';
import { FolderKanban, Plus, Database, ClipboardList, FileText, ArrowRight, Calendar, User } from 'lucide-react';

export const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchProjects = async () => {
    try {
      const res = await ApiService.getProjects();
      if (res.success) {
        setProjects(res.projects || []);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);

    try {
      const res = await ApiService.createProject({ title, description });
      if (res.success) {
        setIsModalOpen(false);
        setTitle('');
        setDescription('');
        fetchProjects();
      }
    } catch (err) {
      alert(err.message || 'Failed to create workspace');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Project Workspaces</h1>
          <p className="text-xs text-slate-400 mt-1">Organize survey forms, ingestion pipelines, and research datasets</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Workspace</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400">Loading workspaces...</div>
      ) : projects.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <FolderKanban className="mx-auto h-12 w-12 text-slate-600 mb-3" />
          <h3 className="text-sm font-bold text-white">No projects created yet</h3>
          <p className="text-xs text-slate-400 mt-1 mb-6">Create your first research workspace to get started</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white"
          >
            Create Project Workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => (
            <div key={proj.id} className="glass-panel-interactive p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="rounded-md border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold text-brand-400">
                    {proj.status}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    <span>{proj.created_at ? new Date(proj.created_at).toLocaleDateString() : 'Active'}</span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-white hover:text-brand-400 transition-colors">
                  <Link to={`/projects/${proj.id}`}>{proj.title}</Link>
                </h3>
                <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {proj.description || 'No description provided for this research workspace.'}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-800/80 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
                  <div className="flex items-center gap-1.5">
                    <ClipboardList className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{proj.form_count} Forms</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-brand-400" />
                    <span>{proj.dataset_count} Datasets</span>
                  </div>
                </div>

                <Link
                  to={`/projects/${proj.id}`}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-dark-850 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isModalOpen} title="Create Research Workspace" onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Workspace Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
              placeholder="e.g., Longitudinal Demographic Study"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Description / Objectives</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
              placeholder="Summary of research problem, methodology, and data collection parameters..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-400 disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
