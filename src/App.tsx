import React, { useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { WorkspacePage } from './pages/WorkspacePage';
type ViewState = 'landing' | 'workspace';
export function App() {
  const [view, setView] = useState<ViewState>('landing');
  return (
    <>
      {view === 'landing' ?
      <LandingPage onStart={() => setView('workspace')} /> :

      <WorkspacePage onBackToHome={() => setView('landing')} />
      }
    </>);

}