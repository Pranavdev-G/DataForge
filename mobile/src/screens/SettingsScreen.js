import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { getBaseUrl, setBaseUrl } from '../services/api';
import { offlineStorage } from '../storage/offlineQueue';

export default function SettingsScreen() {
  const [apiUrl, setApiUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const url = await getBaseUrl();
    setApiUrl(url);
  };

  const handleSaveUrl = async () => {
    if (!apiUrl) return;
    setSaving(true);
    try {
      await setBaseUrl(apiUrl.trim());
      Alert.alert('Saved', 'API Endpoint updated successfully.');
    } catch {
      Alert.alert('Error', 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    Alert.alert('Clear Cache', 'Clear all cached forms and schema metadata?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        onPress: async () => {
          await offlineStorage.cacheForms([]);
          Alert.alert('Success', 'Local form cache cleared.');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Collector Settings</Text>
        <Text style={styles.subtitle}>Configure networking, endpoints, and storage</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Backend Connection</Text>
        <Text style={styles.label}>REST API Base URL</Text>
        <TextInput
          style={styles.input}
          value={apiUrl}
          onChangeText={setApiUrl}
          placeholder="http://10.0.2.2:5000/api"
          placeholderTextColor="#475569"
          autoCapitalize="none"
        />
        <Text style={styles.helpText}>
          Use 10.0.2.2 for Android Emulator, or your local machine's LAN IP (e.g. http://192.168.1.100:5000/api) for physical devices.
        </Text>

        <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveUrl}>
          <Text style={styles.btnPrimaryText}>Save Endpoint</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Offline Storage</Text>
        <TouchableOpacity style={styles.btnSec} onPress={handleClearCache}>
          <Text style={styles.btnSecText}>Purge Form Schema Cache</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', padding: 16 },
  header: { marginBottom: 20, paddingTop: 6 },
  title: { color: '#f8fafc', fontSize: 22, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  section: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  sectionTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  label: { color: '#94a3b8', fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 8,
  },
  helpText: { color: '#64748b', fontSize: 11, lineHeight: 16, marginBottom: 12 },
  btnPrimary: {
    backgroundColor: '#38bdf8',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#0f172a', fontSize: 13, fontWeight: '700' },
  btnSec: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  btnSecText: { color: '#e2e8f0', fontSize: 13, fontWeight: '600' },
});
