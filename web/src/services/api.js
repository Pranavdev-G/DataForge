const API_BASE_URL = '/api';

class ApiService {
  static getToken() {
    return localStorage.getItem('dataforge_token');
  }

  static setToken(token) {
    localStorage.setItem('dataforge_token', token);
  }

  static removeToken() {
    localStorage.removeItem('dataforge_token');
  }

  static async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMsg = data?.error?.message || response.statusText || 'An error occurred';
        throw new Error(errorMsg);
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // --- Auth Endpoints ---
  static async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) {
      this.setToken(res.token);
    }
    return res;
  }

  static async register(userData) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (res.token) {
      this.setToken(res.token);
    }
    return res;
  }

  static async getMe() {
    return this.request('/auth/me');
  }

  // --- Project Endpoints ---
  static async getProjects() {
    return this.request('/projects');
  }

  static async getProject(id) {
    return this.request(`/projects/${id}`);
  }

  static async createProject(projectData) {
    return this.request('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
  }

  static async updateProject(id, projectData) {
    return this.request(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    });
  }

  static async deleteProject(id) {
    return this.request(`/projects/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Form Endpoints ---
  static async getForms(projectId = null) {
    const query = projectId ? `?project_id=${projectId}` : '';
    return this.request(`/forms${query}`);
  }

  static async getForm(id) {
    return this.request(`/forms/${id}`);
  }

  static async createForm(formData) {
    return this.request('/forms', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
  }

  static async updateForm(id, formData) {
    return this.request(`/forms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(formData),
    });
  }

  static async publishForm(id) {
    return this.request(`/forms/${id}/publish`, { method: 'POST' });
  }

  static async archiveForm(id) {
    return this.request(`/forms/${id}/archive`, { method: 'POST' });
  }

  // --- Submission Endpoints ---
  static async submitRecord(formId, recordData) {
    return this.request('/submissions', {
      method: 'POST',
      body: JSON.stringify({ form_id: formId, data: recordData }),
    });
  }

  static async syncSubmissions(submissions) {
    return this.request('/submissions/sync', {
      method: 'POST',
      body: JSON.stringify({ submissions }),
    });
  }

  static async getSubmissions(formId = null, page = 1, limit = 50) {
    let query = `?page=${page}&limit=${limit}`;
    if (formId) query += `&form_id=${formId}`;
    return this.request(`/submissions${query}`);
  }

  // --- Dataset Endpoints ---
  static async getDatasets(projectId = null) {
    const query = projectId ? `?project_id=${projectId}` : '';
    return this.request(`/datasets${query}`);
  }

  static async getDataset(id) {
    return this.request(`/datasets/${id}`);
  }

  static async uploadDataset(formData) {
    return this.request('/datasets/upload', {
      method: 'POST',
      body: formData,
    });
  }

  static async generateSyntheticDataset(params) {
    return this.request('/datasets/generate-synthetic', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  static async createDatasetFromForm(formId, name) {
    return this.request('/datasets/from-form', {
      method: 'POST',
      body: JSON.stringify({ form_id: formId, name }),
    });
  }

  static async getDatasetRecords(datasetId, params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/datasets/${datasetId}/records?${query}`);
  }

  // --- Cleaning Endpoints ---
  static async getDatasetProfile(datasetId, versionId = null) {
    const query = versionId ? `?version_id=${versionId}` : '';
    return this.request(`/cleaning/${datasetId}/profile${query}`);
  }

  static async applyCleaning(datasetId, operations) {
    return this.request(`/cleaning/${datasetId}/clean`, {
      method: 'POST',
      body: JSON.stringify({ operations }),
    });
  }

  static async getCleaningLogs(datasetId) {
    return this.request(`/cleaning/${datasetId}/cleaning-logs`);
  }

  // --- Analytics & ML Endpoints ---
  static async getDescriptiveStats(datasetId, versionId = null) {
    const query = versionId ? `?version_id=${versionId}` : '';
    return this.request(`/analytics/${datasetId}/descriptive${query}`);
  }

  static async getCorrelations(datasetId, versionId = null, method = 'pearson') {
    let query = `?method=${method}`;
    if (versionId) query += `&version_id=${versionId}`;
    return this.request(`/analytics/${datasetId}/correlations${query}`);
  }

  static async getChartRecommendations(datasetId, versionId = null) {
    const query = versionId ? `?version_id=${versionId}` : '';
    return this.request(`/analytics/${datasetId}/recommendations${query}`);
  }

  static async getChartData(datasetId, chartConfig) {
    return this.request(`/analytics/${datasetId}/chart-data`, {
      method: 'POST',
      body: JSON.stringify(chartConfig),
    });
  }

  static async runHypothesisTest(datasetId, testConfig) {
    return this.request(`/analytics/${datasetId}/hypothesis-test`, {
      method: 'POST',
      body: JSON.stringify(testConfig),
    });
  }

  static async trainMLModel(datasetId, mlConfig) {
    return this.request(`/analytics/${datasetId}/ml-train`, {
      method: 'POST',
      body: JSON.stringify(mlConfig),
    });
  }

  static async getInsights(datasetId, versionId = null) {
    const query = versionId ? `?version_id=${versionId}` : '';
    return this.request(`/analytics/${datasetId}/insights${query}`);
  }

  // --- Processing Engine Endpoints ---
  static async getJobs(datasetId = null) {
    const query = datasetId ? `?dataset_id=${datasetId}` : '';
    return this.request(`/processing/jobs${query}`);
  }

  static async getJob(id) {
    return this.request(`/processing/jobs/${id}`);
  }

  static async runChunkProcess(datasetId, chunkSize = 50000) {
    return this.request('/processing/chunk-process', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, chunk_size: chunkSize }),
    });
  }

  static async runSparkProcess(datasetId, groupByCol, aggCol) {
    return this.request('/processing/spark-process', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, group_by_col: groupByCol, agg_col: aggCol }),
    });
  }

  // --- Reports Endpoints ---
  static async getReports(projectId = null) {
    const query = projectId ? `?project_id=${projectId}` : '';
    return this.request(`/reports${query}`);
  }

  static async generateReport(datasetId, title = null, versionId = null) {
    return this.request('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, title, version_id: versionId }),
    });
  }
}

export default ApiService;
