import React, { useEffect, useRef, useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import styled, { css } from 'styled-components';

// Context Providers
import { CityDataProvider } from './context/CityDataContext';
import { InterventionProvider } from './context/InterventionContext';

// Components
import Sidebar from './components/layout/Sidebar';

// Pages
import CityOverview from './pages/CityOverview';
import Dashboard from './pages/Dashboard';
import DigitalTwin from './pages/DigitalTwin';
import InterventionPlanner from './pages/InterventionPlanner';
import FutureOverview from './pages/FutureOverview';
import HealthPriorityBrief from './pages/HealthPriorityBrief';
import DataSources from './pages/DataSources';
import ProblemStatement from './pages/ProblemStatement';
import GlobalStyles from './styles/GlobalStyles';
import Landing from './landing/Landing';
import PortalGate from './landing/PortalGate';
import ComingSoon from './pages/ComingSoon';
import HospitalApp from './pages/HospitalApp';
import CommunitySanitation from './pages/CommunitySanitation';
import CommunitySymptoms from './pages/CommunitySymptoms';
import ASHAField from './pages/ASHAField';
import HealthPassport from './pages/HealthPassport';

// Onboarding Pages
import SMCOnboarding from './pages/SMCOnboarding';
import HospitalOnboarding from './pages/HospitalOnboarding';
import CommunityOnboarding from './pages/CommunityOnboarding';
import ASHAOnboarding from './pages/ASHAOnboarding';

// New Citizen Feature Pages
import SatelliteIntelligence from './pages/SatelliteIntelligence';
import ScientificValidation from './pages/ScientificValidation';
import VaccinationTracker from './pages/VaccinationTracker';
import WardLeaderboard from './pages/WardLeaderboard';
import EmergencySOS from './pages/EmergencySOS';

import AskCue from './cue/ask/AskCue';
import CommandPalette from './cue/CommandPalette';
import DemoBar from './cue/DemoBar';
import Backdrop from './cue/Backdrop';
import { useAppearance } from './cue/appearance';
import { C } from './cue/tokens';

// Pages that render without sidebar (full-screen experiences)
const FULLSCREEN_ROUTES = [
  '/', 
  '/smc', 
  '/hospital', 
  '/hospital-reporting',
  '/community', 
  '/community-sanitation',
  '/community-symptoms',
  '/health-passport',
  '/vaccinations',
  '/leaderboard',
  '/sos',
  '/asha-welcome',
  '/asha'
];

const AppContainer = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
  background: var(--t-map, ${C.cream});
  @media (max-width: 1024px) { flex-direction: column; }
`;

const ContentArea = styled.main`
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  outline: none;
  ${(p) => p.$inset && css`padding-left: 256px; > div::after { content: ''; display: block; height: 88px; } > div { max-width: 1400px; margin: 0 auto; } @media (max-width: 1024px) { padding: 68px 0 0; } @media print { padding: 0; > div::after { display: none; } }`}
`;


function AppLayout() {
  const location = useLocation();
  const isFullscreen = FULLSCREEN_ROUTES.includes(location.pathname);
  const content = useRef(null);
  // Every page except the landing page uses the glass shell. The ward risk map also runs full window, under the sidebar.
  const glass = location.pathname !== '/'; const isMap = location.pathname === '/digital-twin'; const theme = useAppearance();
  useLayoutEffect(() => { const root = document.documentElement; if (glass) { root.dataset.shell = 'glass'; root.dataset.theme = theme; } else { delete root.dataset.shell; delete root.dataset.theme; } }, [glass, theme]);
  useEffect(() => {
    const el = content.current; if (!el) return;
    el.scrollTop = 0;
    // Focus the scroll area so the keyboard scrolls the new page, unless a dialog already took focus.
    if (!document.activeElement || !document.activeElement.closest('[role="dialog"]')) el.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
    <DemoBar />
    <AppContainer>
      {glass && !isMap && <Backdrop />}
      {!isFullscreen && <Sidebar />}
      <ContentArea $inset={!isFullscreen && !isMap} id="content" ref={content} tabIndex={-1}>
        <div key={location.pathname} style={{ height: '100%' }}>
          <Routes>
            {/* Landing */}
            <Route path="/" element={<Landing />} />

            {/* Portal Onboarding Pages (full-screen, no sidebar) */}
            <Route path="/smc" element={<SMCOnboarding />} />
            <Route path="/hospital" element={<HospitalOnboarding />} />
            <Route path="/community" element={<CommunityOnboarding />} />
            <Route path="/asha-welcome" element={<ASHAOnboarding />} />

            {/* SMC Command Center */}
            <Route path="/overview" element={<CityOverview />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/digital-twin" element={<DigitalTwin />} />
            <Route path="/intervention-planner" element={<InterventionPlanner />} />
            <Route path="/FutureOverview" element={<FutureOverview />} />
            <Route path="/policy-brief" element={<HealthPriorityBrief />} />
            <Route path="/health-priority" element={<HealthPriorityBrief />} />
            <Route path="/data-sources" element={<DataSources />} />
            <Route path="/satellite-intelligence" element={<SatelliteIntelligence />} />
            <Route path="/scientific-validation" element={<ScientificValidation />} />
            <Route path="/problem-statement" element={<ProblemStatement />} />

            {/* Hospital */}
            <Route path='/hospital-reporting' element={<HospitalApp />} />

            {/* Community / Citizens */}
            <Route path='/community-sanitation' element={<CommunitySanitation />} />
            <Route path='/community-symptoms' element={<CommunitySymptoms />} />
            <Route path='/health-passport' element={<HealthPassport />} />
            <Route path='/vaccinations' element={<VaccinationTracker />} />
            <Route path='/leaderboard' element={<WardLeaderboard />} />
            <Route path='/sos' element={<EmergencySOS />} />

            {/* ASHA Field */}
            <Route path='/asha' element={<ASHAField />} />

            {/* Other */}
            <Route path='/ngo' element={<ComingSoon />} />
            <Route path='/govt' element={<ComingSoon />} />
          </Routes>
        </div>
      </ContentArea>
      <CommandPalette />
      {!isFullscreen && <AskCue />}
    </AppContainer>
    <PortalGate />
    </div>
  );
}

function App() {
  return (
    <CityDataProvider>
      <InterventionProvider>
        <Router>
          <GlobalStyles />
          <AppLayout />
          <Toaster
            position="top-right"
            containerStyle={{ top: 108 }}
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--t-toast, #16283A)',
                color: '#fff',
                borderRadius: '14px',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: '600',
              },
              success: {
                iconTheme: { primary: C.teal, secondary: C.ink },
              },
              error: {
                iconTheme: { primary: C.red, secondary: '#fff' },
              },
            }}
          />
        </Router>
      </InterventionProvider>
    </CityDataProvider>
  );
}

export default App;
