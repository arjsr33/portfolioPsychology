import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import {
  attachRigSynapseField,
  createBrainSpace,
  disposeObjectTree,
  getSynapseRegionConfig
} from '../brain/rig.js';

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

    const config = getSynapseRegionConfig(region);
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
    const brainSpace = createBrainSpace(`${region}-brain-cutaway`);
    scene.add(brainSpace);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.001, 5);
    camera.position.copy(config.camera);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 0.46;
    controls.enableZoom = true;
    controls.minDistance = 0.035;
    controls.maxDistance = 1.05;
    controls.autoRotate = false;
    controls.target.set(0, 0, 0);

    let mounted = true;
    let animationFrame = 0;
    let contextField = null;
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

    attachRigSynapseField(brainSpace, {
      mode: 'context',
      color: '#31556a',
      region: 'all'
    })
      .then((field) => {
        contextField = field;
        contextField.setIntensity(0.72);
      })
      .catch((error) => {
        console.error('Failed to attach synapse context field:', error);
      });

    attachRigSynapseField(brainSpace, {
      mode: 'cutaway',
      color: '#7ed7f7',
      region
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
      contextField?.update(time, activity * 0.55, 1);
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
      contextField?.dispose();
      synapseField?.dispose();
      disposeObjectTree(scene);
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
