import { useState, useEffect, useCallback, useRef } from 'react';

import api from '../services/api.js';

const defaultMentalState = {
  focus: 60,
  creativity: 60,
  stress: 25,
  energy: 62
};

const calculateBrainwavesFromState = (state) => {
  return {
    alpha: Math.round((8 + (state.creativity / 100) * 5) * 10) / 10,
    beta: Math.round((13 + (state.focus / 100) * 17) * 10) / 10,
    theta: Math.round((4 + ((100 - state.stress) / 100) * 4) * 10) / 10,
    gamma: Math.round((30 + ((state.focus + state.creativity) / 200) * 70) * 10) / 10,
    delta: 2
  };
};

const calculateConsciousnessScoreFromState = (state, waves) => {
  const mentalScore =
    state.focus * 0.3 +
    state.creativity * 0.25 +
    state.energy * 0.2 +
    (100 - state.stress) * 0.25;

  const brainwaveScore =
    Math.min(waves.alpha / 12, 1) * 25 +
    Math.min(waves.beta / 25, 1) * 30 +
    Math.min(waves.theta / 8, 1) * 20 +
    Math.min(waves.gamma / 50, 1) * 25;

  return Math.round((mentalScore * 0.7) + (brainwaveScore * 0.3));
};

const determineEmotionalStateFromState = (state) => {
  const { focus, creativity, stress, energy } = state;

  if (focus > 80 && creativity > 80 && stress < 30) return 'peak_performance';
  if (focus > 70 && creativity > 70 && stress < 40) return 'flow_state';
  if (creativity > 80 && stress < 40) return 'highly_creative';
  if (stress > 70) return 'overwhelmed';
  if (focus > 60 && stress < 30) return 'focused';
  if (stress < 30 && energy > 60) return 'relaxed';
  if (energy > 70 && stress < 40) return 'energetic';
  if (focus < 30 && energy < 40) return 'distracted';
  return 'balanced';
};

const defaultBrainwaves = calculateBrainwavesFromState(defaultMentalState);
const defaultConsciousnessScore = calculateConsciousnessScoreFromState(
  defaultMentalState,
  defaultBrainwaves
);
const defaultEmotionalState = determineEmotionalStateFromState(defaultMentalState);

const useConsciousness = () => {
  const [mentalState, setMentalState] = useState(defaultMentalState);
  const [brainwaves, setBrainwaves] = useState(defaultBrainwaves);
  const [sessionId, setSessionId] = useState(null);
  const [consciousnessScore, setConsciousnessScore] = useState(defaultConsciousnessScore);
  const [emotionalState, setEmotionalState] = useState(defaultEmotionalState);
  const [isConnected, setIsConnected] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [interactions, setInteractions] = useState(0);

  const monitoringInterval = useRef(null);
  const syncTimeout = useRef(null);
  const connectionCleanup = useRef(null);
  const latestSnapshot = useRef({
    mentalState: defaultMentalState,
    brainwaves: defaultBrainwaves,
    emotionalState: defaultEmotionalState,
    sessionId,
    isConnected,
    interactions: 0
  });

  const calculateBrainwaves = useCallback((state) => {
    return {
      ...calculateBrainwavesFromState(state),
      delta: Math.round((1 + Math.random() * 2) * 10) / 10
    };
  }, []);

  const calculateConsciousnessScore = useCallback((state, waves) => {
    return calculateConsciousnessScoreFromState(state, waves);
  }, []);

  const determineEmotionalState = useCallback((state) => {
    return determineEmotionalStateFromState(state);
  }, []);

  const getTimeOfDay = useCallback(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }, []);

  const getSessionProgress = useCallback(() => {
    if (!sessionStartTime) return 0;
    const elapsed = Date.now() - sessionStartTime.getTime();
    const maxDuration = 30 * 60 * 1000;
    return Math.min(1, elapsed / maxDuration);
  }, [sessionStartTime]);

  const stopMonitoringLoop = useCallback(() => {
    if (monitoringInterval.current) {
      clearInterval(monitoringInterval.current);
      monitoringInterval.current = null;
    }
  }, []);

  const startMonitoringLoop = useCallback(() => {
    stopMonitoringLoop();

    monitoringInterval.current = setInterval(async () => {
      const snapshot = latestSnapshot.current;

      if (!snapshot.sessionId || !snapshot.isConnected) {
        return;
      }

      try {
        await api.recordConsciousness({
          sessionId: snapshot.sessionId,
          mentalState: snapshot.mentalState,
          brainwaves: snapshot.brainwaves,
          cognitiveLoad: Math.round(
            (100 - snapshot.mentalState.focus + snapshot.mentalState.stress) / 2
          ),
          attentionLevel: Math.round(
            (snapshot.mentalState.focus + snapshot.mentalState.energy) / 2
          ),
          emotionalState: snapshot.emotionalState,
          environmentalFactors: {
            timeOfDay: getTimeOfDay(),
            sessionProgress: getSessionProgress()
          }
        });
      } catch (error) {
        console.warn('Background consciousness recording failed:', error);
      }
    }, 5000);
  }, [getSessionProgress, getTimeOfDay, stopMonitoringLoop]);

  useEffect(() => {
    const newBrainwaves = calculateBrainwaves(mentalState);
    const newScore = calculateConsciousnessScore(mentalState, newBrainwaves);
    const newEmotionalState = determineEmotionalState(mentalState);

    setBrainwaves(newBrainwaves);
    setConsciousnessScore(newScore);
    setEmotionalState(newEmotionalState);
  }, [calculateBrainwaves, calculateConsciousnessScore, determineEmotionalState, mentalState]);

  useEffect(() => {
    latestSnapshot.current = {
      mentalState,
      brainwaves,
      emotionalState,
      sessionId,
      isConnected,
      interactions
    };
  }, [brainwaves, emotionalState, interactions, isConnected, mentalState, sessionId]);

  useEffect(() => {
    const startConnectionMonitoring = async () => {
      try {
        connectionCleanup.current = await api.monitorConnection(
          (status) => {
            setIsConnected(status.connected);
            if (!status.connected) {
              console.warn('Backend connection lost:', status.error);
            }
          },
          15000
        );
      } catch (error) {
        console.error('Failed to start connection monitoring:', error);
        setIsConnected(false);
      }
    };

    startConnectionMonitoring();

    return () => {
      if (connectionCleanup.current) {
        connectionCleanup.current();
      }
    };
  }, []);

  const createSession = useCallback(
    async (sessionData = {}) => {
      try {
        const response = await api.createSession({
          userAgent: sessionData.userAgent || 'React Psychology Frontend',
          mentalState,
          location: sessionData.location || {
            country: 'US',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        });

        if (!response.session || !response.session.sessionId) {
          throw new Error('Invalid session response');
        }

        setSessionId(response.session.sessionId);
        setSessionStartTime(new Date());
        setInteractions(0);
        setIsMonitoring(true);
        setIsConnected(true);
        latestSnapshot.current.interactions = 0;
        startMonitoringLoop();

        return response;
      } catch (error) {
        console.error('Failed to create session:', error);
        setIsConnected(false);
        stopMonitoringLoop();
        throw error;
      }
    },
    [mentalState, startMonitoringLoop, stopMonitoringLoop]
  );

  const updateMentalState = useCallback(
    async (newState) => {
      const updatedState = {
        ...latestSnapshot.current.mentalState,
        ...newState
      };
      const nextInteractions = latestSnapshot.current.interactions + 1;
      const updatedBrainwaves = calculateBrainwaves(updatedState);
      const updatedEmotionalState = determineEmotionalState(updatedState);

      latestSnapshot.current = {
        ...latestSnapshot.current,
        mentalState: updatedState,
        brainwaves: updatedBrainwaves,
        emotionalState: updatedEmotionalState,
        interactions: nextInteractions
      };

      setMentalState(updatedState);
      setInteractions(nextInteractions);

      if (syncTimeout.current) {
        clearTimeout(syncTimeout.current);
      }

      if (sessionId && isConnected) {
        syncTimeout.current = setTimeout(async () => {
          try {
            await api.updateMentalState(sessionId, updatedState, nextInteractions);
            await api.recordConsciousness({
              sessionId,
              mentalState: updatedState,
              brainwaves: updatedBrainwaves,
              cognitiveLoad: Math.round((100 - updatedState.focus + updatedState.stress) / 2),
              attentionLevel: Math.round((updatedState.focus + updatedState.energy) / 2),
              emotionalState: updatedEmotionalState,
              environmentalFactors: {
                timeOfDay: getTimeOfDay(),
                sessionProgress: getSessionProgress()
              }
            });
          } catch (error) {
            console.warn('Failed to sync mental state with backend:', error);
          }
        }, 180);
      }
    },
    [
      calculateBrainwaves,
      determineEmotionalState,
      getSessionProgress,
      getTimeOfDay,
      isConnected,
      sessionId
    ]
  );

  const endSession = useCallback(async () => {
    if (!sessionId) {
      return;
    }

    try {
      await api.endSession(sessionId);
    } catch (error) {
      console.error('Failed to end session:', error);
    } finally {
      stopMonitoringLoop();
      if (syncTimeout.current) {
        clearTimeout(syncTimeout.current);
        syncTimeout.current = null;
      }
      setSessionId(null);
      setSessionStartTime(null);
      setIsMonitoring(false);
      setInteractions(0);
    }
  }, [sessionId, stopMonitoringLoop]);

  const toggleMonitoring = useCallback(() => {
    if (!sessionId) {
      return;
    }

    if (isMonitoring) {
      stopMonitoringLoop();
      setIsMonitoring(false);
      return;
    }

    setIsMonitoring(true);
    startMonitoringLoop();
  }, [isMonitoring, sessionId, startMonitoringLoop, stopMonitoringLoop]);

  const resetConsciousness = useCallback(() => {
    if (syncTimeout.current) {
      clearTimeout(syncTimeout.current);
      syncTimeout.current = null;
    }
    setMentalState(defaultMentalState);
    setInteractions(0);
    latestSnapshot.current = {
      ...latestSnapshot.current,
      mentalState: defaultMentalState,
      interactions: 0
    };
  }, []);

  const getSessionDuration = useCallback(() => {
    if (!sessionStartTime) return 0;
    return Date.now() - sessionStartTime.getTime();
  }, [sessionStartTime]);

  const getMentalBalance = useCallback(() => {
    return Math.round(
      (mentalState.focus +
        mentalState.creativity +
        mentalState.energy +
        (100 - mentalState.stress)) /
        4
    );
  }, [mentalState]);

  const getCognitiveLoad = useCallback(() => {
    return Math.round((100 - mentalState.focus + mentalState.stress) / 2);
  }, [mentalState]);

  useEffect(() => {
    return () => {
      stopMonitoringLoop();
      if (syncTimeout.current) {
        clearTimeout(syncTimeout.current);
      }
      if (connectionCleanup.current) {
        connectionCleanup.current();
      }
    };
  }, [stopMonitoringLoop]);

  return {
    mentalState,
    brainwaves,
    consciousnessScore,
    emotionalState,
    sessionId,
    isConnected,
    isMonitoring,
    sessionStartTime,
    interactions,
    createSession,
    updateMentalState,
    endSession,
    toggleMonitoring,
    resetConsciousness,
    mentalBalance: getMentalBalance(),
    cognitiveLoad: getCognitiveLoad(),
    sessionDuration: getSessionDuration(),
    sessionProgress: getSessionProgress(),
    timeOfDay: getTimeOfDay(),
    calculateBrainwaves,
    calculateConsciousnessScore,
    determineEmotionalState
  };
};

export default useConsciousness;
