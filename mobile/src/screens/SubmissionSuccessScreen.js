import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function SubmissionSuccessScreen({ route, navigation }) {
  const { isOffline, formTitle, note } = route.params || {};

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{isOffline ? '⚡' : '✓'}</Text>
      </View>

      <Text style={styles.title}>
        {isOffline ? 'Saved Offline' : 'Submission Successful!'}
      </Text>

      <Text style={styles.subtitle}>
        {isOffline
          ? 'Record saved safely in local storage queue. It will automatically upload when network connectivity returns.'
          : 'Your record has been validated and ingested into the DataForge research dataset.'}
      </Text>

      {note && (
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>{note}</Text>
        </View>
      )}

      <View style={styles.detailsCard}>
        <Text style={styles.detailLabel}>Form: <Text style={styles.detailVal}>{formTitle || 'Field Form'}</Text></Text>
        <Text style={styles.detailLabel}>Status: <Text style={[styles.detailVal, isOffline ? styles.offlineVal : styles.onlineVal]}>
          {isOffline ? 'Queued for Sync' : 'Ingested Online'}
        </Text></Text>
        <Text style={styles.detailLabel}>Timestamp: <Text style={styles.detailVal}>{new Date().toLocaleTimeString()}</Text></Text>
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.btnPrimaryText}>+ Collect Another Record</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnSec}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.btnSecText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', padding: 24, justifyContent: 'center', alignItems: 'center' },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#064e3b',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  icon: { fontSize: 36, color: '#34d399' },
  title: { color: '#f8fafc', fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#94a3b8', fontSize: 13, textAlign: 'center', lineHeight: 18, marginBottom: 20 },
  noteBox: {
    backgroundColor: '#3b2f05',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eab308',
    marginBottom: 16,
    width: '100%',
  },
  noteText: { color: '#fef08a', fontSize: 12, textAlign: 'center' },
  detailsCard: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    width: '100%',
    marginBottom: 24,
  },
  detailLabel: { color: '#64748b', fontSize: 13, marginBottom: 6 },
  detailVal: { color: '#e2e8f0', fontWeight: '700' },
  offlineVal: { color: '#f59e0b' },
  onlineVal: { color: '#10b981' },
  btnRow: { width: '100%', gap: 10 },
  btnPrimary: {
    backgroundColor: '#38bdf8',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  btnSec: {
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  btnSecText: { color: '#cbd5e1', fontSize: 14, fontWeight: '600' },
});
