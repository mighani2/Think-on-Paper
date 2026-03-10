import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { SessionListPage } from './pages/SessionListPage';
import { WorkspacePage } from './pages/WorkspacePage';

type ViewState = 'landing' | 'auth' | 'sessions' | 'workspace';

function AppInner() {
  const { user, isLoading } = useAuth();
  const [view, setView] = useState<ViewState>('landing');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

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
    setActiveSessionId(id);
    setView('workspace');
  };

  const handleBackToSessions = () => {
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
