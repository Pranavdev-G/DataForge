import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineStorage } from '../storage/offlineQueue';

const DEFAULT_BASE_URL = 'http://10.0.2.2:5000/api'; // Android Emulator default; customizable in settings

export const getBaseUrl = async () => {
  try {
    const saved = await AsyncStorage.getItem('@dataforge_api_url');
    return saved || DEFAULT_BASE_URL;
  } catch {
    return DEFAULT_BASE_URL;
  }
};

export const setBaseUrl = async (url) => {
  await AsyncStorage.setItem('@dataforge_api_url', url);
};

export const getToken = async () => {
  return await AsyncStorage.getItem('@dataforge_token');
};

export const setToken = async (token) => {
  if (token) {
    await AsyncStorage.setItem('@dataforge_token', token);
  } else {
    await AsyncStorage.removeItem('@dataforge_token');
  }
};

const request = async (endpoint, options = {}) => {
  const baseUrl = await getBaseUrl();
  const token = await getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'API request failed');
  }
  return data;
};

export const mobileApi = {
  // Auth
  login: async (email, password) => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.data?.token) {
      await setToken(res.data.token);
      await AsyncStorage.setItem('@dataforge_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  logout: async () => {
    await setToken(null);
    await AsyncStorage.removeItem('@dataforge_user');
  },

  getCurrentUser: async () => {
    try {
      const data = await AsyncStorage.getItem('@dataforge_user');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  // Projects & Forms
  getProjects: async () => {
    const res = await request('/projects');
    return res.data;
  },

  getProjectForms: async (projectId) => {
    const res = await request(`/projects/${projectId}/forms`);
    return res.data;
  },

  getForm: async (formId) => {
    const res = await request(`/forms/${formId}`);
    return res.data;
  },

  // Online Submission
  submitFormDirect: async (formId, data, coordinates = null) => {
    const res = await request(`/forms/${formId}/submissions`, {
      method: 'POST',
      body: JSON.stringify({
        data,
        source: 'mobile',
        coordinates,
      }),
    });
    return res.data;
  },

  // Batch Sync Queue
  syncOfflineQueue: async (onProgress = () => {}) => {
    const queue = await offlineStorage.getQueue();
    const results = { succeeded: 0, failed: 0, total: queue.length };

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const res = await request(`/forms/${item.formId}/submissions`, {
          method: 'POST',
          body: JSON.stringify({
            data: item.data,
            source: 'mobile_offline_sync',
            coordinates: item.coordinates,
            offlineCollectedAt: item.queuedAt
          }),
        });

        await offlineStorage.markAsSynced(item.id, res.data?.id);
        results.succeeded++;
      } catch (err) {
        await offlineStorage.markAsFailed(item.id, err.message);
        results.failed++;
      }
      onProgress(i + 1, queue.length);
    }

    return results;
  }
};
