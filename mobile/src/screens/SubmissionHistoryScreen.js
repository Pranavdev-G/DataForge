import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { offlineStorage } from '../storage/offlineQueue';

export default function SubmissionHistoryScreen() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const h = await offlineStorage.getHistory();
      setHistory(h || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={history}
        keyExtractor={(item, index) => item.id || String(index)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadHistory} tintColor="#38bdf8" />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Submission History</Text>
            <Text style={styles.subtitle}>Records captured and synchronized from this device</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{item.formTitle || 'Field Submission'}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>✓ SYNCED</Text>
              </View>
            </View>

            <Text style={styles.metaText}>
              Synced At: {item.syncedAt ? new Date(item.syncedAt).toLocaleString() : 'Recent'}
            </Text>

            <View style={styles.dataPreview}>
              <Text style={styles.dataText} numberOfLines={2}>
                {JSON.stringify(item.data)}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No submission history available yet.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', padding: 16 },
  header: { marginBottom: 16, paddingTop: 6 },
  title: { color: '#f8fafc', fontSize: 22, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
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
  badge: { backgroundColor: '#064e3b', paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 },
  badgeText: { color: '#34d399', fontSize: 10, fontWeight: '700' },
  metaText: { color: '#64748b', fontSize: 11, marginTop: 4 },
  dataPreview: { backgroundColor: '#1e293b', padding: 8, borderRadius: 6, marginTop: 8 },
  dataText: { color: '#cbd5e1', fontSize: 11, fontFamily: 'monospace' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#64748b', fontSize: 14 },
});
