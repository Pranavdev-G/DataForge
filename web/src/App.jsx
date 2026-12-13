import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { Dashboard } from './pages/Dashboard';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { FormsListPage } from './pages/FormsListPage';
import { FormBuilderPage } from './pages/FormBuilderPage';
import { FormPreviewPage } from './pages/FormPreviewPage';
import { DatasetsPage } from './pages/DatasetsPage';
import { DatasetUploadPage } from './pages/DatasetUploadPage';
import { DatasetProfilePage } from './pages/DatasetProfilePage';
import { DataCleaningPage } from './pages/DataCleaningPage';
import { DataExplorerPage } from './pages/DataExplorerPage';
import { VisualizationPage } from './pages/VisualizationPage';
import { StatisticalAnalysisPage } from './pages/StatisticalAnalysisPage';
import { MLAnalysisPage } from './pages/MLAnalysisPage';
import { ProcessingJobsPage } from './pages/ProcessingJobsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center text-xs text-slate-400">
        Initializing DataForge Platform...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated Dashboard Routes */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/forms" element={<FormsListPage />} />
            <Route path="/forms/new" element={<FormBuilderPage />} />
            <Route path="/forms/:id" element={<FormBuilderPage />} />
            <Route path="/forms/:id/preview" element={<FormPreviewPage />} />
            <Route path="/datasets" element={<DatasetsPage />} />
            <Route path="/datasets/upload" element={<DatasetUploadPage />} />
            <Route path="/datasets/:id" element={<DatasetProfilePage />} />
            <Route path="/cleaning" element={<DataCleaningPage />} />
            <Route path="/explorer" element={<DataExplorerPage />} />
            <Route path="/visualizations" element={<VisualizationPage />} />
            <Route path="/statistics" element={<StatisticalAnalysisPage />} />
            <Route path="/ml-modeling" element={<MLAnalysisPage />} />
            <Route path="/processing" element={<ProcessingJobsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
