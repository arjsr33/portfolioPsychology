import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { attachBrainSynapseField } from '../lib/brainSynapseField.js';

const regionConfigMap = {
  cognition: {
    camera: new THREE.Vector3(0, 0, 0.36),
    intensity: 1.08
  },
  subconscious: {
    camera: new THREE.Vector3(0, 0, 0.38),
    intensity: 1.03
  }
};

const disposeScene = (root) => {
  root.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        material.map?.dispose?.();
        material.dispose?.();
      });
    }
  });
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const ReactThreeStage = ({
  consciousnessScore = 60,
  mentalState = {
    focus: 50,
    creativity: 50,
    stress: 30,
    energy: 60
  },
  isActive = true,
  region = 'cognition'
}) => {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    consciousnessScore,
    mentalState,
    isActive
  });

  useEffect(() => {
    stateRef.current = {
      consciousnessScore,
      mentalState,
      isActive
    };
  }, [consciousnessScore, mentalState, isActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const config = regionConfigMap[region] || regionConfigMap.cognition;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');

    const camera = new THREE.PerspectiveCamera(58, 1, 0.001, 5);
    camera.position.copy(config.camera);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 0.22;
    controls.maxDistance = 0.85;
    controls.autoRotate = false;
    controls.target.set(0, 0, 0);

    let mounted = true;
    let animationFrame = 0;
    let synapseField = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };

    attachBrainSynapseField(scene, {
      color: '#2f7cf6',
      region,
      centerMode: 'region',
      renderStyle: 'reference',
      scale: 1,
      yOffset: 0,
      tubeOpacity: 0.16,
      particleDensity: 10,
      particleSize: 0.008,
      thicknessScale: 1,
      driftSpeed: 0
    })
      .then((field) => {
        synapseField = field;
        synapseField.setIntensity(config.intensity);
      })
      .catch((error) => {
        console.error('Failed to attach synapse field:', error);
      });

    const animate = () => {
      if (!mounted) {
        return;
      }

      const { focus, creativity, stress, energy } = stateRef.current.mentalState;
      const activity = stateRef.current.isActive ? 1 : 0.7;
      const pulse = clamp((focus + creativity + energy - stress) / 300, 0.12, 0.72);
      const time = performance.now() * 0.001;

      controls.update();
      synapseField?.update(time, activity * (0.92 + pulse * 0.35), 1);

      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(animate);
    };

    resize();
    animate();
    window.addEventListener('resize', resize);

    return () => {
      mounted = false;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
      controls.dispose();
      synapseField?.dispose();
      disposeScene(scene);
      renderer.dispose();
    };
  }, [region]);

  return (
    <div className="three-stage">
      <canvas ref={canvasRef} className="three-stage-canvas" />
    </div>
  );
};

export default ReactThreeStage;
