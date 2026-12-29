import React, { useCallback, useEffect, useState } from 'react';
import { api, clearAuthSession, getStoredToken, getStoredUser } from './api/client';
import { Layout } from './components/Layout';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ClinicsAdminPage } from './pages/ClinicsAdminPage';
import { DoctorPortalPage } from './pages/DoctorPortalPage';
import { ExportsPage } from './pages/ExportsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { RemindersPage } from './pages/RemindersPage';

const DEFAULT_TAB_BY_ROLE = {
  admin: 'overview',
  doctor: 'doctor',
  patient: 'patient',
};

export default function App() {
  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));
  const [authView, setAuthView] = useState('landing'); // 'landing' | 'login' | 'register'
  const [activeTab, setActiveTab] = useState(() => {
    const u = getStoredUser();
    return DEFAULT_TAB_BY_ROLE[u?.role] || 'overview';
  });
  const [health, setHealth] = useState(null);
  const [counts, setCounts] = useState({ urgent: 0, remindersDue: 0 });

  const refreshCounts = useCallback(async () => {
    try {
      const [h, ov] = await Promise.all([api.getHealth(), api.getOverview()]);
      setHealth(h);
      setCounts({
        urgent: ov.kpis?.urgent_cases || 0,
        remindersDue: ov.kpis?.day4_due || 0,
      });
    } catch {
      // handled in page view
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshCounts();
  }, [user, refreshCounts]);

  const handleAuthenticated = (loggedInUser) => {
    setUser(loggedInUser);
    setActiveTab(DEFAULT_TAB_BY_ROLE[loggedInUser.role] || 'overview');
  };

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    setAuthView('landing');
  };

  if (!user) {
    if (authView === 'login' || authView === 'register') {
      return (
        <LoginPage
          initialMode={authView}
          onBack={() => setAuthView('landing')}
          onAuthenticated={handleAuthenticated}
        />
      );
    }
    return <LandingPage onOpenAuth={(mode) => setAuthView(mode)} />;
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage onNavigate={setActiveTab} onRefreshCounts={refreshCounts} />;
      case 'clinics':
        return <ClinicsAdminPage onRefreshCounts={refreshCounts} />;
      case 'doctor':
        return <DoctorPortalPage onRefreshCounts={refreshCounts} />;
      case 'patient':
        return <PatientPortalPage onRefreshCounts={refreshCounts} />;
      case 'ai':
        return <AiAssistantPage />;
      case 'reminders':
        return <RemindersPage onRefreshCounts={refreshCounts} />;
      case 'exports':
        return <ExportsPage user={user} />;
      default:
        return <OverviewPage onNavigate={setActiveTab} onRefreshCounts={refreshCounts} />;
    }
  };

  return (
    <Layout
      user={user}
      onLogout={handleLogout}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      health={health}
      urgentCount={counts.urgent}
      reminderDueCount={counts.remindersDue}
    >
      {renderPage()}
    </Layout>
  );
}
