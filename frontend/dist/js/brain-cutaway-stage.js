import * as THREE from '/vendor/three.module.min.js';
import { OrbitControls } from '/vendor/OrbitControls.js';
import { attachBrainSynapseField } from '/js/brain-synapse-field.js';

const stageConfigMap = {
  visual: {
    camera: new THREE.Vector3(0, 0, 0.36),
    intensity: 1.02
  },
  responsive: {
    camera: new THREE.Vector3(0, 0, 0.36),
    intensity: 1.05
  },
  cognition: {
    camera: new THREE.Vector3(0, 0, 0.36),
    intensity: 1.08
  },
  subconscious: {
    camera: new THREE.Vector3(0, 0, 0.38),
    intensity: 1.03
  }
};

export const initBrainCutawayStage = ({
  canvasId,
  region = 'visual',
  background = '#000000'
}) => {
  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    return () => {};
  }

  const config = stageConfigMap[region] || stageConfigMap.visual;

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

  let animationId = 0;
  let disposed = false;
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
    if (disposed) {
      return;
    }

    const time = performance.now() * 0.001;
    controls.update();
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
    synapseField?.dispose();
    scene.traverse((child) => {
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
    renderer.dispose();
  };
};
