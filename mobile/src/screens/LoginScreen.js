import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { mobileApi } from '../services/api';

export default function LoginScreen({ navigation, onLoginSuccess }) {
  const [email, setEmail] = useState('collector@dataforge.io');
  const [password, setPassword] = useState('collector123');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Validation', 'Please enter email and password.');
      return;
    }

    setLoading(true);
    try {
      await mobileApi.login(email, password);
      onLoginSuccess();
    } catch (e) {
      Alert.alert('Login Failed', e.message || 'Invalid credentials or network unreachable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>⚡</Text>
        </View>

        <Text style={styles.brandTitle}>DATAFORGE</Text>
        <Text style={styles.brandSub}>FIELD DATA COLLECTOR</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="collector@dataforge.io"
            placeholderTextColor="#475569"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor="#475569"
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.loginBtn}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0f172a" />
            ) : (
              <Text style={styles.loginBtnText}>Sign In to Mobile Collector</Text>
            )}
          </TouchableOpacity>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Default Test Credentials:</Text>
            <Text style={styles.demoText}>Collector: collector@dataforge.io / collector123</Text>
            <Text style={styles.demoText}>Researcher: researcher@dataforge.io / researcher123</Text>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16', justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  logoBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#0369a1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoText: { fontSize: 24, color: '#38bdf8' },
  brandTitle: { color: '#f8fafc', fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  brandSub: { color: '#38bdf8', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 24 },
  form: { width: '100%' },
  label: { color: '#94a3b8', fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 14,
  },
  loginBtn: {
    backgroundColor: '#38bdf8',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  loginBtnText: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
  demoBox: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  demoTitle: { color: '#38bdf8', fontSize: 11, fontWeight: '700', marginBottom: 2 },
  demoText: { color: '#94a3b8', fontSize: 11 },
});
