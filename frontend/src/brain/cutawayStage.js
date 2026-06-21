import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  attachRigSynapseField,
  createBrainSpace,
  disposeObjectTree,
  getSynapseRegionConfig
} from './rig.js';

export const initBrainCutawayStage = ({
  canvasId,
  region = 'visual',
  background = '#000000'
}) => {
  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    return () => {};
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
  scene.background = new THREE.Color(background);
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

  let animationId = 0;
  let disposed = false;
  let contextField = null;
  let synapseField = null;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    camera.aspect = rect.width / rect.height;
    camera.position.copy(config.camera);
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
    if (disposed) {
      return;
    }

    const time = performance.now() * 0.001;
    controls.update();
    contextField?.update(time, 0.55, 1);
    synapseField?.update(time, 1, 1);

    renderer.render(scene, camera);
    animationId = window.requestAnimationFrame(animate);
  };

  resize();
  animate();
  window.addEventListener('resize', resize);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(animationId);
    window.removeEventListener('resize', resize);
    controls.dispose();
    contextField?.dispose();
    synapseField?.dispose();
    disposeObjectTree(scene);
    renderer.dispose();
  };
};
