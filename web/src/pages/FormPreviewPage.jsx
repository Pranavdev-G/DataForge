import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import { Toast } from '../components/Toast';
import {
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Database,
  ArrowRight,
  RefreshCw,
  Send,
  Sparkles
} from 'lucide-react';

export const FormPreviewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [converting, setConverting] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [toast, setToast] = useState(null);

  const fetchForm = async () => {
    try {
      const res = await ApiService.getForm(id);
      if (res.success) {
        setForm(res.form);
        const initial = {};
        res.form.fields?.forEach(f => {
          initial[f.name] = f.field_type === 'boolean' ? false : (f.field_type === 'multi_select' ? [] : '');
        });
        setFormData(initial);
      }
    } catch (err) {
      console.error('Failed to load form:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForm();
  }, [id]);

  const handleChange = (fieldName, value) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
  };

  const handleMultiSelectToggle = (fieldName, option) => {
    const current = formData[fieldName] || [];
    if (current.includes(option)) {
      handleChange(fieldName, current.filter(item => item !== option));
    } else {
      handleChange(fieldName, [...current, option]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setValidationErrors([]);

    try {
      const res = await ApiService.submitRecord(id, formData);
      if (res.success) {
        if (res.is_valid) {
          setToast({ type: 'success', message: 'Field record submitted and validated successfully!' });
          // Reset form inputs
          const resetData = {};
          form.fields?.forEach(f => {
            resetData[f.name] = f.field_type === 'boolean' ? false : (f.field_type === 'multi_select' ? [] : '');
          });
          setFormData(resetData);
          fetchForm();
        } else {
          setValidationErrors(res.validation_errors || []);
          setToast({ type: 'error', message: 'Record contains schema validation errors. Check highlighted fields.' });
        }
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertToDataset = async () => {
    if (!form || form.submission_count === 0) {
      alert('At least one submission is required to create a dataset.');
      return;
    }

    setConverting(true);
    try {
      const res = await ApiService.createDatasetFromForm(form.id, `${form.title} Dataset`);
      if (res.success) {
        navigate(`/datasets/${res.dataset.id}`);
      }
    } catch (err) {
      alert(err.message || 'Failed to convert submissions into dataset.');
    } finally {
      setConverting(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading dynamic form...</div>;
  }

  if (!form) {
    return <div className="py-20 text-center text-xs text-rose-400">Form not found</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <Link to="/forms" className="hover:text-white">Forms</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-200">{form.title}</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{form.title}</h1>
            <p className="mt-1 text-xs text-slate-400">{form.description}</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleConvertToDataset}
              disabled={converting || form.submission_count === 0}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-600/20 hover:bg-cyan-500 disabled:opacity-40"
              title="Convert collected records into an analytical Parquet dataset"
            >
              <Database className="h-4 w-4" />
              <span>{converting ? 'Converting...' : `Convert to Dataset (${form.submission_count})`}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Validation Errors Box */}
      {validationErrors.length > 0 && (
        <div className="glass-panel border-rose-500/40 bg-rose-950/20 p-4 space-y-2">
          <div className="flex items-center gap-2 text-rose-400 text-xs font-bold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Server-side Data Ingestion Validation Errors:</span>
          </div>
          <ul className="list-disc list-inside text-xs text-rose-300 space-y-1 pl-2">
            {validationErrors.map((err, i) => (
              <li key={i}><strong>{err.field_label || err.field_name}:</strong> {err.error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Dynamic Form Card */}
      <form onSubmit={handleSubmit} className="glass-panel p-8 space-y-6">
        <div className="space-y-4">
          {form.fields?.map((field) => {
            const fieldError = validationErrors.find(e => e.field_name === field.name);
            const rules = field.validation_rules || {};

            return (
              <div key={field.id || field.name} className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {field.label}
                  {field.is_required && <span className="text-rose-400 ml-1">*</span>}
                </label>

                {/* Text & Long Text */}
                {field.field_type === 'text' && (
                  <input
                    type="text"
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                    placeholder={`Enter ${field.label.toLowerCase()}...`}
                  />
                )}

                {field.field_type === 'long_text' && (
                  <textarea
                    rows={3}
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                    placeholder={`Enter ${field.label.toLowerCase()}...`}
                  />
                )}

                {/* Number & Decimal */}
                {(field.field_type === 'number' || field.field_type === 'decimal') && (
                  <input
                    type="number"
                    step={field.field_type === 'decimal' ? '0.01' : '1'}
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                    placeholder={rules.min !== undefined && rules.max !== undefined ? `Range: ${rules.min} to ${rules.max}` : 'Enter numerical value...'}
                  />
                )}

                {/* Email */}
                {field.field_type === 'email' && (
                  <input
                    type="email"
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                    placeholder="user@example.com"
                  />
                )}

                {/* Date */}
                {field.field_type === 'date' && (
                  <input
                    type="date"
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                  />
                )}

                {/* Single Select */}
                {field.field_type === 'single_select' && (
                  <select
                    required={field.is_required}
                    value={formData[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={`w-full rounded-lg border ${fieldError ? 'border-rose-500' : 'border-slate-700'} bg-dark-850 p-2.5 text-xs text-white focus:border-brand-500 focus:outline-none`}
                  >
                    <option value="">-- Select an option --</option>
                    {(rules.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {/* Multi Select */}
                {field.field_type === 'multi_select' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(rules.options || []).map((opt) => {
                      const isSelected = (formData[field.name] || []).includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleMultiSelectToggle(field.name, opt)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                              : 'border-slate-700 bg-dark-850 text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Boolean */}
                {field.field_type === 'boolean' && (
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(formData[field.name])}
                      onChange={(e) => handleChange(field.name, e.target.checked)}
                      className="rounded border-slate-700 bg-dark-850 text-brand-500 focus:ring-0"
                    />
                    <span className="text-xs text-slate-300">Yes / Affirmative</span>
                  </label>
                )}

                {fieldError && (
                  <p className="text-[11px] text-rose-400">{fieldError.error}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-400 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Submitting & Validating...' : 'Submit Field Record'}</span>
          </button>
        </div>
      </form>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};
