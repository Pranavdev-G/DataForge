import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { mobileApi } from '../services/api';
import { offlineStorage } from '../storage/offlineQueue';

export default function FormsScreen({ route, navigation }) {
  const { projectId, projectName } = route.params;
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const data = await mobileApi.getProjectForms(projectId);
      setForms(data || []);
      // Cache for offline usage
      if (data && data.length > 0) {
        await offlineStorage.cacheForms(data);
      }
    } catch (e) {
      console.warn('Checking offline cache', e);
      const cached = await offlineStorage.getCachedForms();
      setForms(cached.forms || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, [projectId]);

  return (
    <View style={styles.container}>
      <FlatList
        data={forms}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchForms} tintColor="#38bdf8" />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.projTag}>PROJECT: {projectName?.toUpperCase()}</Text>
            <Text style={styles.title}>Data Collection Forms</Text>
            <Text style={styles.subtitle}>Choose an active form to record field data</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('DynamicForm', { formId: item.id, formTitle: item.title })}
          >
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.description || 'No description provided.'}
              </Text>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, item.is_published ? styles.badgePub : styles.badgeDraft]}>
                  <Text style={[styles.badgeText, item.is_published ? styles.badgeTextPub : styles.badgeTextDraft]}>
                    {item.is_published ? '● Published' : '○ Draft'}
                  </Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.fields?.length || 0} Fields</Text>
                </View>
              </View>
            </View>
            <Text style={styles.collectBtn}>Collect →</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No forms found in this project.</Text>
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
  projTag: { color: '#38bdf8', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { color: '#f8fafc', fontSize: 22, fontWeight: '800', marginTop: 2 },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardInfo: { flex: 1, marginRight: 12 },
  cardTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700' },
  cardDesc: { color: '#64748b', fontSize: 12, marginTop: 4 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  badge: { backgroundColor: '#1e293b', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 6 },
  badgePub: { backgroundColor: '#064e3b' },
  badgeDraft: { backgroundColor: '#3b2f05' },
  badgeText: { color: '#94a3b8', fontSize: 11, fontWeight: '700' },
  badgeTextPub: { color: '#34d399' },
  badgeTextDraft: { color: '#fef08a' },
  collectBtn: { color: '#38bdf8', fontSize: 14, fontWeight: '800' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#64748b', fontSize: 14 },
});
