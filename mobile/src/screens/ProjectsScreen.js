import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { mobileApi } from '../services/api';

export default function ProjectsScreen({ navigation }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await mobileApi.getProjects();
      setProjects(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchProjects} tintColor="#38bdf8" />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Research Projects</Text>
            <Text style={styles.subtitle}>Select a project to view collection forms</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('Forms', { projectId: item.id, projectName: item.name })}
          >
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.description || 'No description provided.'}
              </Text>
              <View style={styles.badgeRow}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.forms_count || 0} Forms</Text>
                </View>
                <View style={[styles.badge, styles.badgeSec]}>
                  <Text style={styles.badgeTextSec}>{item.status || 'Active'}</Text>
                </View>
              </View>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No assigned projects available.</Text>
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
  badgeText: { color: '#38bdf8', fontSize: 11, fontWeight: '700' },
  badgeSec: { backgroundColor: '#064e3b' },
  badgeTextSec: { color: '#34d399', fontSize: 11, fontWeight: '700' },
  arrow: { color: '#38bdf8', fontSize: 20, fontWeight: '700' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#64748b', fontSize: 14 },
});
