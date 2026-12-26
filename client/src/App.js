import React, { useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import styled, { keyframes } from 'styled-components';

// Context Providers
import { CityDataProvider } from './context/CityDataContext';
import { InterventionProvider } from './context/InterventionContext';

// Components
import Sidebar from './components/layout/Sidebar';

// Pages
import Dashboard from './pages/Dashboard';
import DigitalTwin from './pages/DigitalTwin';
import InterventionPlanner from './pages/InterventionPlanner';
import FutureOverview from './pages/FutureOverview';
import HealthPriorityBrief from './pages/HealthPriorityBrief';
import DataSources from './pages/DataSources';
import ProblemStatement from './pages/ProblemStatement';
import GlobalStyles from './styles/GlobalStyles';
import Home from './pages/Home';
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

// Global Copilot
import AheadlyCopilot from './components/AheadlyCopilot';
import CommandPalette from './cue/CommandPalette';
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
  height: 100vh;
  height: 100dvh;
  background: ${C.cream};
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
`;

// Route change: a hard orange edge sweeps the top while the new page settles in.
const sweep = keyframes`0% { transform: scaleX(0); transform-origin: left } 55% { transform: scaleX(1); transform-origin: left } 56% { transform: scaleX(1); transform-origin: right } 100% { transform: scaleX(0); transform-origin: right }`;
const settle = keyframes`from { opacity: 0 } to { opacity: 1 }`;
const Sweep = styled.div`position: fixed; top: 0; left: 0; right: 0; height: 5px; background: ${C.orange}; z-index: 6000; pointer-events: none; animation: ${sweep} 620ms cubic-bezier(.16,1,.3,1) both;`;
const Settle = styled.div`height: 100%; animation: ${settle} 260ms ease-out;`;

function AppLayout() {
  const location = useLocation();
  const isFullscreen = FULLSCREEN_ROUTES.includes(location.pathname);
  const content = useRef(null);
  useEffect(() => {
    const el = content.current; if (!el) return;
    el.scrollTop = 0;
    // Focus the scroll area so the keyboard scrolls the new page, unless a dialog already took focus.
    if (!document.activeElement || !document.activeElement.closest('[role="dialog"]')) el.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <AppContainer>
      {!isFullscreen && <Sidebar />}
      <ContentArea id="content" ref={content} tabIndex={-1}>
        <Sweep key={`s${location.pathname}`} aria-hidden="true" />
        <Settle key={location.pathname}>
          <Routes>
            {/* Landing */}
            <Route path="/" element={<Home />} />

            {/* Portal Onboarding Pages (full-screen, no sidebar) */}
            <Route path="/smc" element={<SMCOnboarding />} />
            <Route path="/hospital" element={<HospitalOnboarding />} />
            <Route path="/community" element={<CommunityOnboarding />} />
            <Route path="/asha-welcome" element={<ASHAOnboarding />} />

            {/* SMC Command Center */}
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
        </Settle>
      </ContentArea>
      <CommandPalette />
      {!isFullscreen && <AheadlyCopilot />}
    </AppContainer>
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
            toastOptions={{
              duration: 4000,
              style: {
                background: C.ink,
                color: C.cream,
                borderRadius: 0,
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: '700',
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
