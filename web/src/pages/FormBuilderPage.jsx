import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ApiService from '../services/api';
import {
  Plus,
  Trash2,
  Save,
  CheckCircle,
  Eye,
  ChevronRight,
  MoveUp,
  MoveDown,
  Layers,
  HelpCircle,
  Settings2
} from 'lucide-react';

const FIELD_TYPES = [
  { value: 'text', label: 'Single-line Text' },
  { value: 'number', label: 'Integer Number' },
  { value: 'decimal', label: 'Decimal / Float' },
  { value: 'email', label: 'Email Address' },
  { value: 'date', label: 'Date (YYYY-MM-DD)' },
  { value: 'datetime', label: 'Date & Time' },
  { value: 'boolean', label: 'Boolean (Yes/No)' },
  { value: 'single_select', label: 'Single Select (Dropdown)' },
  { value: 'multi_select', label: 'Multi Select' },
  { value: 'long_text', label: 'Long Text / Notes' },
];

export const FormBuilderPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id && id !== 'new');
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [fields, setFields] = useState([
    { name: 'participant_name', label: 'Participant Name', field_type: 'text', is_required: true, validation_rules: {} },
    { name: 'age', label: 'Age', field_type: 'number', is_required: true, validation_rules: { min: 1, max: 120 } },
    { name: 'gender', label: 'Gender', field_type: 'single_select', is_required: true, validation_rules: { options: ['Female', 'Male', 'Non-Binary', 'Other'] } }
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const projRes = await ApiService.getProjects();
        if (projRes.success && projRes.projects.length > 0) {
          setProjects(projRes.projects);
          setProjectId(projRes.projects[0].id);
        }

        if (isEditing) {
          const formRes = await ApiService.getForm(id);
          if (formRes.success) {
            const f = formRes.form;
            setTitle(f.title);
            setDescription(f.description || '');
            setProjectId(f.project_id);
            setIsPublished(f.is_published);
            if (f.fields && f.fields.length > 0) {
              setFields(f.fields.map(field => ({
                ...field,
                validation_rules: field.validation_rules || {}
              })));
            }
          }
        }
      } catch (err) {
        console.error('Failed to initialize form builder:', err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [id, isEditing]);

  const addField = () => {
    const nextIdx = fields.length + 1;
    setFields([
      ...fields,
      {
        name: `field_${nextIdx}`,
        label: `Field Label ${nextIdx}`,
        field_type: 'text',
        is_required: false,
        validation_rules: {}
      }
    ]);
  };

  const removeField = (index) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const updateField = (index, key, value) => {
    const updated = [...fields];
    updated[index][key] = value;
    if (key === 'label' && !updated[index].nameEdited) {
      updated[index].name = value.toLowerCase().replace(/[^a-z0-9]/g, '_');
    }
    setFields(updated);
  };

  const updateValidationRule = (index, ruleKey, ruleValue) => {
    const updated = [...fields];
    updated[index].validation_rules = {
      ...updated[index].validation_rules,
      [ruleKey]: ruleValue
    };
    setFields(updated);
  };

  const handleOptionsChange = (index, optionsStr) => {
    const opts = optionsStr.split(',').map(s => s.trim()).filter(Boolean);
    updateValidationRule(index, 'options', opts);
  };

  const moveField = (index, direction) => {
    const newIdx = index + direction;
    if (newIdx < 0 || newIdx >= fields.length) return;
    const copy = [...fields];
    const item = copy.splice(index, 1)[0];
    copy.splice(newIdx, 0, item);
    setFields(copy);
  };

  const handleSave = async (publishImmediately = false) => {
    if (!title.trim()) {
      alert('Please enter a form title.');
      return;
    }
    if (!projectId) {
      alert('Please select a project workspace.');
      return;
    }
    if (fields.length === 0) {
      alert('Please add at least one form field.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        project_id: projectId,
        title,
        description,
        is_published: publishImmediately || isPublished,
        fields
      };

      let res;
      if (isEditing) {
        res = await ApiService.updateForm(id, payload);
      } else {
        res = await ApiService.createForm(payload);
      }

      if (res.success) {
        navigate('/forms');
      }
    } catch (err) {
      alert(err.message || 'Failed to save form schema');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading form builder...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/forms" className="hover:text-white">Forms</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-slate-200">{isEditing ? 'Edit Schema' : 'New Form Builder'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Dynamic Form Schema Builder</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-dark-850 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Save className="h-4 w-4" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500"
          >
            <CheckCircle className="h-4 w-4" />
            <span>Publish Form</span>
          </button>
        </div>
      </div>

      {/* Meta Settings */}
      <div className="glass-panel p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-brand-400" />
          <span>Form Configuration</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Form Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
              placeholder="e.g., Household Socio-Economic Health Survey"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Assign to Project Workspace</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Description & Field Instructions</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none"
            placeholder="Field protocol guidelines, consent notices, and instructions for field collectors..."
          />
        </div>
      </div>

      {/* Dynamic Fields List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <span>Dynamic Schema Fields ({fields.length})</span>
          </h3>
          <button
            type="button"
            onClick={addField}
            className="flex items-center gap-1.5 rounded-lg bg-brand-500/10 border border-brand-500/30 px-3 py-1.5 text-xs font-semibold text-brand-400 hover:bg-brand-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>Add Field</span>
          </button>
        </div>

        <div className="space-y-3">
          {fields.map((field, idx) => (
            <div key={idx} className="glass-panel p-5 space-y-3 border-l-4 border-l-brand-500">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-brand-400">Field #{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                    title="Move Up"
                  >
                    <MoveUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                    title="Move Down"
                  >
                    <MoveDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="p-1 text-slate-400 hover:text-rose-400 ml-2"
                    title="Delete Field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Display Label</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, 'label', e.target.value)}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                    placeholder="e.g. Annual Income"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Database Column Name</label>
                  <input
                    type="text"
                    value={field.name}
                    onChange={(e) => {
                      updateField(idx, 'name', e.target.value);
                      updateField(idx, 'nameEdited', true);
                    }}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white font-mono focus:border-brand-500 focus:outline-none"
                    placeholder="e.g. annual_income"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Field Type</label>
                  <select
                    value={field.field_type}
                    onChange={(e) => updateField(idx, 'field_type', e.target.value)}
                    className="w-full rounded border border-slate-700 bg-dark-850 p-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Conditional rules based on type */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={field.is_required}
                    onChange={(e) => updateField(idx, 'is_required', e.target.checked)}
                    className="rounded border-slate-700 bg-dark-850 text-brand-500 focus:ring-0"
                  />
                  <span>Required Field</span>
                </label>

                {['number', 'decimal'].includes(field.field_type) && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Min:</span>
                    <input
                      type="number"
                      value={field.validation_rules?.min ?? ''}
                      onChange={(e) => updateValidationRule(idx, 'min', e.target.value ? Number(e.target.value) : undefined)}
                      className="w-20 rounded border border-slate-700 bg-dark-850 p-1 text-xs text-white"
                      placeholder="e.g. 0"
                    />
                    <span className="text-slate-400">Max:</span>
                    <input
                      type="number"
                      value={field.validation_rules?.max ?? ''}
                      onChange={(e) => updateValidationRule(idx, 'max', e.target.value ? Number(e.target.value) : undefined)}
                      className="w-20 rounded border border-slate-700 bg-dark-850 p-1 text-xs text-white"
                      placeholder="e.g. 100000"
                    />
                  </div>
                )}

                {['single_select', 'multi_select'].includes(field.field_type) && (
                  <div className="flex-1 min-w-[280px]">
                    <label className="block text-[11px] text-slate-400 mb-0.5">Dropdown Options (Comma separated):</label>
                    <input
                      type="text"
                      value={(field.validation_rules?.options || []).join(', ')}
                      onChange={(e) => handleOptionsChange(idx, e.target.value)}
                      className="w-full rounded border border-slate-700 bg-dark-850 p-1.5 text-xs text-white"
                      placeholder="Option 1, Option 2, Option 3"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addField}
          className="w-full py-3 border-2 border-dashed border-slate-800 rounded-xl text-xs font-semibold text-slate-400 hover:border-slate-700 hover:text-slate-200 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Another Field to Schema</span>
        </button>
      </div>
    </div>
  );
};
