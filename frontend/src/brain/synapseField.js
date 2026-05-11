import * as THREE from 'three';

import brainPathData from './assets/brain-paths.json';

const pathCache = new Map();
let particleTextureCache = null;

function getParticleTexture() {
  if (particleTextureCache) {
    return particleTextureCache;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(240,251,255,0.92)');
  gradient.addColorStop(0.7, 'rgba(206,239,255,0.35)');
  gradient.addColorStop(1, 'rgba(206,239,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  particleTextureCache = texture;
  return texture;
}

function median(values) {
  if (!values.length) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

function matchesRegion(center, region, thresholds) {
  const { x: thresholdX, y: thresholdY } = thresholds;

  switch (region) {
    case 'visual':
      return center.x < thresholdX && center.y >= thresholdY;
    case 'responsive':
      return center.x < thresholdX && center.y < thresholdY;
    case 'cognition':
      return center.x >= thresholdX && center.y >= thresholdY;
    case 'subconscious':
      return center.x >= thresholdX && center.y < thresholdY;
    default:
      return true;
  }
}

async function loadCurvePaths(cacheKey = 'bundled-brain-paths') {
  if (!pathCache.has(cacheKey)) {
    pathCache.set(cacheKey, Promise.resolve(brainPathData.paths || []));
  }

  return pathCache.get(cacheKey);
}

function buildCurves(paths, { region = 'all', scale = 18, centerMode = 'region' }) {
  const allPathData = [];
  const allBounds = new THREE.Box3();

  paths.forEach((path) => {
    const points = [];
    let centerX = 0;
    let centerY = 0;
    let centerZ = 0;
    let count = 0;

    for (let index = 0; index < path.length; index += 3) {
      const point = new THREE.Vector3(
        path[index] * scale,
        path[index + 1] * scale,
        path[index + 2] * scale
      );
      points.push(point);
      allBounds.expandByPoint(point);
      centerX += point.x;
      centerY += point.y;
      centerZ += point.z;
      count += 1;
    }

    const center = new THREE.Vector3(centerX / count, centerY / count, centerZ / count);
    allPathData.push({ points, center });
  });

  const thresholds = {
    x: median(allPathData.map((entry) => entry.center.x)),
    y: median(allPathData.map((entry) => entry.center.y))
  };

  const filteredPaths = allPathData
    .filter((entry) => matchesRegion(entry.center, region, thresholds))
    .map((entry) => entry.points);

  if (!filteredPaths.length) {
    return {
      curves: [],
      size: new THREE.Vector3(1, 1, 1),
      points: []
    };
  }

  const filteredBounds = new THREE.Box3();
  filteredPaths.forEach((points) => {
    points.forEach((point) => filteredBounds.expandByPoint(point));
  });
  const bounds = centerMode === 'global' ? allBounds : filteredBounds;
  const offset = bounds.getCenter(new THREE.Vector3());
  const centeredPoints = [];
  const centeredCurves = filteredPaths.map((points) => {
    const centeredPath = points.map((point) => point.clone().sub(offset));
    centeredPoints.push(...centeredPath);
    return new THREE.CatmullRomCurve3(centeredPath);
  });

  return {
    curves: centeredCurves,
    size: bounds.getSize(new THREE.Vector3()),
    points: centeredPoints
  };
}

export async function attachBrainSynapseField(
  scene,
  {
    color = '#7cb9d6',
    region = 'all',
    centerMode = 'region',
    renderStyle = 'soft',
    scale = 18,
    yOffset = 0.3,
    rotationY = 0,
    rotationX = 0,
    tubeOpacity = 0.2,
    particleSize = 0.05,
    particleDensity = 4,
    thicknessScale = 1,
    driftSpeed = 0.00035
  } = {}
) {
  const paths = await loadCurvePaths();
  const { curves, size, points } = buildCurves(paths, { region, scale, centerMode });
  const classicStyle = renderStyle === 'classic';
  const referenceStyle = renderStyle === 'reference';
  const pointStyle = referenceStyle || !classicStyle;

  const group = new THREE.Group();
  const baseScale = new THREE.Vector3(1, 1, 1);
  group.position.y = yOffset;
  group.rotation.y = rotationY;
  group.rotation.x = rotationX;
  group.scale.copy(baseScale);

  const outerTubeMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: tubeOpacity,
    blending: classicStyle || referenceStyle ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthTest: !(classicStyle || referenceStyle),
    depthWrite: false,
    toneMapped: false
  });

  const innerTubeMaterial = new THREE.MeshBasicMaterial({
    color: '#c5f8ff',
    transparent: true,
    opacity: Math.min(1, tubeOpacity * (classicStyle || referenceStyle ? 1.8 : 1.15)),
    blending: THREE.AdditiveBlending,
    depthTest: !(classicStyle || referenceStyle),
    depthWrite: false,
    toneMapped: false
  });

  const particleData = [];
  let particleGeometry = null;
  let particleMaterial = null;
  let pointParticles = null;
  const particleMeshes = [];

  if (classicStyle) {
    particleGeometry = new THREE.SphereGeometry(particleSize, 8, 8);
    particleMaterial = new THREE.MeshBasicMaterial({
      color: '#f3feff',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
  } else {
    const particlePositions = new Float32Array(curves.length * particleDensity * 3);
    particleGeometry = new THREE.BufferGeometry();
    particleMaterial = new THREE.PointsMaterial({
      color: '#f3feff',
      map: getParticleTexture(),
      size: referenceStyle ? Math.max(0.004, particleSize) : Math.max(2.5, particleSize * 220),
      sizeAttenuation: true,
      transparent: true,
      opacity: referenceStyle ? 0.32 : 0.18,
      blending: THREE.AdditiveBlending,
      depthTest: !referenceStyle,
      depthWrite: false,
      toneMapped: false,
      alphaTest: 0.02
    });
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  }

  const referenceThicknessScale = referenceStyle ? Math.max(1, scale) : 1;

  curves.forEach((curve) => {
    const outerRadius = classicStyle
      ? (0.008 + Math.random() * 0.016) * thicknessScale
      : (
          (referenceStyle ? 0.00085 : 0.0018) +
          Math.random() * (referenceStyle ? 0.00038 : 0.0025)
        ) *
        thicknessScale *
        referenceThicknessScale;
    const innerRadius = outerRadius * (classicStyle ? 0.35 : referenceStyle ? 0.5 : 0.44);
    const outerTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 72, outerRadius, 6, false),
      outerTubeMaterial
    );
    const innerTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 72, innerRadius, 5, false),
      innerTubeMaterial
    );
    group.add(outerTube, innerTube);

    for (let index = 0; index < particleDensity; index += 1) {
      const particleDatum = {
        curve,
        progress: Math.random(),
        speed: 0.035 + Math.random() * 0.05,
        wobble: Math.random() * Math.PI * 2
      };
      particleData.push(particleDatum);
      if (classicStyle) {
        const particle = new THREE.Mesh(particleGeometry, particleMaterial);
        particle.userData = particleDatum;
        group.add(particle);
        particleMeshes.push(particle);
      }
    }
  });

  if (pointStyle) {
    pointParticles = new THREE.Points(particleGeometry, particleMaterial);
    group.add(pointParticles);
  }

  scene.add(group);

  let intensity = 1;

  return {
    group,
    sourceSize: size.clone(),
    sourcePoints: points.map((point) => point.clone()),
    setBaseScale(nextScale) {
      if (nextScale instanceof THREE.Vector3) {
        baseScale.copy(nextScale);
      } else if (Array.isArray(nextScale)) {
        baseScale.set(nextScale[0], nextScale[1], nextScale[2]);
      } else {
        baseScale.setScalar(nextScale);
      }
    },
    setPosition(nextPosition) {
      group.position.copy(nextPosition);
    },
    setIntensity(nextIntensity) {
      intensity = nextIntensity;
    },
    update(timeSeconds, extraPulse = 1, reveal = 1) {
      const energy = intensity * extraPulse;
      if (driftSpeed !== 0) {
        group.rotation.y += driftSpeed * energy;
      }
      const revealOpacity = THREE.MathUtils.clamp(reveal, 0, 1);
      if (classicStyle) {
        group.scale.copy(baseScale);
      } else if (referenceStyle) {
        group.scale.copy(baseScale);
      } else {
        group.scale.copy(baseScale).multiplyScalar(0.985 + revealOpacity * 0.02);
      }
      if (classicStyle) {
        outerTubeMaterial.opacity = tubeOpacity * (0.45 + energy * 0.22) * revealOpacity;
        innerTubeMaterial.opacity = Math.min(1, tubeOpacity * 1.7) * (0.52 + energy * 0.18) * revealOpacity;
        particleMaterial.opacity = (0.24 + energy * 0.18) * revealOpacity;

        particleMeshes.forEach((particle, index) => {
          const progress =
            (particle.userData.progress + timeSeconds * particle.userData.speed * (0.45 + energy * 0.25)) % 1;
          const point = particle.userData.curve.getPointAt(progress);
          particle.position.copy(point);
          const scalePulse = 0.85 + Math.sin(timeSeconds * 4 + index * 0.6 + particle.userData.wobble) * 0.22;
          particle.scale.setScalar(scalePulse + energy * 0.14);
        });
      } else if (referenceStyle) {
        const particlePositions = particleGeometry.attributes.position.array;
        outerTubeMaterial.opacity = tubeOpacity * (0.78 + energy * 0.12) * revealOpacity;
        innerTubeMaterial.opacity =
          Math.min(0.94, tubeOpacity * 3.2) * (0.82 + energy * 0.08) * revealOpacity;
        particleMaterial.opacity = (0.32 + energy * 0.06) * revealOpacity;
        particleMaterial.size = Math.max(0.004, particleSize * (0.96 + energy * 0.05));

        particleData.forEach((particle, index) => {
          const progress =
            (particle.progress + timeSeconds * particle.speed * (0.5 + energy * 0.16)) % 1;
          const point = particle.curve.getPointAt(progress);
          particlePositions[index * 3] = point.x;
          particlePositions[index * 3 + 1] = point.y;
          particlePositions[index * 3 + 2] = point.z;
        });
        particleGeometry.attributes.position.needsUpdate = true;
      } else {
        const particlePositions = particleGeometry.attributes.position.array;
        outerTubeMaterial.opacity = tubeOpacity * (0.16 + energy * 0.08) * revealOpacity;
        innerTubeMaterial.opacity = Math.min(0.24, tubeOpacity * 1.15) * (0.42 + energy * 0.12) * revealOpacity;
        particleMaterial.opacity = (0.05 + energy * 0.04) * revealOpacity;
        particleMaterial.size = Math.max(2.5, particleSize * 220 * (0.92 + energy * 0.06));

        particleData.forEach((particle, index) => {
          const progress =
            (particle.progress + timeSeconds * particle.speed * (0.45 + energy * 0.22)) % 1;
          const point = particle.curve.getPointAt(progress);
          particlePositions[index * 3] = point.x;
          particlePositions[index * 3 + 1] = point.y;
          particlePositions[index * 3 + 2] = point.z;
        });
        particleGeometry.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      group.parent?.remove(group);
      group.traverse((child) => {
        if (child.geometry) {
          child.geometry.dispose();
        }
      });
      outerTubeMaterial.dispose();
      innerTubeMaterial.dispose();
      particleMaterial.dispose();
    }
  };
}
