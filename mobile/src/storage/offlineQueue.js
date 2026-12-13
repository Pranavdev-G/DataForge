import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = '@dataforge_offline_queue';
const HISTORY_KEY = '@dataforge_submission_history';
const FORMS_CACHE_KEY = '@dataforge_forms_cache';

export const offlineStorage = {
  // Enqueue an offline submission
  async enqueueSubmission(submission) {
    try {
      const queue = await this.getQueue();
      const item = {
        id: 'local_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        ...submission,
        status: 'pending', // pending, syncing, failed, synced
        queuedAt: new Date().toISOString(),
        retryCount: 0,
        errorMessage: null,
      };
      queue.push(item);
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      return item;
    } catch (e) {
      console.error('Failed to enqueue submission', e);
      throw e;
    }
  },

  // Get all pending submissions
  async getQueue() {
    try {
      const data = await AsyncStorage.getItem(QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to read offline queue', e);
      return [];
    }
  },

  // Remove or mark an item as synced
  async markAsSynced(localId, serverId) {
    try {
      const queue = await this.getQueue();
      const updatedQueue = queue.filter(item => item.id !== localId);
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(updatedQueue));

      // Append to submission history
      const history = await this.getHistory();
      const item = queue.find(q => q.id === localId);
      if (item) {
        history.unshift({
          ...item,
          serverId,
          status: 'synced',
          syncedAt: new Date().toISOString()
        });
        // Keep max 200 history records locally
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 200)));
      }
    } catch (e) {
      console.error('Failed to update synced item', e);
    }
  },

  // Mark submission as failed with error details
  async markAsFailed(localId, errorMessage) {
    try {
      const queue = await this.getQueue();
      const updated = queue.map(item => {
        if (item.id === localId) {
          return {
            ...item,
            status: 'failed',
            retryCount: (item.retryCount || 0) + 1,
            errorMessage,
            failedAt: new Date().toISOString()
          };
        }
        return item;
      });
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to mark item as failed', e);
    }
  },

  // Get local submission history
  async getHistory() {
    try {
      const data = await AsyncStorage.getItem(HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to read submission history', e);
      return [];
    }
  },

  // Cache forms for offline access
  async cacheForms(forms) {
    try {
      await AsyncStorage.setItem(FORMS_CACHE_KEY, JSON.stringify({
        updatedAt: new Date().toISOString(),
        forms
      }));
    } catch (e) {
      console.error('Failed to cache forms', e);
    }
  },

  // Get cached forms
  async getCachedForms() {
    try {
      const data = await AsyncStorage.getItem(FORMS_CACHE_KEY);
      return data ? JSON.parse(data) : { updatedAt: null, forms: [] };
    } catch (e) {
      console.error('Failed to load cached forms', e);
      return { updatedAt: null, forms: [] };
    }
  },

  // Clear all local queue
  async clearQueue() {
    await AsyncStorage.removeItem(QUEUE_KEY);
  }
};
