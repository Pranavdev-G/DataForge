import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { offlineStorage } from '../storage/offlineQueue';
import { mobileApi } from '../services/api';

export default function PendingSyncScreen({ navigation }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const q = await offlineStorage.getQueue();
      setQueue(q || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadQueue();
    });
    return unsubscribe;
  }, [navigation]);

  const handleSyncAll = async () => {
    if (queue.length === 0) return;
    setSyncing(true);
    try {
      const results = await mobileApi.syncOfflineQueue();
      Alert.alert(
        'Synchronization Complete',
        `Succeeded: ${results.succeeded}\nFailed: ${results.failed}`
      );
      loadQueue();
    } catch (e) {
      Alert.alert('Sync Error', e.message || 'Failed to sync queue.');
    } finally {
      setSyncing(false);
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      'Confirm Clear',
      'Are you sure you want to discard all pending offline records?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Queue',
          style: 'destructive',
          onPress: async () => {
            await offlineStorage.clearQueue();
            loadQueue();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Offline Queue</Text>
          <Text style={styles.subtitle}>{queue.length} items awaiting server ingestion</Text>
        </View>
        {queue.length > 0 && (
          <TouchableOpacity
            style={styles.syncAllBtn}
            onPress={handleSyncAll}
            disabled={syncing}
          >
            {syncing ? (
              <ActivityIndicator color="#0f172a" size="small" />
            ) : (
              <Text style={styles.syncAllBtnText}>Sync All</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{item.formTitle || 'Field Form'}</Text>
              <View
                style={[
                  styles.statusBadge,
                  item.status === 'failed' ? styles.statusFailed : styles.statusPending,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    item.status === 'failed' ? styles.statusTextFailed : styles.statusTextPending,
                  ]}
                >
                  {item.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.dateText}>Queued: {new Date(item.queuedAt).toLocaleString()}</Text>

            {item.errorMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorMsg}>Error: {item.errorMessage}</Text>
              </View>
            )}

            <View style={styles.payloadBox}>
              <Text style={styles.payloadLabel}>Data Payload:</Text>
              <Text style={styles.payloadJson} numberOfLines={3}>
                {JSON.stringify(item.data, null, 2)}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>✓</Text>
              <Text style={styles.emptyTitle}>Queue is Clean</Text>
              <Text style={styles.emptyText}>All field records are synced to the DataForge database.</Text>
            </View>
          )
        }
      />

      {queue.length > 0 && (
        <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
          <Text style={styles.clearBtnText}>Discard Offline Queue</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 6,
  },
  title: { color: '#f8fafc', fontSize: 22, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  syncAllBtn: {
    backgroundColor: '#38bdf8',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  syncAllBtnText: { color: '#0f172a', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 14,
    marginBottom: 10,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '700' },
  statusBadge: { paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 },
  statusPending: { backgroundColor: '#3b2f05' },
  statusFailed: { backgroundColor: '#450a0a' },
  statusText: { fontSize: 10, fontWeight: '700' },
  statusTextPending: { color: '#fef08a' },
  statusTextFailed: { color: '#fca5a5' },
  dateText: { color: '#64748b', fontSize: 11, marginTop: 4 },
  errorBox: {
    backgroundColor: '#1f1315',
    padding: 6,
    borderRadius: 6,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#7f1d1d',
  },
  errorMsg: { color: '#f87171', fontSize: 11 },
  payloadBox: { backgroundColor: '#1e293b', padding: 8, borderRadius: 6, marginTop: 8 },
  payloadLabel: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginBottom: 2 },
  payloadJson: { color: '#cbd5e1', fontSize: 11, fontFamily: 'monospace' },
  empty: { padding: 40, alignItems: 'center' },
  emptyIcon: { fontSize: 36, color: '#10b981', marginBottom: 8 },
  emptyTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700' },
  emptyText: { color: '#64748b', fontSize: 13, marginTop: 4, textAlign: 'center' },
  clearBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  clearBtnText: { color: '#ef4444', fontSize: 13, fontWeight: '600' },
});
