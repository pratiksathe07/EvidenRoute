import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { QueryWorkspacePage } from './pages/QueryWorkspacePage';
import { ResourceRankingPage } from './pages/ResourceRankingPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { EvidenceExplorerPage } from './pages/EvidenceExplorerPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          {/* Chatbot hero view renders directly at / */}
          <Route index element={<QueryWorkspacePage />} />

          {/* Secondary routes */}
          <Route path="resource-ranking" element={<ResourceRankingPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="evaluation" element={<EvaluationPage />} />
          <Route path="evidence-explorer" element={<EvidenceExplorerPage />} />

          {/* Backwards-compatible aliases */}
          <Route path="query-workspace" element={<Navigate to="/" replace />} />
          <Route path="query%20workspace" element={<Navigate to="/" replace />} />
          <Route path="query workspace" element={<Navigate to="/" replace />} />
          <Route path="source-selection" element={<Navigate to="/resource-ranking" replace />} />

          {/* Catch-all route back to Chatbot */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
