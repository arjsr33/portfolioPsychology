import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Brain, Cpu, Zap } from 'lucide-react';

const lerp = (min, max, value) => min + (max - min) * value;

const inputPalette = {
  focus: '#3B82F6',
  creativity: '#8B5CF6',
  stress: '#EF4444',
  energy: '#F97316'
};

const hiddenPalette = '#14B8A6';
const outputPalette = {
  consciousness: '#EC4899',
  emotion: '#F59E0B',
  cognition: '#6366F1'
};

const buildNetwork = (mentalState, consciousnessScore) => {
  const inputs = [
    { id: 'input-focus', x: 54, y: 52, layer: 'input', type: 'focus', activation: mentalState.focus / 100 },
    {
      id: 'input-creativity',
      x: 54,
      y: 102,
      layer: 'input',
      type: 'creativity',
      activation: mentalState.creativity / 100
    },
    { id: 'input-stress', x: 54, y: 152, layer: 'input', type: 'stress', activation: mentalState.stress / 100 },
    { id: 'input-energy', x: 54, y: 202, layer: 'input', type: 'energy', activation: mentalState.energy / 100 }
  ];

  const hidden1Activations = [
    (mentalState.focus * 0.62 + mentalState.energy * 0.38) / 100,
    (mentalState.creativity * 0.58 + mentalState.energy * 0.42) / 100,
    ((100 - mentalState.stress) * 0.52 + mentalState.focus * 0.48) / 100,
    (mentalState.focus * 0.35 + mentalState.creativity * 0.4 + mentalState.energy * 0.25) / 100,
    ((100 - mentalState.stress) * 0.34 + mentalState.creativity * 0.66) / 100,
    (mentalState.energy * 0.55 + (100 - mentalState.stress) * 0.45) / 100
  ];

  const hidden2Activations = [
    (hidden1Activations[0] * 0.46 + hidden1Activations[3] * 0.54),
    (hidden1Activations[1] * 0.6 + hidden1Activations[4] * 0.4),
    (hidden1Activations[2] * 0.52 + hidden1Activations[5] * 0.48),
    (hidden1Activations[3] * 0.42 + hidden1Activations[4] * 0.33 + hidden1Activations[5] * 0.25)
  ];

  const outputs = [
    {
      id: 'output-consciousness',
      x: 366,
      y: 70,
      layer: 'output',
      type: 'consciousness',
      activation: consciousnessScore / 100
    },
    {
      id: 'output-emotion',
      x: 366,
      y: 122,
      layer: 'output',
      type: 'emotion',
      activation: (mentalState.creativity * 0.4 + mentalState.energy * 0.3 + (100 - mentalState.stress) * 0.3) / 100
    },
    {
      id: 'output-cognition',
      x: 366,
      y: 174,
      layer: 'output',
      type: 'cognition',
      activation: (mentalState.focus * 0.55 + (100 - mentalState.stress) * 0.45) / 100
    }
  ];

  const hidden1 = hidden1Activations.map((activation, index) => ({
    id: `hidden1-${index}`,
    x: 160,
    y: 30 + index * 32,
    layer: 'hidden1',
    type: 'processing',
    activation
  }));

  const hidden2 = hidden2Activations.map((activation, index) => ({
    id: `hidden2-${index}`,
    x: 262,
    y: 52 + index * 42,
    layer: 'hidden2',
    type: 'integration',
    activation
  }));

  const nodes = [...inputs, ...hidden1, ...hidden2, ...outputs];
  const nodeById = Object.fromEntries(nodes.map((node) => [node.id, node]));

  const connectionPairs = [
    ['input-focus', 'hidden1-0'],
    ['input-focus', 'hidden1-2'],
    ['input-focus', 'hidden1-3'],
    ['input-creativity', 'hidden1-1'],
    ['input-creativity', 'hidden1-3'],
    ['input-creativity', 'hidden1-4'],
    ['input-stress', 'hidden1-2'],
    ['input-stress', 'hidden1-5'],
    ['input-energy', 'hidden1-0'],
    ['input-energy', 'hidden1-1'],
    ['input-energy', 'hidden1-3'],
    ['input-energy', 'hidden1-5'],
    ['hidden1-0', 'hidden2-0'],
    ['hidden1-0', 'hidden2-3'],
    ['hidden1-1', 'hidden2-1'],
    ['hidden1-1', 'hidden2-3'],
    ['hidden1-2', 'hidden2-0'],
    ['hidden1-2', 'hidden2-2'],
    ['hidden1-3', 'hidden2-0'],
    ['hidden1-3', 'hidden2-1'],
    ['hidden1-3', 'hidden2-3'],
    ['hidden1-4', 'hidden2-1'],
    ['hidden1-4', 'hidden2-3'],
    ['hidden1-5', 'hidden2-2'],
    ['hidden1-5', 'hidden2-3'],
    ['hidden2-0', 'output-consciousness'],
    ['hidden2-0', 'output-cognition'],
    ['hidden2-1', 'output-consciousness'],
    ['hidden2-1', 'output-emotion'],
    ['hidden2-2', 'output-emotion'],
    ['hidden2-2', 'output-cognition'],
    ['hidden2-3', 'output-consciousness'],
    ['hidden2-3', 'output-emotion'],
    ['hidden2-3', 'output-cognition']
  ];

  const connections = connectionPairs.map(([fromId, toId]) => {
    const from = nodeById[fromId];
    const to = nodeById[toId];
    return {
      id: `${fromId}-${toId}`,
      from,
      to,
      strength: Math.min(1, from.activation * 0.52 + to.activation * 0.48),
      active: from.activation > 0.28 && to.activation > 0.3
    };
  });

  return { nodes, connections };
};

const getNodeColor = (node) => {
  if (node.layer === 'input') {
    return inputPalette[node.type];
  }

  if (node.layer === 'output') {
    return outputPalette[node.type];
  }

  return hiddenPalette;
};

const layerLabel = {
  hidden1: 'Processing',
  hidden2: 'Integration',
  input: 'Input',
  output: 'Output'
};

const NeuralNetwork = ({ isActive = true, consciousnessScore, mentalState }) => {
  const [phase, setPhase] = useState(0);
  const animationRef = useRef(null);

  const { nodes, connections } = useMemo(
    () => buildNetwork(mentalState, consciousnessScore),
    [consciousnessScore, mentalState]
  );

  useEffect(() => {
    if (!isActive) {
      setPhase(0);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return undefined;
    }

    const tick = () => {
      setPhase((prev) => (prev + 0.04) % (Math.PI * 2));
      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive]);

  const layerStats = useMemo(() => {
    const stats = {
      input: { count: 0, active: 0 },
      hidden1: { count: 0, active: 0 },
      hidden2: { count: 0, active: 0 },
      output: { count: 0, active: 0 }
    };

    nodes.forEach((node) => {
      stats[node.layer].count += 1;
      if (node.activation > 0.35) {
        stats[node.layer].active += 1;
      }
    });

    return stats;
  }, [nodes]);

  const networkActivity = useMemo(() => {
    const totalActivation = nodes.reduce((sum, node) => sum + node.activation, 0);
    return totalActivation / nodes.length;
  }, [nodes]);

  const activeConnections = connections.filter((connection) => connection.active).length;

  return (
    <div className="glass-effect rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white flex items-center">
          <Brain className="mr-2 text-purple-400" size={20} />
          Neural Network
        </h3>
        <div className="flex items-center">
          {isActive ? (
            <>
              <Zap className="text-green-400 mr-2" size={16} />
              <span className="text-green-400 text-sm">State-driven</span>
            </>
          ) : (
            <>
              <Cpu className="text-gray-400 mr-2" size={16} />
              <span className="text-gray-400 text-sm">Paused</span>
            </>
          )}
        </div>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 mb-4">
        <svg width="420" height="240" viewBox="0 0 420 240" className="w-full">
          {connections.map((connection, index) => {
            const glow = isActive ? Math.sin(phase + index * 0.3) * 0.12 : -0.08;
            const opacity = connection.active ? lerp(0.22, 0.88, connection.strength + glow) : 0.12;
            const width = connection.active ? lerp(1.2, 3.4, connection.strength) : 1;
            return (
              <line
                key={connection.id}
                x1={connection.from.x}
                y1={connection.from.y}
                x2={connection.to.x}
                y2={connection.to.y}
                stroke={connection.active ? '#EC4899' : '#374151'}
                strokeWidth={width}
                opacity={opacity}
                strokeLinecap="round"
              />
            );
          })}

          {nodes.map((node, index) => {
            const pulse = isActive ? Math.sin(phase + index * 0.35) * 1.4 : 0;
            const radius = lerp(
              node.layer === 'input' || node.layer === 'output' ? 10 : 8,
              node.layer === 'input' || node.layer === 'output' ? 15 : 12,
              node.activation
            );
            const color = getNodeColor(node);

            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + pulse}
                  fill={color}
                  opacity={Math.max(0.2, node.activation)}
                  stroke="#1F2937"
                  strokeWidth="2"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius + pulse + 5}
                  fill="none"
                  stroke={color}
                  opacity={isActive ? 0.18 + node.activation * 0.16 : 0.08}
                  strokeWidth="1.5"
                />
                {(node.layer === 'input' || node.layer === 'output') && (
                  <text
                    x={node.layer === 'input' ? node.x - 34 : node.x + 22}
                    y={node.y + 4}
                    fill="#9CA3AF"
                    fontSize="11"
                    textAnchor={node.layer === 'input' ? 'end' : 'start'}
                  >
                    {node.type}
                  </text>
                )}
              </g>
            );
          })}

          <text x="54" y="20" fill="#9CA3AF" fontSize="12" textAnchor="middle">
            Input
          </text>
          <text x="160" y="20" fill="#9CA3AF" fontSize="12" textAnchor="middle">
            Hidden 1
          </text>
          <text x="262" y="20" fill="#9CA3AF" fontSize="12" textAnchor="middle">
            Hidden 2
          </text>
          <text x="366" y="20" fill="#9CA3AF" fontSize="12" textAnchor="middle">
            Output
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-gray-800 p-3 rounded-lg">
          <div className="text-gray-400 text-sm">Network Activity</div>
          <div className="text-white font-semibold text-lg">{Math.round(networkActivity * 100)}%</div>
          <div className="w-full bg-gray-700 rounded-full h-2 mt-1">
            <div
              className="h-2 rounded-full transition-all duration-500"
              style={{
                width: `${networkActivity * 100}%`,
                backgroundColor: 'var(--season-accent)'
              }}
            />
          </div>
        </div>

        <div className="bg-gray-800 p-3 rounded-lg">
          <div className="text-gray-400 text-sm">Active Connections</div>
          <div className="text-white font-semibold text-lg">{activeConnections}</div>
          <div className="text-gray-500 text-xs">of {connections.length} routes</div>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-gray-300 font-semibold text-sm">Layer Analysis</h4>
        {Object.entries(layerStats).map(([layer, stats]) => {
          const percentage = (stats.active / stats.count) * 100;
          const color =
            layer === 'input'
              ? 'bg-blue-500'
              : layer === 'output'
                ? 'bg-purple-500'
                : 'bg-green-500';

          return (
            <div key={layer} className="flex items-center justify-between text-sm">
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-2 ${color}`} />
                <span className="text-gray-400 w-20">{layerLabel[layer]}</span>
              </div>
              <div className="text-white">
                {stats.active}/{stats.count} active
              </div>
              <div className="w-16 bg-gray-700 rounded-full h-1">
                <div className={`${color} h-1 rounded-full`} style={{ width: `${percentage}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-700 text-xs text-gray-500">
        <div className="mb-2">
          <strong>Network State:</strong>{' '}
          {networkActivity > 0.78
            ? 'High-throughput cognition with strong cross-layer coherence.'
            : networkActivity > 0.58
              ? 'Balanced processing with clear signal routing.'
              : 'Lower activation, suggesting a quieter or recovering state.'}
        </div>
        <div>
          <strong>Interpretation:</strong>{' '}
          This view now maps directly to the mental-state sliders instead of generating random motion,
          so a session change has a readable reason behind it.
        </div>
      </div>
    </div>
  );
};

export default NeuralNetwork;
