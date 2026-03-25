import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { SessionListPage } from './pages/SessionListPage';
import { WorkspacePage } from './pages/WorkspacePage';

type ViewState = 'landing' | 'auth' | 'sessions' | 'workspace';

function getInitialView(): { view: ViewState; sessionId: string | null } {
  const savedSessionId = sessionStorage.getItem('activeSessionId');
  if (savedSessionId) return { view: 'workspace', sessionId: savedSessionId };
  return { view: 'landing', sessionId: null };
}

function AppInner() {
  const { user, isLoading } = useAuth();
  const initial = getInitialView();
  const [view, setView] = useState<ViewState>(initial.view);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(initial.sessionId);

  // Redirect logged-in users past landing; redirect to landing if not logged in with workspace
  useEffect(() => {
    if (isLoading) return;
    if (user && view === 'landing') {
      setView('sessions');
    } else if (!user && (view === 'workspace' || view === 'sessions')) {
      sessionStorage.removeItem('activeSessionId');
      setView('landing');
    }
  }, [user, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const handleStart = () => {
    if (user) {
      setView('sessions');
    } else {
      setView('auth');
    }
  };

  const handleAuthSuccess = () => {
    setView('sessions');
  };

  const handleOpenSession = (id: string) => {
    sessionStorage.setItem('activeSessionId', id);
    setActiveSessionId(id);
    setView('workspace');
  };

  const handleBackToSessions = () => {
    sessionStorage.removeItem('activeSessionId');
    setActiveSessionId(null);
    setView('sessions');
  };

  return (
    <>
      {view === 'landing' && (
        <LandingPage onStart={handleStart} />
      )}
      {view === 'auth' && (
        <AuthPage
          onBack={() => setView('landing')}
          onSuccess={handleAuthSuccess}
        />
      )}
      {view === 'sessions' && (
        <SessionListPage
          onOpenSession={handleOpenSession}
          onBackToHome={() => setView('landing')}
        />
      )}
      {view === 'workspace' && activeSessionId && (
        <WorkspacePage
          sessionId={activeSessionId}
          onBackToSessions={handleBackToSessions}
        />
      )}
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
