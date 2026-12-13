import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { mobileApi } from '../services/api';
import { offlineStorage } from '../storage/offlineQueue';

export default function HomeScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [queueCount, setQueueCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const u = await mobileApi.getCurrentUser();
      setUser(u);
      const queue = await offlineStorage.getQueue();
      setQueueCount(queue.length);
      const history = await offlineStorage.getHistory();
      setHistoryCount(history.length);

      try {
        const pList = await mobileApi.getProjects();
        setProjects(pList || []);
      } catch {
        // Fallback to offline cached data if server is unreachable
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const results = await mobileApi.syncOfflineQueue();
      alert(`Sync Complete: ${results.succeeded} uploaded, ${results.failed} failed.`);
      loadData();
    } catch (e) {
      alert(`Sync failed: ${e.message}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor="#38bdf8" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerSub}>DATAFORGE FIELD COLLECTOR</Text>
        <Text style={styles.headerTitle}>Welcome, {user?.name || 'Collector'}</Text>
        <Text style={styles.headerRole}>Role: {user?.role?.toUpperCase() || 'DATA COLLECTOR'}</Text>
      </View>

      {/* Sync Status Banner */}
      <View style={[styles.syncCard, queueCount > 0 ? styles.syncPending : styles.syncClean]}>
        <View>
          <Text style={styles.syncTitle}>
            {queueCount > 0 ? `⚠️ ${queueCount} Submissions Pending Sync` : '✓ All Submissions Synchronized'}
          </Text>
          <Text style={styles.syncDesc}>
            {queueCount > 0
              ? 'Stored offline on this device. Sync when online.'
              : 'Device is up to date with the server.'}
          </Text>
        </View>
        {queueCount > 0 && (
          <TouchableOpacity
            style={styles.syncBtn}
            disabled={syncing}
            onPress={handleSyncAll}
          >
            {syncing ? (
              <ActivityIndicator color="#0f172a" size="small" />
            ) : (
              <Text style={styles.syncBtnText}>Sync Now</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Metric Cards */}
      <View style={styles.grid}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('PendingSync')}
        >
          <Text style={styles.cardNum}>{queueCount}</Text>
          <Text style={styles.cardLabel}>Pending Sync</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('SubmissionHistory')}
        >
          <Text style={styles.cardNum}>{historyCount}</Text>
          <Text style={styles.cardLabel}>Local History</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity
          style={styles.actionBtnPrimary}
          onPress={() => navigation.navigate('Projects')}
        >
          <Text style={styles.actionBtnPrimaryText}>+ Start New Data Collection</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={() => navigation.navigate('PendingSync')}
        >
          <Text style={styles.actionBtnSecondaryText}>View Offline Submission Queue ({queueCount})</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={() => navigation.navigate('SubmissionHistory')}
        >
          <Text style={styles.actionBtnSecondaryText}>View Submission History</Text>
        </TouchableOpacity>
      </View>

      {/* Available Projects */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Assigned Projects ({projects.length})</Text>
        {projects.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active projects found or offline mode active.</Text>
          </View>
        ) : (
          projects.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.projectCard}
              onPress={() => navigation.navigate('Forms', { projectId: p.id, projectName: p.name })}
            >
              <View>
                <Text style={styles.projectName}>{p.name}</Text>
                <Text style={styles.projectDesc} numberOfLines={1}>{p.description || 'No description'}</Text>
              </View>
              <Text style={styles.chevron}>→</Text>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', padding: 16 },
  header: { marginBottom: 20, paddingTop: 10 },
  headerSub: { color: '#38bdf8', fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  headerTitle: { color: '#f8fafc', fontSize: 24, fontWeight: '800' },
  headerRole: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  syncCard: {
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderWidth: 1,
  },
  syncPending: { backgroundColor: '#1e1b4b', borderColor: '#f59e0b' },
  syncClean: { backgroundColor: '#0f172a', borderColor: '#10b981' },
  syncTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '700', marginBottom: 2 },
  syncDesc: { color: '#94a3b8', fontSize: 11 },
  syncBtn: {
    backgroundColor: '#38bdf8',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  syncBtnText: { color: '#0f172a', fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  card: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  cardNum: { color: '#38bdf8', fontSize: 28, fontWeight: '800' },
  cardLabel: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  section: { marginBottom: 24 },
  sectionTitle: { color: '#cbd5e1', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  actionBtnPrimary: {
    backgroundColor: '#0284c7',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  actionBtnPrimaryText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  actionBtnSecondary: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 8,
  },
  actionBtnSecondaryText: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  projectCard: {
    backgroundColor: '#0f172a',
    padding: 14,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 8,
  },
  projectName: { color: '#f8fafc', fontSize: 14, fontWeight: '700' },
  projectDesc: { color: '#64748b', fontSize: 12, marginTop: 2, maxWidth: 260 },
  chevron: { color: '#38bdf8', fontSize: 18, fontWeight: '700' },
  emptyCard: {
    padding: 20,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  emptyText: { color: '#64748b', fontSize: 13 },
});
