import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  Eye,
  Home,
  Pause,
  Play,
  Settings,
  Sparkles,
  Square,
  TrendingUp
} from 'lucide-react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate
} from 'react-router-dom';

import BrainwaveVisualizer from './components/BrainwaveVisualizer.jsx';
import ConsciousnessMonitor from './components/ConsciousnessMonitor.jsx';
import InteractivePsychology from './components/InteractivePsychology.jsx';
import Navbar from './components/Navbar.jsx';
import NeuralNetwork from './components/NeuralNetwork.jsx';
import ReactThreeStage from './components/ReactThreeStage.jsx';
import useConsciousness from './hooks/useConsciousness.js';
import { getSeasonLabel, resolveSeason } from './lib/seasonTheme.js';
import Seo from './seo/Seo.jsx';
import api from './services/api.js';

const skillLayers = [
  {
    href: '/visual-psychology.html',
    title: 'Visual Psychology',
    stack: 'HTML + CSS + JavaScript',
    copy:
      'Pure document structure, motion, and perception design with no framework safety net.'
  },
  {
    href: '/responsive-psychology/responsive.html',
    title: 'Responsive Mind',
    stack: 'Tailwind + JavaScript',
    copy:
      'Framework fluency, richer interaction handling, and psychology simulations inside a component system.'
  },
  {
    href: '/interactive/',
    title: 'Interactive Cognition',
    stack: 'React + Three.js + APIs',
    copy:
      'Stateful cognition visuals, live monitoring, test submission, and route-level metadata handling.'
  }
];

const formatDuration = (milliseconds) => {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
};

const connectionStateMeta = (connectionState) => {
  switch (connectionState) {
    case 'connected':
      return { className: 'text-green-400', label: 'Connected' };
    case 'connecting':
      return { className: 'text-amber-300', label: 'Connecting...' };
    case 'error':
      return { className: 'text-red-400', label: 'Connection Error' };
    default:
      return { className: 'text-gray-400', label: 'Disconnected' };
  }
};

const HashScrollManager = () => {
  const location = useLocation();

  useEffect(() => {
    const scrollToHash = () => {
      if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const frame = window.requestAnimationFrame(scrollToHash);
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  return null;
};

const InteractivePage = () => {
  const navigate = useNavigate();
  const activeSeasonLabel = useMemo(() => getSeasonLabel(resolveSeason()), []);
  const {
    mentalState,
    brainwaves,
    consciousnessScore,
    emotionalState,
    sessionId,
    isConnected,
    isMonitoring,
    sessionDuration,
    interactions,
    mentalBalance,
    cognitiveLoad,
    createSession,
    updateMentalState,
    endSession,
    toggleMonitoring,
    resetConsciousness
  } = useConsciousness();

  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [connectionState, setConnectionState] = useState('connecting');

  useEffect(() => {
    setConnectionState(isConnected ? 'connected' : 'disconnected');
  }, [isConnected]);

  useEffect(() => {
    if (!showAnalytics) {
      return undefined;
    }

    let ignore = false;

    const loadAnalytics = async () => {
      try {
        const data = await api.getCombinedAnalytics();
        if (!ignore) {
          setAnalytics(data);
        }
      } catch (error) {
        console.error('Failed to load analytics:', error);
      }
    };

    loadAnalytics();
    return () => {
      ignore = true;
    };
  }, [showAnalytics]);

  const handleStartSession = async () => {
    try {
      setConnectionState('connecting');
      await createSession();
      setConnectionState('connected');
    } catch (error) {
      setConnectionState('error');
      console.error('Failed to start session:', error);
    }
  };

  const connectionMeta = connectionStateMeta(connectionState);

  return (
    <div className="psychology-page">
      <Seo
        title="Interactive Psychology | React cognition lab"
        description="A React implementation of the psychology portfolio with live state monitoring, Three.js cognition visuals, API-backed analytics, and route-level SEO."
        path="/interactive/"
      />
      <Navbar />

      <div className="psychology-container">
        <div className="react-shell py-6">
          <section className="react-hero-panel glass-effect rounded-xl mb-8">
            <div className="react-hero-copy">
              <div className="hero-chip-row">
                <div className="hero-chip">Level 3</div>
                <div className="hero-mini-chip">React + Three.js</div>
                <div className="hero-mini-chip">Node API</div>
                <div className="hero-mini-chip" data-season-label="">
                  {activeSeasonLabel} season
                </div>
              </div>
              <h1>Reactive Psychology</h1>
              <p>
                This layer is where the portfolio stops being described and starts behaving. Mental
                state becomes live state, cognitive tests become stored signals, and the visual
                system responds in real time.
              </p>
              <div className="react-hero-metrics">
                <div className="metric-pill">
                  <span className="metric-pill-label">Consciousness</span>
                  <strong>{consciousnessScore}</strong>
                </div>
                <div className="metric-pill">
                  <span className="metric-pill-label">Balance</span>
                  <strong>{mentalBalance}%</strong>
                </div>
                <div className="metric-pill">
                  <span className="metric-pill-label">Monitoring</span>
                  <strong>{isMonitoring ? 'Live' : 'Paused'}</strong>
                </div>
              </div>
            </div>
            <ReactThreeStage
              consciousnessScore={consciousnessScore}
              mentalState={mentalState}
              isActive={isMonitoring}
              region="cognition"
            />
          </section>

          <div className="react-signal-grid mb-8">
            <div className="signal-card glass-effect">
              <Sparkles className="signal-icon text-blue-400" />
              <h2>State-led 3D</h2>
              <p>
                The stage shifts with focus, creativity, stress, and energy instead of acting like a
                background ornament.
              </p>
            </div>
            <div className="signal-card glass-effect">
              <Eye className="signal-icon text-amber-300" />
              <h2>Psychology detail</h2>
              <p>
                Score, load, balance, and emotional interpretation stay visible so the user can read
                both data and meaning.
              </p>
            </div>
            <div className="signal-card glass-effect">
              <Database className="signal-icon text-sage-300" />
              <h2>Backend-linked</h2>
              <p>
                Tests and session changes can move through the API layer instead of stopping at UI
                theatre.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => navigate('/overview')}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors flex items-center"
              >
                <Home className="mr-2" size={16} />
                Project Overview
              </button>
              <button
                onClick={() => setShowAnalytics((value) => !value)}
                className={`px-4 py-2 rounded-lg transition-colors flex items-center ${
                  showAnalytics
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                }`}
              >
                <BarChart3 className="mr-2" size={16} />
                Analytics
              </button>
              <button
                onClick={resetConsciousness}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors flex items-center"
              >
                <Settings className="mr-2" size={16} />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {sessionId ? (
                <>
                  <button
                    onClick={toggleMonitoring}
                    className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                      isMonitoring
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {isMonitoring ? <Pause className="mr-2" size={16} /> : <Play className="mr-2" size={16} />}
                    {isMonitoring ? 'Pause Monitoring' : 'Resume Monitoring'}
                  </button>
                  <button
                    onClick={endSession}
                    className="px-4 py-2 rounded-lg flex items-center bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    <Square className="mr-2" size={16} />
                    End Session
                  </button>
                </>
              ) : (
                <button
                  onClick={handleStartSession}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center"
                  disabled={connectionState === 'connecting'}
                >
                  <Play className="mr-2" size={16} />
                  Start Session
                </button>
              )}
            </div>
          </div>

          <div className="glass-effect rounded-xl p-4 mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6 flex-wrap">
                <div className="flex items-center">
                  <div
                    className={`w-3 h-3 rounded-full mr-2 ${
                      connectionState === 'connected'
                        ? 'bg-green-500'
                        : connectionState === 'connecting'
                          ? 'bg-amber-300'
                          : 'bg-gray-500'
                    }`}
                  />
                  <span className={connectionMeta.className}>{connectionMeta.label}</span>
                </div>

                {sessionId && (
                  <>
                    <div className="flex items-center text-gray-300">
                      <Activity className={`mr-2 ${isMonitoring ? 'text-green-400' : 'text-gray-400'}`} size={16} />
                      Session {sessionId.slice(-8)}
                    </div>
                    <div className="text-gray-300">
                      Duration <span className="text-white font-mono">{formatDuration(sessionDuration)}</span>
                    </div>
                    <div className="text-gray-300">
                      Interactions <span className="text-white font-mono">{interactions}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-4 flex-wrap text-sm">
                <div className="text-gray-300">
                  Score{' '}
                  <span
                    className={`font-bold text-lg ${
                      consciousnessScore >= 80
                        ? 'text-green-400'
                        : consciousnessScore >= 60
                          ? 'text-amber-300'
                          : consciousnessScore >= 40
                            ? 'text-orange-400'
                            : 'text-red-400'
                    }`}
                  >
                    {consciousnessScore}
                  </span>
                </div>
                <div className="text-gray-300">
                  Balance <span className="text-blue-400 font-semibold">{mentalBalance}%</span>
                </div>
                <div className="text-gray-300">
                  Load{' '}
                  <span
                    className={`font-semibold ${
                      cognitiveLoad > 70
                        ? 'text-red-400'
                        : cognitiveLoad > 50
                          ? 'text-orange-400'
                          : 'text-green-400'
                    }`}
                  >
                    {cognitiveLoad}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {showAnalytics && (
            <div className="mb-8">
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-white flex items-center">
                    <TrendingUp className="mr-2" size={20} />
                    Real-time Analytics Dashboard
                  </h2>
                  <div className="text-xs text-gray-400">
                    Last updated: {new Date().toLocaleTimeString()}
                  </div>
                </div>

                {analytics ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-gray-800 p-4 rounded-lg">
                      <div className="text-gray-400 text-sm">Total Sessions</div>
                      <div className="text-2xl font-bold text-blue-400">
                        {analytics.analytics?.sessions?.totalSessions || 0}
                      </div>
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg">
                      <div className="text-gray-400 text-sm">Average Focus</div>
                      <div className="text-2xl font-bold text-green-400">
                        {analytics.analytics?.consciousness?.mentalState?.focus?.toFixed(1) || 0}%
                      </div>
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg">
                      <div className="text-gray-400 text-sm">Creativity</div>
                      <div className="text-2xl font-bold text-purple-400">
                        {analytics.analytics?.consciousness?.mentalState?.creativity?.toFixed(1) || 0}%
                      </div>
                    </div>
                    <div className="bg-gray-800 p-4 rounded-lg">
                      <div className="text-gray-400 text-sm">Health Score</div>
                      <div className="text-2xl font-bold text-orange-400">
                        {analytics.insights?.overallHealth || 0}%
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="loading-spinner mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading analytics...</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="space-y-8">
              <ConsciousnessMonitor
                consciousnessScore={consciousnessScore}
                mentalState={mentalState}
                emotionalState={emotionalState}
                sessionId={sessionId}
                mentalBalance={mentalBalance}
                cognitiveLoad={cognitiveLoad}
              />
              <NeuralNetwork
                isActive={isMonitoring}
                consciousnessScore={consciousnessScore}
                mentalState={mentalState}
                connections={Math.floor(consciousnessScore / 8)}
              />
            </div>

            <div className="space-y-8">
              <BrainwaveVisualizer
                brainwaves={brainwaves}
                isActive={isMonitoring}
                emotionalState={emotionalState}
              />
              <InteractivePsychology
                mentalState={mentalState}
                onUpdateMentalState={updateMentalState}
                sessionId={sessionId}
                isConnected={isConnected}
                isMonitoring={isMonitoring}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const OverviewPage = () => {
  const navigate = useNavigate();
  const activeSeasonLabel = useMemo(() => getSeasonLabel(resolveSeason()), []);
  const [health, setHealth] = useState(null);
  const backendDemoUrl = useMemo(() => api.getBackendDemoUrl(), []);

  useEffect(() => {
    let ignore = false;

    const loadHealth = async () => {
      try {
        const response = await api.getHealth();
        if (!ignore) {
          setHealth(response);
        }
      } catch {
        if (!ignore) {
          setHealth({ status: 'Unavailable', database: { isConnected: false } });
        }
      }
    };

    loadHealth();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="psychology-page">
      <Seo
        title="Interactive Psychology Overview | React implementation"
        description="A React overview of the psychology portfolio, explaining the architecture, the role of Three.js, backend orchestration, and SEO strategy."
        path="/interactive/overview"
      />
      <Navbar />

      <div className="psychology-container">
        <div className="react-shell py-8">
          <section className="react-hero-panel glass-effect rounded-xl mb-8">
            <div className="react-hero-copy">
              <div className="hero-chip">Project overview</div>
              <h1>How this React layer fits the larger portfolio</h1>
              <p>
                The site does not hide the other implementations. Instead, React acts as the richest
                layer in the progression: the point where state, backend orchestration, 3D response,
                and route-specific metadata all converge.
              </p>
              <div className="hero-chip-row">
                <span className="hero-mini-chip" data-season-label="">
                  {activeSeasonLabel} season
                </span>
                <span className="hero-mini-chip">Route-level SEO with react-helmet-async</span>
                <span className="hero-mini-chip">Three.js scene driven by cognition state</span>
                <span className="hero-mini-chip">API-backed consciousness and test data</span>
              </div>
              <div className="hero-action-row">
                <button
                  onClick={() => navigate('/')}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center"
                >
                  <Play className="mr-2" size={18} />
                  Enter Interactive Experience
                </button>
                <a
                  href={backendDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center"
                >
                  <Database className="mr-2" size={18} />
                  Open Live Backend Demo
                </a>
              </div>
            </div>
            <ReactThreeStage
              consciousnessScore={health?.database?.isConnected ? 82 : 58}
              mentalState={{
                focus: 76,
                creativity: 82,
                stress: 24,
                energy: 72
              }}
              isActive
              region="subconscious"
            />
          </section>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {skillLayers.map((layer) => (
              <a key={layer.title} href={layer.href} className="signal-card glass-effect skill-overview-card">
                <h2>{layer.title}</h2>
                <div className="overview-stack">{layer.stack}</div>
                <p>{layer.copy}</p>
              </a>
            ))}
          </div>

          <div className="overview-grid mb-8">
            <section className="glass-effect rounded-xl p-6">
              <h2 className="section-heading">Psychology framing</h2>
              <p>
                The React implementation focuses on what earlier layers can only suggest: the mind as
                a moving system. Focus, creativity, stress, and energy are not decorative labels here.
                They modify the 3D scene, the monitoring panels, and the test flows.
              </p>
              <p>
                That allows the page to explain psychology in more nuanced terms: conscious signals,
                hidden system behavior, emotional interpretation, and the tension between visible
                state and deeper infrastructure.
              </p>
            </section>

            <section className="glass-effect rounded-xl p-6">
              <h2 className="section-heading">SEO strategy</h2>
              <p>
                The React route uses <code>react-helmet-async</code> so every major view can carry
                its own title, description, canonical URL, and social metadata without collapsing into
                one generic SPA document.
              </p>
              <p>
                The static HTML layers keep direct metadata in their own documents, which helps the
                portfolio show both classical SEO discipline and SPA SEO awareness.
              </p>
            </section>
          </div>

          <section id="subconscious-systems" className="glass-effect rounded-xl p-6 mb-8">
            <h2 className="section-heading">Subconscious Systems</h2>
            <div className="overview-grid">
              <div>
                <p>
                  The backend is the subconscious part of the portfolio: session creation, mental
                  state updates, psychology test persistence, analytics aggregation, validation, rate
                  limiting, and operational health reporting.
                </p>
                <p>
                  It is intentionally separated so the frontend can represent it visually while the
                  API and data model remain independently deployable.
                </p>
              </div>
              <div className="backend-status-card">
                <div className="backend-status-row">
                  <span>Health</span>
                  <strong>{health?.status || 'Checking...'}</strong>
                </div>
                <div className="backend-status-row">
                  <span>Database</span>
                  <strong>{health?.database?.isConnected ? 'Connected' : 'Waiting / offline'}</strong>
                </div>
                <div className="backend-status-row">
                  <span>Demo URL</span>
                  <strong className="truncate">{backendDemoUrl}</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="glass-effect rounded-xl p-6">
            <h2 className="section-heading">Why the separation still matters</h2>
            <p>
              This React app is not meant to replace the HTML/CSS/JS and Bootstrap layers. It is the
              most dynamic demonstration in the progression. The portfolio stays strongest when each
              layer is visible as its own discipline rather than being flattened into one framework.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  return (
    <Router basename="/interactive">
      <HashScrollManager />
      <Routes>
        <Route path="/" element={<InteractivePage />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/interactive" element={<Navigate to="/" replace />} />
        <Route path="/interactive-psychology" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/overview" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
