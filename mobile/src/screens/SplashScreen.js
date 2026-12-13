import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { getToken } from '../services/api';

export default function SplashScreen({ onFinish }) {
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await getToken();
      setTimeout(() => {
        onFinish(!!token);
      }, 1000);
    } catch {
      onFinish(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoBox}>
        <Text style={styles.logo}>⚡</Text>
      </View>
      <Text style={styles.title}>DATAFORGE</Text>
      <Text style={styles.subtitle}>FIELD DATA COLLECTION PLATFORM</Text>
      <ActivityIndicator size="small" color="#38bdf8" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', justifyContent: 'center', alignItems: 'center' },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#0284c7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logo: { fontSize: 32, color: '#38bdf8' },
  title: { color: '#f8fafc', fontSize: 26, fontWeight: '900', letterSpacing: 2 },
  subtitle: { color: '#38bdf8', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 4 },
  loader: { marginTop: 24 },
});
