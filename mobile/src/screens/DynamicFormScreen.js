import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Alert,
} from 'react-native';
import { mobileApi } from '../services/api';
import { offlineStorage } from '../storage/offlineQueue';

export default function DynamicFormScreen({ route, navigation }) {
  const { formId, formTitle } = route.params;
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  useEffect(() => {
    loadForm();
  }, [formId]);

  const loadForm = async () => {
    setLoading(true);
    try {
      const f = await mobileApi.getForm(formId);
      setForm(f);
      // Initialize defaults
      const initial = {};
      f.fields?.forEach(field => {
        if (field.field_type === 'boolean') {
          initial[field.name] = field.validation_rules?.default || false;
        } else if (field.field_type === 'multi_select') {
          initial[field.name] = [];
        } else {
          initial[field.name] = '';
        }
      });
      setFormData(initial);
    } catch (err) {
      console.warn('Network error loading form, checking cache', err);
      // Fallback cache check
      const cache = await offlineStorage.getCachedForms();
      const cached = cache.forms?.find(item => item.id === formId);
      if (cached) {
        setForm(cached);
        setIsOfflineMode(true);
      } else {
        Alert.alert('Error', 'Unable to fetch form schema and no offline copy is cached.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (fieldName, value) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) {
      setErrors(prev => ({ ...prev, [fieldName]: null }));
    }
  };

  const handleMultiSelectToggle = (fieldName, option) => {
    setFormData(prev => {
      const current = prev[fieldName] || [];
      const updated = current.includes(option)
        ? current.filter(o => o !== option)
        : [...current, option];
      return { ...prev, [fieldName]: updated };
    });
  };

  const validate = () => {
    const errs = {};
    if (!form?.fields) return false;

    for (const field of form.fields) {
      const val = formData[field.name];

      // Required check
      if (field.is_required && (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0))) {
        errs[field.name] = `${field.label || field.name} is required.`;
        continue;
      }

      if (val !== undefined && val !== null && val !== '') {
        // Number / Decimal validation
        if (field.field_type === 'number' || field.field_type === 'decimal') {
          const num = Number(val);
          if (isNaN(num)) {
            errs[field.name] = 'Must be a valid numeric value.';
          } else {
            if (field.validation_rules?.min !== undefined && num < field.validation_rules.min) {
              errs[field.name] = `Must be at least ${field.validation_rules.min}`;
            }
            if (field.validation_rules?.max !== undefined && num > field.validation_rules.max) {
              errs[field.name] = `Must be at most ${field.validation_rules.max}`;
            }
          }
        }

        // Email validation
        if (field.field_type === 'email') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(String(val))) {
            errs[field.name] = 'Must be a valid email address.';
          }
        }
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      Alert.alert('Validation Error', 'Please check the form for errors before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      if (isOfflineMode) {
        // Save to offline queue directly
        await offlineStorage.enqueueSubmission({
          formId: form.id,
          formTitle: form.title,
          data: formData,
        });
        navigation.navigate('SubmissionSuccess', {
          isOffline: true,
          formTitle: form.title,
        });
      } else {
        try {
          // Attempt online submission
          await mobileApi.submitFormDirect(form.id, formData);
          navigation.navigate('SubmissionSuccess', {
            isOffline: false,
            formTitle: form.title,
          });
        } catch (netErr) {
          // If network failed during online submit, seamlessly queue offline
          await offlineStorage.enqueueSubmission({
            formId: form.id,
            formTitle: form.title,
            data: formData,
          });
          navigation.navigate('SubmissionSuccess', {
            isOffline: true,
            formTitle: form.title,
            note: 'Stored offline due to connection error.'
          });
        }
      }
    } catch (e) {
      Alert.alert('Submission Error', e.message || 'Failed to submit record.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#38bdf8" />
        <Text style={styles.loadingText}>Loading dynamic form schema...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.formTitle}>{form?.title || formTitle}</Text>
        {form?.description ? <Text style={styles.formDesc}>{form.description}</Text> : null}
        {isOfflineMode && (
          <View style={styles.offlineBadge}>
            <Text style={styles.offlineBadgeText}>⚡ Offline Mode (Cached Schema)</Text>
          </View>
        )}
      </View>

      {/* Dynamic Fields */}
      {form?.fields?.map((field) => {
        const error = errors[field.name];

        return (
          <View key={field.id || field.name} style={styles.fieldContainer}>
            <Text style={styles.label}>
              {field.label || field.name} {field.is_required && <Text style={styles.req}>*</Text>}
            </Text>

            {/* TEXT / EMAIL / NUMBER / DECIMAL / DATE */}
            {['text', 'email', 'number', 'decimal', 'date', 'datetime'].includes(field.field_type) && (
              <TextInput
                style={[styles.input, error && styles.inputError]}
                value={String(formData[field.name] ?? '')}
                onChangeText={(text) => handleChange(field.name, text)}
                placeholder={field.validation_rules?.placeholder || `Enter ${field.label || field.name}`}
                placeholderTextColor="#475569"
                keyboardType={
                  field.field_type === 'number'
                    ? 'number-pad'
                    : field.field_type === 'decimal'
                    ? 'decimal-pad'
                    : field.field_type === 'email'
                    ? 'email-address'
                    : 'default'
                }
              />
            )}

            {/* LONG TEXT */}
            {field.field_type === 'long_text' && (
              <TextInput
                style={[styles.textArea, error && styles.inputError]}
                value={String(formData[field.name] ?? '')}
                onChangeText={(text) => handleChange(field.name, text)}
                placeholder={field.validation_rules?.placeholder || 'Enter detailed response...'}
                placeholderTextColor="#475569"
                multiline
                numberOfLines={4}
              />
            )}

            {/* BOOLEAN */}
            {field.field_type === 'boolean' && (
              <View style={styles.switchRow}>
                <Text style={styles.switchText}>
                  {formData[field.name] ? 'Yes / True' : 'No / False'}
                </Text>
                <Switch
                  value={Boolean(formData[field.name])}
                  onValueChange={(val) => handleChange(field.name, val)}
                  trackColor={{ false: '#334155', true: '#0284c7' }}
                  thumbColor={formData[field.name] ? '#38bdf8' : '#94a3b8'}
                />
              </View>
            )}

            {/* SINGLE SELECT */}
            {field.field_type === 'single_select' && (
              <View style={styles.optionsWrap}>
                {field.options?.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.optBtn,
                      formData[field.name] === opt && styles.optBtnSelected,
                    ]}
                    onPress={() => handleChange(field.name, opt)}
                  >
                    <Text
                      style={[
                        styles.optBtnText,
                        formData[field.name] === opt && styles.optBtnTextSelected,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* MULTI SELECT */}
            {field.field_type === 'multi_select' && (
              <View style={styles.optionsWrap}>
                {field.options?.map((opt) => {
                  const selected = (formData[field.name] || []).includes(opt);
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.optBtn, selected && styles.optBtnSelected]}
                      onPress={() => handleMultiSelectToggle(field.name, opt)}
                    >
                      <Text
                        style={[
                          styles.optBtnText,
                          selected && styles.optBtnTextSelected,
                        ]}
                      >
                        {selected ? '✓ ' : ''}{opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {error && <Text style={styles.errorText}>{error}</Text>}
          </View>
        );
      })}

      {/* Submit Button */}
      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#0f172a" />
        ) : (
          <Text style={styles.submitBtnText}>Submit Record</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#090d16' },
  loadingText: { color: '#94a3b8', marginTop: 12, fontSize: 13 },
  header: { marginBottom: 20 },
  formTitle: { color: '#f8fafc', fontSize: 22, fontWeight: '800' },
  formDesc: { color: '#94a3b8', fontSize: 13, marginTop: 4 },
  offlineBadge: {
    backgroundColor: '#3b2f05',
    borderColor: '#eab308',
    borderWidth: 1,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  offlineBadgeText: { color: '#fef08a', fontSize: 11, fontWeight: '700' },
  fieldContainer: {
    backgroundColor: '#0f172a',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  label: { color: '#cbd5e1', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  req: { color: '#ef4444' },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  textArea: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  inputError: { borderColor: '#ef4444' },
  errorText: { color: '#ef4444', fontSize: 11, marginTop: 4 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchText: { color: '#e2e8f0', fontSize: 14 },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  optBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  optBtnSelected: {
    backgroundColor: '#0369a1',
    borderColor: '#38bdf8',
  },
  optBtnText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
  optBtnTextSelected: { color: '#ffffff', fontWeight: '700' },
  submitBtn: {
    backgroundColor: '#38bdf8',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtnText: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
});
