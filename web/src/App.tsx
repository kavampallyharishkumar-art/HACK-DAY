import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoadingPanel } from './components/StatusViews';
import { LoginPage } from './pages/LoginPage';
import { Dashboard } from './pages/Dashboard';
import { CodeExplainer } from './pages/CodeExplainer';
import { StudyPlanner } from './pages/StudyPlanner';
import { NotesToQuiz } from './pages/NotesToQuiz';
import { TeamTracker } from './pages/TeamTracker';
import { JobDecoder } from './pages/JobDecoder';

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
        <div className="w-full max-w-md">
          <LoadingPanel label="Restoring Mumble AI session..." />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/code-explainer" element={<CodeExplainer />} />
        <Route path="/study-planner" element={<StudyPlanner />} />
        <Route path="/notes-to-quiz" element={<NotesToQuiz />} />
        <Route path="/team-tracker" element={<TeamTracker />} />
        <Route path="/job-decoder" element={<JobDecoder />} />

        {/* Short route aliases from architecture overview */}
        <Route path="/code" element={<Navigate to="/code-explainer" replace />} />
        <Route path="/planner" element={<Navigate to="/study-planner" replace />} />
        <Route path="/quiz" element={<Navigate to="/notes-to-quiz" replace />} />
        <Route path="/tasks" element={<Navigate to="/team-tracker" replace />} />
        <Route path="/job" element={<Navigate to="/job-decoder" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
