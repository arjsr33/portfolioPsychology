import * as THREE from 'three';

let particleTextureCache = null;

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createParticleTexture() {
  if (particleTextureCache) {
    return particleTextureCache;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.28, 'rgba(216,249,255,0.92)');
  gradient.addColorStop(0.68, 'rgba(121,215,237,0.28)');
  gradient.addColorStop(1, 'rgba(121,215,237,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  particleTextureCache = texture;
  return texture;
}

function getMeshToParentMatrix(brainMesh, targetParent) {
  brainMesh.updateWorldMatrix(true, false);
  targetParent?.updateWorldMatrix?.(true, false);

  const parentInverse = new THREE.Matrix4();
  if (targetParent) {
    parentInverse.copy(targetParent.matrixWorld).invert();
  }

  return parentInverse.multiply(brainMesh.matrixWorld);
}

function collectCortexPoints(brainMesh, targetParent, maxSamples = 9000) {
  const position = brainMesh.geometry?.attributes?.position;
  if (!position) {
    return [];
  }

  if (!brainMesh.geometry.boundingBox) {
    brainMesh.geometry.computeBoundingBox();
  }

  const matrix = getMeshToParentMatrix(brainMesh, targetParent);
  const localBox = brainMesh.geometry.boundingBox;
  const transformedBox = localBox.clone().applyMatrix4(matrix);
  const localCenter = transformedBox.getCenter(new THREE.Vector3());
  const worldishSize = transformedBox.getSize(new THREE.Vector3());

  const points = [];
  const step = Math.max(1, Math.floor(position.count / maxSamples));
  for (let index = 0; index < position.count; index += step) {
    const point = new THREE.Vector3(
      position.getX(index),
      position.getY(index),
      position.getZ(index)
    ).applyMatrix4(matrix);

    const normalizedY = (point.y - (localCenter.y - worldishSize.y / 2)) / Math.max(worldishSize.y, 0.001);
    const normalizedZ = Math.abs(point.z - localCenter.z) / Math.max(worldishSize.z / 2, 0.001);
    if (normalizedY > 0.08 && normalizedZ < 1.08) {
      points.push(point);
    }
  }

  return points;
}

function createInternalPoint(point, center, random, insetMin = 0.74, insetMax = 0.96) {
  const inset = insetMin + random() * (insetMax - insetMin);
  return center.clone().lerp(point, inset);
}

function clampToBrainVolume(point, center, radii, margin = 0.82) {
  const offset = point.clone().sub(center);
  const normalized = new THREE.Vector3(
    offset.x / Math.max(radii.x, 0.001),
    offset.y / Math.max(radii.y, 0.001),
    offset.z / Math.max(radii.z, 0.001)
  );
  const length = normalized.length();

  if (length <= margin) {
    return point;
  }

  normalized.multiplyScalar(margin / Math.max(length, 0.001));
  return new THREE.Vector3(
    center.x + normalized.x * radii.x,
    center.y + normalized.y * radii.y,
    center.z + normalized.z * radii.z
  );
}

function constrainCurvePoints(points, center, radii) {
  return points.map((point) => clampToBrainVolume(point, center, radii, 0.8));
}

function buildCorticalCurves(parent, brainMesh, { seed = 77, curveCount = 44 } = {}) {
  const random = seededRandom(seed);
  const surfacePoints = collectCortexPoints(brainMesh, parent);

  if (!surfacePoints.length) {
    return { curves: [], center: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1) };
  }

  const bounds = new THREE.Box3().setFromPoints(surfacePoints);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const radii = size.clone().multiplyScalar(0.5);
  const curves = [];

  for (let index = 0; index < curveCount; index += 1) {
    const startSurface = surfacePoints[Math.floor(random() * surfacePoints.length)];
    let endSurface = surfacePoints[Math.floor(random() * surfacePoints.length)];

    for (let attempt = 0; attempt < 10 && startSurface.distanceTo(endSurface) < size.length() * 0.16; attempt += 1) {
      endSurface = surfacePoints[Math.floor(random() * surfacePoints.length)];
    }

    const start = createInternalPoint(startSurface, center, random, 0.5, 0.78);
    const end = createInternalPoint(endSurface, center, random, 0.5, 0.78);
    const midpoint = start.clone().lerp(end, 0.5);
    const toCenter = center.clone().sub(midpoint).multiplyScalar(0.12 + random() * 0.18);
    const side = new THREE.Vector3(
      (random() - 0.5) * size.x * 0.14,
      (random() - 0.5) * size.y * 0.12,
      (random() - 0.5) * size.z * 0.12
    );

    const points = constrainCurvePoints([
      start,
      start.clone().lerp(midpoint, 0.34).add(toCenter).add(side),
      midpoint.clone().add(toCenter.clone().multiplyScalar(0.72)).sub(side.clone().multiplyScalar(0.35)),
      end.clone().lerp(midpoint, 0.34).add(side.clone().multiplyScalar(0.52)),
      end
    ], center, radii);

    curves.push(new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.28));
  }

  return { curves, center, size };
}

export function createCorticalFiberField(parent, brainMesh, options = {}) {
  const {
    color = '#90c4d7',
    seed = 77,
    curveCount = 88,
    particleDensity = 14,
    tubeOpacity = 0.34,
    particleSize = 0.052
  } = options;

  const { curves, center, size } = buildCorticalCurves(parent, brainMesh, { seed, curveCount });
  const group = new THREE.Group();
  group.name = 'biological-cortical-fiber-field';
  group.renderOrder = 2;

  const outerMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });

  const innerMaterial = new THREE.MeshBasicMaterial({
    color: '#d7fbff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });

  const particleData = [];
  const particleGeometry = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(curves.length * particleDensity * 3);
  const particleMaterial = new THREE.PointsMaterial({
    color: '#f6feff',
    map: createParticleTexture(),
    size: particleSize,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    alphaTest: 0.02
  });
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

  curves.forEach((curve, curveIndex) => {
    const radius = 0.014 + (curveIndex % 5) * 0.0022;
    const outerTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, radius, 7, false), outerMaterial);
    const innerTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, radius * 0.38, 5, false), innerMaterial);
    outerTube.renderOrder = 8;
    innerTube.renderOrder = 9;
    group.add(outerTube, innerTube);

    for (let particleIndex = 0; particleIndex < particleDensity; particleIndex += 1) {
      particleData.push({
        curve,
        progress: (particleIndex / particleDensity + curveIndex * 0.037) % 1,
        speed: 0.035 + ((curveIndex + particleIndex) % 7) * 0.006
      });
    }
  });

  const pointCloud = new THREE.Points(particleGeometry, particleMaterial);
  pointCloud.renderOrder = 10;
  group.add(pointCloud);
  parent.add(group);

  return {
    group,
    center,
    size,
    setVisible(visible) {
      group.visible = visible;
    },
    update(timeSeconds, intensity = 1, reveal = 1) {
      const opacity = THREE.MathUtils.clamp(reveal, 0, 1);
      outerMaterial.opacity = tubeOpacity * (0.86 + intensity * 0.22) * opacity;
      innerMaterial.opacity = Math.min(1, tubeOpacity * 3.6) * (0.82 + intensity * 0.18) * opacity;
      particleMaterial.opacity = (0.55 + intensity * 0.16) * opacity;
      particleMaterial.size = particleSize * (0.92 + intensity * 0.08);

      particleData.forEach((particle, index) => {
        const point = particle.curve.getPointAt((particle.progress + timeSeconds * particle.speed) % 1);
        particlePositions[index * 3] = point.x;
        particlePositions[index * 3 + 1] = point.y;
        particlePositions[index * 3 + 2] = point.z;
      });
      particleGeometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      group.parent?.remove(group);
      group.traverse((child) => {
        child.geometry?.dispose?.();
      });
      outerMaterial.dispose();
      innerMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    }
  };
}
