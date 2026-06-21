import * as THREE from 'three';

import { attachBrainSynapseField } from './synapseField.js';

export const synapseRegionConfig = {
  visual: {
    camera: new THREE.Vector3(0, 0, 0.42),
    intensity: 1.08,
    fieldScale: 1.6
  },
  responsive: {
    camera: new THREE.Vector3(0, 0, 0.44),
    intensity: 1.16,
    fieldScale: 1.72
  },
  cognition: {
    camera: new THREE.Vector3(0, 0, 0.42),
    intensity: 1.12,
    fieldScale: 1.6
  },
  subconscious: {
    camera: new THREE.Vector3(0, 0, 0.42),
    intensity: 1.08,
    fieldScale: 1.6
  }
};

export function getSynapseRegionConfig(region = 'visual') {
  return synapseRegionConfig[region] || synapseRegionConfig.visual;
}

export function createBrainSpace(name = 'brain-rig') {
  const group = new THREE.Group();
  group.name = name;
  return group;
}

export function disposeObjectTree(root) {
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
}

export function normalizeBrainModel(model, { targetSize = 4.8, yOffset = 0.12 } = {}) {
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);
  const scale = targetSize / maxDimension;

  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -center.y * scale + yOffset, -center.z * scale);
  model.updateMatrixWorld(true);

  const normalizedBox = new THREE.Box3().setFromObject(model);
  return {
    box: normalizedBox,
    sphere: normalizedBox.getBoundingSphere(new THREE.Sphere()),
    scale
  };
}

function getSynapseOptions({ mode = 'cutaway', region = 'visual', color = '#2f7cf6' } = {}) {
  if (mode === 'home') {
    return {
      color,
      region: 'all',
      centerMode: 'global',
      renderStyle: 'reference',
      scale: 18,
      yOffset: 0,
      tubeOpacity: 0.22,
      particleDensity: 14,
      particleSize: 0.012,
      thicknessScale: 1.28,
      driftSpeed: 0
    };
  }

  if (mode === 'context') {
    return {
      color,
      region: 'all',
      centerMode: 'global',
      renderStyle: 'reference',
      scale: getSynapseRegionConfig(region).fieldScale || 1.6,
      yOffset: 0,
      tubeOpacity: 0.055,
      particleDensity: 4,
      particleSize: 0.006,
      thicknessScale: 0.8,
      driftSpeed: 0
    };
  }

  return {
    color,
    region,
    centerMode: 'global',
    renderStyle: 'reference',
    scale: getSynapseRegionConfig(region).fieldScale || 1.6,
    yOffset: 0,
    tubeOpacity: 0.34,
    particleDensity: 16,
    particleSize: 0.012,
    thicknessScale: 1.55,
    driftSpeed: 0
  };
}

export async function attachRigSynapseField(parent, options = {}) {
  const field = await attachBrainSynapseField(parent, getSynapseOptions(options));
  field.group.name = options.mode === 'home' ? 'home-synapse-field' : `${options.region || 'visual'}-synapse-field`;
  return field;
}
