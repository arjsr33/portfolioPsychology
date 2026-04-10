import React, { useEffect, useRef, useState } from 'react';
import { Activity, Brain, Eye, Palette, RotateCcw, Timer, Zap } from 'lucide-react';

import api from '../services/api.js';

const REACTION_ATTEMPTS = 5;
const MEMORY_COLORS = [
  { className: 'bg-red-500', label: 'Red' },
  { className: 'bg-blue-500', label: 'Blue' },
  { className: 'bg-green-500', label: 'Green' },
  { className: 'bg-yellow-500', label: 'Yellow' }
];

const reactionInitialState = {
  status: 'idle',
  attempts: [],
  currentAttempt: 1,
  lastTime: null,
  waitDelay: 0,
  startTime: null
};

const memoryInitialState = {
  status: 'idle',
  level: 4,
  sequence: [],
  userSequence: [],
  highlightedIndex: null,
  startedAt: null
};

const colorInitialState = {
  status: 'idle',
  targetColor: null,
  options: [],
  correctIndex: null,
  selectedIndex: null,
  startTime: null,
  contrast: 18
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const toRgbString = (color) => `rgb(${color.join(', ')})`;
const randomChannel = () => Math.floor(Math.random() * 155) + 55;

const buildColorRound = () => {
  const targetColor = [randomChannel(), randomChannel(), randomChannel()];
  const contrast = 18 + Math.floor(Math.random() * 8);
  const correctIndex = Math.floor(Math.random() * 4);
  const options = Array.from({ length: 4 }, (_, index) => {
    if (index === correctIndex) {
      return targetColor;
    }

    return targetColor.map((channel, channelIndex) => {
      const shift =
        (channelIndex === index % 3 ? contrast : Math.round(contrast * 0.45)) *
        (Math.random() > 0.5 ? 1 : -1);
      return Math.round(clamp(channel + shift, 0, 255));
    });
  });

  return {
    status: 'question',
    targetColor,
    options,
    correctIndex,
    selectedIndex: null,
    startTime: Date.now(),
    contrast
  };
};

const InteractivePsychology = ({ mentalState, onUpdateMentalState, sessionId, isConnected }) => {
  const [activeTest, setActiveTest] = useState(null);
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [testResults, setTestResults] = useState({});
  const [reactionTest, setReactionTest] = useState(reactionInitialState);
  const [memoryTest, setMemoryTest] = useState(memoryInitialState);
  const [colorTest, setColorTest] = useState(colorInitialState);

  const reactionTimerRef = useRef(null);
  const memoryTimerRef = useRef(null);

  const clearReactionTimer = () => {
    if (reactionTimerRef.current) {
      clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
    }
  };

  const clearMemoryTimer = () => {
    if (memoryTimerRef.current) {
      clearTimeout(memoryTimerRef.current);
      memoryTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearReactionTimer();
      clearMemoryTimer();
    };
  }, []);

  const resetReactionState = () => {
    clearReactionTimer();
    setReactionTest(reactionInitialState);
  };

  const resetMemoryState = () => {
    clearMemoryTimer();
    setMemoryTest(memoryInitialState);
  };

  const resetColorState = () => {
    setColorTest(colorInitialState);
  };

  const handleSliderChange = (key, value) => {
    onUpdateMentalState({ [key]: Number.parseInt(value, 10) });
  };

  const submitReactionResult = async (results) => {
    if (!sessionId || !isConnected) {
      return;
    }

    try {
      await api.submitReactionTest({
        sessionId,
        results,
        mentalStateAtStart: mentalState,
        mentalStateAtEnd: mentalState
      });
    } catch (error) {
      console.error('Failed to submit reaction test:', error);
    }
  };

  const submitMemoryResult = async (results) => {
    if (!sessionId || !isConnected) {
      return;
    }

    try {
      await api.submitMemoryTest({
        sessionId,
        results,
        mentalStateAtStart: mentalState,
        mentalStateAtEnd: mentalState
      });
    } catch (error) {
      console.error('Failed to submit memory test:', error);
    }
  };

  const submitColorResult = async (results) => {
    if (!sessionId || !isConnected) {
      return;
    }

    try {
      await api.submitColorTest({
        sessionId,
        results,
        mentalStateAtStart: mentalState,
        mentalStateAtEnd: mentalState
      });
    } catch (error) {
      console.error('Failed to submit color test:', error);
    }
  };

  const queueReactionRound = (attemptNumber) => {
    clearReactionTimer();
    const waitDelay = 950 + Math.random() * 1700;

    setReactionTest((prev) => ({
      ...prev,
      status: 'waiting',
      currentAttempt: attemptNumber,
      waitDelay,
      startTime: null
    }));

    reactionTimerRef.current = setTimeout(() => {
      setReactionTest((prev) => ({
        ...prev,
        status: 'ready',
        startTime: Date.now()
      }));
    }, waitDelay);
  };

  const startReactionTest = () => {
    resetReactionState();
    setActiveTest('reaction');
    setIsRunningTest(true);
    setReactionTest({
      ...reactionInitialState,
      status: 'waiting'
    });
    queueReactionRound(1);
  };

  const finishReactionTest = async (attempts) => {
    const average = attempts.reduce((sum, value) => sum + value, 0) / attempts.length;
    const best = Math.min(...attempts);
    const worst = Math.max(...attempts);
    const variance =
      attempts.reduce((sum, time) => sum + Math.pow(time - average, 2), 0) / attempts.length;
    const consistency = Math.max(0, 1 - Math.sqrt(variance) / average);

    const results = {
      attempts,
      average: Math.round(average),
      best,
      worst,
      consistency: Math.round(consistency * 100) / 100
    };

    setReactionTest({
      status: 'complete',
      attempts,
      currentAttempt: REACTION_ATTEMPTS,
      lastTime: attempts.at(-1),
      waitDelay: 0,
      startTime: null
    });
    setTestResults((prev) => ({ ...prev, reaction: results }));
    setIsRunningTest(false);
    await submitReactionResult(results);
  };

  const handleReactionClick = () => {
    if (!isRunningTest) {
      return;
    }

    if (reactionTest.status === 'waiting') {
      clearReactionTimer();
      setReactionTest((prev) => ({
        ...prev,
        status: 'too-soon'
      }));
      reactionTimerRef.current = setTimeout(() => {
        queueReactionRound(reactionTest.currentAttempt);
      }, 900);
      return;
    }

    if (reactionTest.status !== 'ready' || !reactionTest.startTime) {
      return;
    }

    const reactionTime = Date.now() - reactionTest.startTime;
    const attempts = [...reactionTest.attempts, reactionTime];

    setReactionTest((prev) => ({
      ...prev,
      attempts,
      lastTime: reactionTime,
      status: attempts.length >= REACTION_ATTEMPTS ? 'complete' : 'cooldown'
    }));

    if (attempts.length >= REACTION_ATTEMPTS) {
      finishReactionTest(attempts);
      return;
    }

    reactionTimerRef.current = setTimeout(() => {
      queueReactionRound(attempts.length + 1);
    }, 650);
  };

  const playMemorySequence = (sequence) => {
    clearMemoryTimer();
    let step = 0;

    const pulseNext = () => {
      if (step >= sequence.length) {
        setMemoryTest((prev) => ({
          ...prev,
          status: 'input',
          highlightedIndex: null,
          startedAt: Date.now()
        }));
        return;
      }

      const highlightedIndex = sequence[step];
      setMemoryTest((prev) => ({
        ...prev,
        status: 'showing',
        highlightedIndex
      }));

      memoryTimerRef.current = setTimeout(() => {
        setMemoryTest((prev) => ({
          ...prev,
          highlightedIndex: null
        }));
        step += 1;
        memoryTimerRef.current = setTimeout(pulseNext, 220);
      }, 520);
    };

    pulseNext();
  };

  const startMemoryTest = () => {
    resetMemoryState();
    const sequence = Array.from({ length: memoryInitialState.level }, () =>
      Math.floor(Math.random() * MEMORY_COLORS.length)
    );

    setActiveTest('memory');
    setIsRunningTest(true);
    setMemoryTest({
      ...memoryInitialState,
      status: 'showing',
      sequence,
      level: memoryInitialState.level
    });
    playMemorySequence(sequence);
  };

  const finishMemoryTest = async (correct, userSequence) => {
    const responseTime = memoryTest.startedAt ? Date.now() - memoryTest.startedAt : 0;
    const matchedSteps = userSequence.reduce(
      (count, selected, index) => count + (selected === memoryTest.sequence[index] ? 1 : 0),
      0
    );
    const accuracy = Math.round((matchedSteps / memoryTest.sequence.length) * 100);

    const resultSummary = {
      correct,
      level: memoryTest.level,
      accuracy,
      matchedSteps,
      sequence: memoryTest.sequence,
      userSequence
    };

    const apiPayload = {
      rounds: [
        {
          length: memoryTest.sequence.length,
          correct,
          time: Math.max(1200, responseTime)
        }
      ],
      maxSequence: correct ? memoryTest.sequence.length : matchedSteps,
      totalCorrect: correct ? 1 : 0,
      totalAttempts: 1,
      averageResponseTime: Math.max(1200, responseTime)
    };

    setMemoryTest((prev) => ({
      ...prev,
      status: correct ? 'success' : 'failure',
      userSequence,
      highlightedIndex: null
    }));
    setTestResults((prev) => ({
      ...prev,
      memory: resultSummary
    }));
    setIsRunningTest(false);
    await submitMemoryResult(apiPayload);
  };

  const handleMemoryClick = (colorIndex) => {
    if (memoryTest.status !== 'input') {
      return;
    }

    const userSequence = [...memoryTest.userSequence, colorIndex];
    const expected = memoryTest.sequence[memoryTest.userSequence.length];

    setMemoryTest((prev) => ({
      ...prev,
      userSequence
    }));

    if (colorIndex !== expected) {
      finishMemoryTest(false, userSequence);
      return;
    }

    if (userSequence.length === memoryTest.sequence.length) {
      finishMemoryTest(true, userSequence);
    }
  };

  const startColorTest = () => {
    resetColorState();
    setActiveTest('color');
    setIsRunningTest(true);
    setColorTest(buildColorRound());
  };

  const handleColorChoice = async (selectedIndex) => {
    if (colorTest.status !== 'question') {
      return;
    }

    const correct = selectedIndex === colorTest.correctIndex;
    const responseTime = colorTest.startTime ? Date.now() - colorTest.startTime : 0;

    const resultSummary = {
      correct,
      responseTime,
      difficulty: colorTest.contrast,
      selectedIndex,
      correctIndex: colorTest.correctIndex,
      targetColor: colorTest.targetColor
    };

    const apiPayload = {
      tests: [
        {
          difficulty: colorTest.contrast,
          correct,
          responseTime: Math.max(300, responseTime)
        }
      ],
      correctAnswers: correct ? 1 : 0,
      totalTests: 1,
      averageResponseTime: Math.max(300, responseTime),
      sensitivityThreshold: colorTest.contrast
    };

    setColorTest((prev) => ({
      ...prev,
      status: correct ? 'success' : 'failure',
      selectedIndex
    }));
    setTestResults((prev) => ({
      ...prev,
      color: resultSummary
    }));
    setIsRunningTest(false);
    await submitColorResult(apiPayload);
  };

  const exitActiveTest = () => {
    if (activeTest === 'reaction') {
      resetReactionState();
    }

    if (activeTest === 'memory') {
      resetMemoryState();
    }

    if (activeTest === 'color') {
      resetColorState();
    }

    setActiveTest(null);
    setIsRunningTest(false);
  };

  const restartActiveTest = () => {
    if (activeTest === 'reaction') {
      startReactionTest();
      return;
    }

    if (activeTest === 'memory') {
      startMemoryTest();
      return;
    }

    startColorTest();
  };

  const resetTests = () => {
    resetReactionState();
    resetMemoryState();
    resetColorState();
    setActiveTest(null);
    setIsRunningTest(false);
    setTestResults({});
  };

  const renderResultRow = (label, value, valueClassName = 'text-white') => (
    <div
      className="flex items-start justify-between gap-3"
      style={{ flexWrap: 'wrap' }}
    >
      <span className="text-gray-400">{label}</span>
      <span
        className={valueClassName}
        style={{ marginLeft: 'auto', overflowWrap: 'anywhere', textAlign: 'right' }}
      >
        {value}
      </span>
    </div>
  );

  const renderActiveTestActions = () => {
    if (!activeTest) {
      return null;
    }

    return (
      <div
        className="flex items-center justify-center gap-3 mt-6"
        style={{ flexWrap: 'wrap' }}
      >
        {!isRunningTest && (
          <button
            type="button"
            onClick={restartActiveTest}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Run This Test Again
          </button>
        )}
        <button
          type="button"
          onClick={exitActiveTest}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
        >
          {isRunningTest ? 'Cancel Test' : 'Back to All Tests'}
        </button>
      </div>
    );
  };

  const renderMentalStateController = () => {
    const stateConfig = [
      { key: 'focus', label: 'Focus', color: '#3B82F6', icon: Eye },
      { key: 'creativity', label: 'Creativity', color: '#8B5CF6', icon: Brain },
      { key: 'stress', label: 'Stress', color: '#EF4444', icon: Zap },
      { key: 'energy', label: 'Energy', color: '#F97316', icon: Activity }
    ];

    return (
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h4 className="text-white font-semibold mb-4 flex items-center">
          <Brain className="mr-2" size={16} />
          Mental State Controller
          <div
            className={`ml-auto w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500' : 'bg-amber-300'
            }`}
          />
        </h4>

        <div className="space-y-4">
          {stateConfig.map(({ key, label, color, icon: Icon }) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <Icon size={14} className="mr-2 text-gray-400" />
                  <label className="text-gray-300 text-sm font-medium">{label}</label>
                </div>
                <span className="text-white font-mono text-sm">{mentalState[key]}%</span>
              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={mentalState[key]}
                onInput={(event) => handleSliderChange(key, event.currentTarget.value)}
                onChange={(event) => handleSliderChange(key, event.currentTarget.value)}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                style={{
                  accentColor: color,
                  background: `linear-gradient(to right, ${color} 0%, ${color} ${mentalState[key]}%, #374151 ${mentalState[key]}%, #374151 100%)`
                }}
              />
            </div>
          ))}
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Sliders always update local state instantly. Backend sync happens only when a live session
          is active.
        </p>
      </div>
    );
  };

  const renderReactionTest = () => {
    const label =
      reactionTest.status === 'ready'
        ? 'CLICK'
        : reactionTest.status === 'waiting'
          ? 'WAIT'
          : reactionTest.status === 'too-soon'
            ? 'TOO SOON'
            : reactionTest.status === 'complete'
              ? 'COMPLETE'
              : 'READY';

    const circleClass =
      reactionTest.status === 'ready'
        ? 'bg-green-500 hover:bg-green-400 scale-105'
        : reactionTest.status === 'waiting'
          ? 'bg-yellow-500'
          : reactionTest.status === 'too-soon'
            ? 'bg-red-500'
            : reactionTest.status === 'complete'
              ? 'bg-blue-600'
              : 'bg-gray-700';

    return (
      <div className="text-center py-8">
        <h4 className="text-lg font-semibold text-white mb-4">
          Reaction Time Test
          <span className="block text-sm text-gray-400 mt-2">
            Attempt {Math.min(reactionTest.currentAttempt, REACTION_ATTEMPTS)}/{REACTION_ATTEMPTS}
          </span>
        </h4>

        <div
          className={`w-48 h-48 mx-auto rounded-full cursor-pointer transition-all duration-300 flex items-center justify-center ${circleClass}`}
          onClick={handleReactionClick}
        >
          <div className="text-white text-2xl font-bold">{label}</div>
        </div>

        <p className="text-gray-400 mt-5">
          {reactionTest.status === 'waiting' && 'Wait for the circle to turn green.'}
          {reactionTest.status === 'ready' && 'Click as fast as you can.'}
          {reactionTest.status === 'too-soon' && 'False start. Resetting the same attempt.'}
          {reactionTest.status === 'complete' && 'Five attempts captured successfully.'}
        </p>

        {reactionTest.lastTime && (
          <div className="mt-3 text-sm text-gray-400">Last response: {reactionTest.lastTime}ms</div>
        )}
      </div>
    );
  };

  const renderMemoryTest = () => {
    return (
      <div className="text-center py-8">
        <h4 className="text-lg font-semibold text-white mb-6">
          Memory Sequence Test
          <span className="block text-sm text-gray-400 mt-2">Level {memoryTest.level}</span>
        </h4>

        <div className="grid grid-cols-2 gap-4 w-52 mx-auto mb-6">
          {MEMORY_COLORS.map((color, index) => {
            const isHighlighted = memoryTest.highlightedIndex === index;
            return (
              <button
                key={color.label}
                type="button"
                className={`w-24 h-24 rounded-2xl transition-all ${color.className} ${
                  isHighlighted
                    ? 'scale-110 brightness-150 ring-4 ring-white/50'
                    : 'brightness-75 hover:brightness-100'
                }`}
                onClick={() => handleMemoryClick(index)}
                disabled={memoryTest.status !== 'input'}
              />
            );
          })}
        </div>

        <p className="text-gray-400">
          {memoryTest.status === 'showing' && 'Watch the pattern carefully.'}
          {memoryTest.status === 'input' &&
            `Repeat the sequence (${memoryTest.userSequence.length}/${memoryTest.sequence.length}).`}
          {memoryTest.status === 'success' && 'Perfect recall.'}
          {memoryTest.status === 'failure' && 'Sequence broken. Review the result and try again.'}
        </p>
      </div>
    );
  };

  const renderColorTest = () => {
    return (
      <div className="py-8">
        <div className="text-center mb-6">
          <h4 className="text-lg font-semibold text-white">Color Perception Test</h4>
          <p className="text-gray-400 mt-2">
            Match the reference swatch to the closest option.
          </p>
        </div>

        {colorTest.targetColor && (
          <div className="max-w-md mx-auto">
            <div className="mb-6 text-center">
              <div
                className="w-28 h-28 rounded-3xl mx-auto border border-white/10 shadow-lg"
                style={{ backgroundColor: toRgbString(colorTest.targetColor) }}
              />
              <div className="text-sm text-gray-500 mt-3">
                Contrast spread: {colorTest.contrast}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {colorTest.options.map((color, index) => {
                const isSelected = colorTest.selectedIndex === index;
                const isCorrect = colorTest.correctIndex === index;
                const revealState = colorTest.status === 'success' || colorTest.status === 'failure';

                return (
                  <button
                    key={`${color.join('-')}-${index}`}
                    type="button"
                    className={`h-24 rounded-2xl border transition-all ${
                      revealState && isCorrect
                        ? 'border-green-400 ring-2 ring-green-400/30'
                        : revealState && isSelected && !isCorrect
                          ? 'border-red-400 ring-2 ring-red-400/30'
                          : 'border-white/10 hover:scale-[1.02]'
                    }`}
                    style={{ backgroundColor: toRgbString(color) }}
                    onClick={() => handleColorChoice(index)}
                    disabled={colorTest.status !== 'question'}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTestInterface = () => {
    if (!activeTest) {
      return (
        <div className="text-center py-8">
          <Brain size={48} className="mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold text-white mb-2">Psychology Test Suite</h3>
          <p className="text-gray-400 mb-6">
            These tests now run as actual small interactions instead of placeholder states.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={startReactionTest}
              disabled={!sessionId}
              className="p-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 rounded-lg transition-colors"
            >
              <Timer className="mx-auto mb-2" size={24} />
              <div className="text-white font-semibold">Reaction Time</div>
              <div className="text-blue-200 text-sm">Capture five valid responses</div>
            </button>

            <button
              onClick={startMemoryTest}
              disabled={!sessionId}
              className="p-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 rounded-lg transition-colors"
            >
              <Brain className="mx-auto mb-2" size={24} />
              <div className="text-white font-semibold">Memory Sequence</div>
              <div className="text-purple-200 text-sm">Replay a short visual pattern</div>
            </button>

            <button
              onClick={startColorTest}
              disabled={!sessionId}
              className="p-4 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-700 rounded-lg transition-colors"
            >
              <Palette className="mx-auto mb-2" size={24} />
              <div className="text-white font-semibold">Color Perception</div>
              <div className="text-orange-200 text-sm">Match the reference swatch</div>
            </button>
          </div>

          {!sessionId && (
            <p className="text-gray-400 text-sm mt-4">Create a session first to enable test submission.</p>
          )}
        </div>
      );
    }

    if (activeTest === 'reaction') return renderReactionTest();
    if (activeTest === 'memory') return renderMemoryTest();
    return renderColorTest();
  };

  return (
    <div className="glass-effect rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white flex items-center">
          <Brain className="mr-2 text-purple-400" size={20} />
          Interactive Psychology
        </h3>
        <button
          onClick={resetTests}
          className="p-2 text-gray-400 hover:text-white transition-colors"
          aria-label="Reset psychology tests"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      {renderMentalStateController()}

      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-white font-semibold">Psychology Tests</h4>
          {isRunningTest && (
            <div className="flex items-center text-green-400">
              <Activity className="mr-1 animate-pulse" size={16} />
              <span className="text-sm">Test in progress...</span>
            </div>
          )}
        </div>

        {renderTestInterface()}
        {renderActiveTestActions()}
      </div>

      {Object.keys(testResults).length > 0 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h4 className="text-white font-semibold mb-4">Recent Results</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {testResults.reaction && (
              <div className="bg-gray-700 p-3 rounded-lg" style={{ minWidth: 0 }}>
                <h5 className="text-blue-400 font-semibold mb-2 flex items-center">
                  <Timer className="mr-1" size={16} />
                  Reaction Time
                </h5>
                <div className="text-sm space-y-2">
                  {renderResultRow('Average', `${testResults.reaction.average}ms`)}
                  {renderResultRow('Best', `${testResults.reaction.best}ms`, 'text-green-400')}
                  {renderResultRow(
                    'Consistency',
                    `${(testResults.reaction.consistency * 100).toFixed(1)}%`,
                    'text-yellow-400'
                  )}
                </div>
              </div>
            )}

            {testResults.memory && (
              <div className="bg-gray-700 p-3 rounded-lg" style={{ minWidth: 0 }}>
                <h5 className="text-purple-400 font-semibold mb-2 flex items-center">
                  <Brain className="mr-1" size={16} />
                  Memory Test
                </h5>
                <div className="text-sm space-y-2">
                  {renderResultRow(
                    'Result',
                    testResults.memory.correct ? 'Correct' : 'Incorrect',
                    testResults.memory.correct ? 'text-green-400' : 'text-red-400'
                  )}
                  {renderResultRow(
                    'Matched',
                    `${testResults.memory.matchedSteps}/${testResults.memory.level}`
                  )}
                  {renderResultRow('Accuracy', `${testResults.memory.accuracy}%`, 'text-yellow-400')}
                </div>
              </div>
            )}

            {testResults.color && (
              <div className="bg-gray-700 p-3 rounded-lg" style={{ minWidth: 0 }}>
                <h5 className="text-orange-400 font-semibold mb-2 flex items-center">
                  <Palette className="mr-1" size={16} />
                  Color Perception
                </h5>
                <div className="text-sm space-y-2">
                  {renderResultRow(
                    'Result',
                    testResults.color.correct ? 'Correct' : 'Incorrect',
                    testResults.color.correct ? 'text-green-400' : 'text-red-400'
                  )}
                  {renderResultRow('Time', `${testResults.color.responseTime}ms`)}
                  {renderResultRow('Contrast', testResults.color.difficulty, 'text-yellow-400')}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractivePsychology;
