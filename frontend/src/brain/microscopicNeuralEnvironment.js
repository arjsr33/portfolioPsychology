import * as THREE from 'three';

let particleTextureCache = null;
const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();
const tempVector = new THREE.Vector3();
const tempQuaternion = new THREE.Quaternion();
const cylinderAxis = new THREE.Vector3(0, 1, 0);
const baseSomaColor = new THREE.Color('#bfdfff');
const activeSomaColor = new THREE.Color('#ffffff');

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
  const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.22, 'rgba(220,244,255,0.92)');
  gradient.addColorStop(0.6, 'rgba(106,174,255,0.26)');
  gradient.addColorStop(1, 'rgba(106,174,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  particleTextureCache = texture;
  return texture;
}

function fallbackSurfaceSamples() {
  const samples = [];
  const count = 420;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let index = 0; index < count; index += 1) {
    const y = 1 - (index / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * index;
    samples.push(new THREE.Vector3(
      Math.cos(theta) * radius * 1.8,
      y * 1.1,
      Math.sin(theta) * radius * 1.15
    ));
  }

  return samples;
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

function computeBrainVolume(brainMesh, targetParent, maxSamples = 2600) {
  const position = brainMesh.geometry?.attributes?.position;
  const points = [];

  if (position) {
    const matrix = getMeshToParentMatrix(brainMesh, targetParent);
    const step = Math.max(1, Math.floor(position.count / maxSamples));

    for (let index = 0; index < position.count; index += step) {
      points.push(new THREE.Vector3(
        position.getX(index),
        position.getY(index),
        position.getZ(index)
      ).applyMatrix4(matrix));
    }
  }

  const surfaceSamples = points.length ? points : fallbackSurfaceSamples();
  const bounds = new THREE.Box3().setFromPoints(surfaceSamples);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  center.y += size.y * 0.015;

  const surfaceOffsets = surfaceSamples.map((point) => point.clone().sub(center));
  const leftSurfaceSamples = surfaceSamples.filter((point) => point.x < center.x);
  const rightSurfaceSamples = surfaceSamples.filter((point) => point.x >= center.x);
  const sortedY = surfaceSamples.map((point) => point.y).sort((a, b) => a - b);
  const cerebrumMinY = sortedY[Math.floor(sortedY.length * 0.1)] ?? bounds.min.y;
  const cerebrumSamples = surfaceSamples.filter((point) => point.y >= cerebrumMinY);
  const cerebrumBounds = new THREE.Box3().setFromPoints(cerebrumSamples.length > 24 ? cerebrumSamples : surfaceSamples);
  const cerebrumSize = cerebrumBounds.getSize(new THREE.Vector3());
  const neuralCenter = cerebrumBounds.getCenter(new THREE.Vector3());
  const innerRadii = cerebrumSize.clone().multiplyScalar(0.5);
  const stemTop = new THREE.Vector3(
    neuralCenter.x,
    cerebrumBounds.min.y + cerebrumSize.y * 0.04,
    neuralCenter.z
  );
  const stemBottom = new THREE.Vector3(
    neuralCenter.x,
    Math.min(bounds.min.y - cerebrumSize.y * 0.22, stemTop.y - cerebrumSize.y * 0.46),
    neuralCenter.z
  );
  const stemScale = Math.min(cerebrumSize.x, cerebrumSize.z);
  const shellGeometry = brainMesh.geometry?.clone();

  if (shellGeometry) {
    shellGeometry.applyMatrix4(getMeshToParentMatrix(brainMesh, targetParent));
  }

  return {
    bounds,
    center,
    size,
    radii: size.clone().multiplyScalar(0.5),
    surfaceSamples,
    surfaceOffsets,
    leftSurfaceSamples,
    rightSurfaceSamples,
    neuralCenter,
    innerRadii,
    brainstem: {
      top: stemTop,
      bottom: stemBottom,
      radiusTop: stemScale * 0.075,
      radiusBottom: stemScale * 0.024
    },
    shellGeometry
  };
}

function supportDistanceInDirection(direction, volume) {
  let bestDistance = 0.001;

  for (let index = 0; index < volume.surfaceOffsets.length; index += 1) {
    const projectedDistance = direction.dot(volume.surfaceOffsets[index]);
    if (projectedDistance > bestDistance) {
      bestDistance = projectedDistance;
    }
  }

  return bestDistance;
}

function clampToInnerBrain(point, volume, margin = 0.86) {
  const clamped = point.clone();
  const center = volume.neuralCenter || volume.center;
  const radii = volume.innerRadii || volume.radii;
  const safeMargin = Math.min(margin, 0.86);
  const radiusX = Math.max(0.001, radii.x * safeMargin);
  const radiusY = Math.max(0.001, radii.y * safeMargin);
  const radiusZ = Math.max(0.001, radii.z * safeMargin);
  const offset = clamped.clone().sub(center);
  const normalizedDistance = Math.sqrt(
    (offset.x / radiusX) ** 2 +
    (offset.y / radiusY) ** 2 +
    (offset.z / radiusZ) ** 2
  );

  if (normalizedDistance > 1) {
    offset.multiplyScalar(1 / normalizedDistance);
    clamped.copy(center).add(offset);
  }

  if (volume.brainstem && clamped.y < volume.brainstem.top.y) {
    const stem = volume.brainstem;
    const depth = THREE.MathUtils.clamp(
      (stem.top.y - clamped.y) / Math.max(0.001, stem.top.y - stem.bottom.y),
      0,
      1
    );
    const allowedRadius = THREE.MathUtils.lerp(stem.radiusTop, stem.radiusBottom, depth);
    const dx = clamped.x - stem.top.x;
    const dz = clamped.z - stem.top.z;
    const lateralDistance = Math.sqrt(dx * dx + dz * dz);

    if (lateralDistance > allowedRadius) {
      const scale = allowedRadius / lateralDistance;
      clamped.x = stem.top.x + dx * scale;
      clamped.z = stem.top.z + dz * scale;
    }

    clamped.y = Math.max(clamped.y, stem.bottom.y);
  }

  return clamped;
}

function clampToVolume(point, volume, margin = 0.86) {
  const offset = point.clone().sub(volume.center);
  const distance = offset.length();

  if (distance < 0.001) {
    return clampToInnerBrain(volume.center, volume, margin);
  }

  const direction = offset.multiplyScalar(1 / distance);
  const supportDistance = supportDistanceInDirection(direction, volume) * margin;

  if (distance <= supportDistance) {
    return clampToInnerBrain(point, volume, margin);
  }

  return clampToInnerBrain(volume.center.clone().add(direction.multiplyScalar(supportDistance)), volume, margin);
}

function sampleLayeredBrainInterior(random, volume, hemisphere = 'either', index = 0, total = 1, margin = 0.82) {
  const layerCount = 9;
  const layer = index % layerCount;
  const layerProgress = (layer + 0.18 + random() * 0.64) / layerCount;
  const yNorm = THREE.MathUtils.lerp(-0.64, 0.84, layerProgress);
  const sliceRadius = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
  const radial = Math.sqrt(random()) * THREE.MathUtils.lerp(0.14, 0.95, random()) * sliceRadius;
  const angle = index * 2.399963229728653 + random() * 0.68;
  let xNorm = Math.cos(angle) * radial;
  const zNorm = Math.sin(angle) * radial;

  if (hemisphere === 'left') {
    xNorm = -Math.abs(xNorm);
  } else if (hemisphere === 'right') {
    xNorm = Math.abs(xNorm);
  }

  const point = new THREE.Vector3(
    volume.neuralCenter.x + xNorm * volume.innerRadii.x,
    volume.neuralCenter.y + yNorm * volume.innerRadii.y,
    volume.neuralCenter.z + zNorm * volume.innerRadii.z
  );

  const fillJitter = Math.max(0.018, 1 / Math.max(8, total));
  point.x += (random() - 0.5) * volume.innerRadii.x * fillJitter;
  point.y += (random() - 0.5) * volume.innerRadii.y * fillJitter;
  point.z += (random() - 0.5) * volume.innerRadii.z * fillJitter;

  return clampToVolume(point, volume, margin);
}

function createConnectionPath(start, end, volume, random, type = 'local') {
  if (type === 'cross') {
    const callosalBridge = new THREE.Vector3(
      volume.center.x + (random() - 0.5) * volume.size.x * 0.04,
      volume.center.y + volume.size.y * THREE.MathUtils.lerp(-0.02, 0.055, random()),
      volume.center.z + (random() - 0.5) * volume.size.z * 0.08
    );

    const points = [
      start.clone(),
      start.clone().lerp(callosalBridge, 0.46),
      callosalBridge,
      end.clone().lerp(callosalBridge, 0.46),
      end.clone()
    ].map((point) => clampToVolume(point, volume, 0.76));

    return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.22);
  }

  const midpoint = start.clone().lerp(end, 0.5);
  const inward = volume.center.clone().sub(midpoint).multiplyScalar(0.13 + random() * 0.18);
  const bend = new THREE.Vector3(
    (random() - 0.5) * volume.size.x * 0.045,
    (random() - 0.5) * volume.size.y * 0.035,
    (random() - 0.5) * volume.size.z * 0.045
  );

  const points = [
    start.clone(),
    start.clone().lerp(midpoint, 0.35).add(inward).add(bend),
    midpoint.clone().add(inward.clone().multiplyScalar(0.55)).sub(bend.clone().multiplyScalar(0.25)),
    end.clone().lerp(midpoint, 0.35).add(bend.clone().multiplyScalar(0.35)),
    end.clone()
  ].map((point) => clampToVolume(point, volume, 0.76));

  return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.24);
}

function pushPointSegments(target, points) {
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const point = points[index];
    target.push(previous.x, previous.y, previous.z, point.x, point.y, point.z);
  }
}

function samplePath(samples, progress, target = new THREE.Vector3()) {
  const scaled = THREE.MathUtils.clamp(progress, 0, 0.9999) * (samples.length - 1);
  const index = Math.floor(scaled);
  const alpha = scaled - index;
  return target.copy(samples[index]).lerp(samples[index + 1] || samples[index], alpha);
}

function setInstanceMatrix(matrices, position, scale) {
  tempObject.position.copy(position);
  tempObject.scale.setScalar(scale);
  tempObject.updateMatrix();
  matrices.push(tempObject.matrix.clone());
}

function randomUnitVector(random) {
  const z = random() * 2 - 1;
  const angle = random() * Math.PI * 2;
  const radius = Math.sqrt(Math.max(0, 1 - z * z));
  return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
}

function bendDirection(direction, random, spread = 0.72) {
  return direction.clone().multiplyScalar(1.45)
    .add(randomUnitVector(random).multiplyScalar(spread))
    .normalize();
}

function pushCylinderSegment(target, start, end, radius) {
  if (start.distanceToSquared(end) < 0.000001) {
    return;
  }
  target.push({ start: start.clone(), end: end.clone(), radius });
}

function setCylinderSegment(mesh, index, segment) {
  const direction = segment.end.clone().sub(segment.start);
  const length = direction.length();
  if (length < 0.0001) {
    tempObject.scale.setScalar(0);
  } else {
    direction.multiplyScalar(1 / length);
    tempQuaternion.setFromUnitVectors(cylinderAxis, direction);
    tempObject.position.copy(segment.start).lerp(segment.end, 0.5);
    tempObject.quaternion.copy(tempQuaternion);
    tempObject.scale.set(segment.radius, length, segment.radius);
  }
  tempObject.updateMatrix();
  mesh.setMatrixAt(index, tempObject.matrix);
}

function createPointCloud(count, color, size, baseOpacity, renderOrder) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color,
    map: createParticleTexture(),
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
    alphaTest: 0.02
  });

  const cloud = new THREE.Points(geometry, material);
  cloud.renderOrder = renderOrder;
  cloud.userData.positions = positions;
  cloud.userData.baseOpacity = baseOpacity;
  cloud.userData.baseSize = size;
  return cloud;
}

function createFeaturedSynapse(volume) {
  const random = seededRandom(94681);
  const group = new THREE.Group();
  group.name = 'volumetric-neuron-arbor';
  group.renderOrder = 20;

  const scale = Math.min(volume.size.x, volume.size.y, volume.size.z);
  const neuronCount = 128;
  const neurons = [];
  const dendriteSegments = [];
  const axonSegments = [];
  const synapseSegments = [];
  const branchTerminals = [];
  const pulsePaths = [];
  const fiberMargin = 0.95;

  const boundaryMaterial = new THREE.MeshBasicMaterial({
    color: '#6aaeff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    toneMapped: false
  });
  const boundaryShell = volume.shellGeometry
    ? new THREE.Mesh(volume.shellGeometry, boundaryMaterial)
    : null;
  if (boundaryShell) {
    boundaryShell.renderOrder = 21;
    group.add(boundaryShell);
  }

  function buildDendrite(origin, direction, length, depth, radius) {
    if (depth <= 0 || length < scale * 0.018) {
      branchTerminals.push(origin.clone());
      return;
    }

    const tip = clampToVolume(origin.clone().addScaledVector(direction, length), volume, fiberMargin);
    const mid = clampToVolume(origin.clone().lerp(tip, 0.55).add(randomUnitVector(random).multiplyScalar(length * 0.18)), volume, fiberMargin);
    const samples = new THREE.CatmullRomCurve3([origin.clone(), mid, tip], false, 'centripetal', 0.24)
      .getPoints(4)
      .map((point) => clampToVolume(point, volume, fiberMargin));

    for (let index = 1; index < samples.length; index += 1) {
      pushCylinderSegment(dendriteSegments, samples[index - 1], samples[index], radius);
    }

    const branchCount = 2 + Math.floor(random() * 2);
    for (let branch = 0; branch < branchCount; branch += 1) {
      buildDendrite(
        tip,
        bendDirection(direction, random, 1.15),
        length * THREE.MathUtils.lerp(0.48, 0.68, random()),
        depth - 1,
        radius * THREE.MathUtils.lerp(0.58, 0.72, random())
      );
    }
  }

  for (let index = 0; index < neuronCount; index += 1) {
    const hemisphere = index < neuronCount / 2 ? 'left' : 'right';
    const position = sampleLayeredBrainInterior(random, volume, hemisphere, index, neuronCount, 0.84);
    const radius = scale * THREE.MathUtils.lerp(0.006, 0.014, Math.pow(random(), 1.35));
    const neuron = {
      position,
      radius,
      phase: random() * Math.PI * 2,
      firingRate: THREE.MathUtils.lerp(0.62, 1.7, random())
    };
    neurons.push(neuron);

    const dendriteCount = 7 + Math.floor(random() * 5);
    for (let dendrite = 0; dendrite < dendriteCount; dendrite += 1) {
      buildDendrite(
        position,
        randomUnitVector(random),
        scale * THREE.MathUtils.lerp(0.1, 0.2, random()),
        3,
        radius * THREE.MathUtils.lerp(0.07, 0.11, random())
      );
    }

    const lowerNeuron = volume.brainstem && position.y < volume.neuralCenter.y - volume.innerRadii.y * 0.18;
    const routeToStem = lowerNeuron && random() > 0.18;
    let axonEnd;
    let axonMid;

    if (routeToStem) {
      const stemDepth = THREE.MathUtils.lerp(0.2, 0.88, random());
      const stemAngle = random() * Math.PI * 2;
      const stemCenter = volume.brainstem.top.clone().lerp(volume.brainstem.bottom, stemDepth);
      const stemTubeRadius = THREE.MathUtils.lerp(volume.brainstem.radiusTop, volume.brainstem.radiusBottom, stemDepth);
      const stemRadius = stemTubeRadius * THREE.MathUtils.lerp(0.18, 0.72, random());
      const stemTarget = stemCenter.add(new THREE.Vector3(
        Math.cos(stemAngle) * stemRadius,
        0,
        Math.sin(stemAngle) * stemRadius
      ));
      axonEnd = clampToVolume(stemTarget, volume, fiberMargin);
      axonMid = clampToVolume(
        position.clone().lerp(axonEnd, 0.55).add(new THREE.Vector3(
          (random() - 0.5) * volume.brainstem.radiusTop * 1.2,
          -scale * THREE.MathUtils.lerp(0.015, 0.045, random()),
          (random() - 0.5) * volume.brainstem.radiusTop * 1.2
        )),
        volume,
        fiberMargin
      );
    } else {
      const axonDirection = bendDirection(
        new THREE.Vector3(hemisphere === 'left' ? 1 : -1, (random() - 0.5) * 0.42, (random() - 0.5) * 0.62).normalize(),
        random,
        0.74
      );
      axonEnd = clampToVolume(position.clone().addScaledVector(axonDirection, scale * THREE.MathUtils.lerp(0.28, 0.56, random())), volume, fiberMargin);
      axonMid = clampToVolume(position.clone().lerp(axonEnd, 0.55).add(randomUnitVector(random).multiplyScalar(scale * 0.08)), volume, fiberMargin);
    }

    const axonSamples = new THREE.CatmullRomCurve3([position.clone(), axonMid, axonEnd], false, 'centripetal', 0.22)
      .getPoints(9)
      .map((point) => clampToVolume(point, volume, fiberMargin));

    for (let sample = 1; sample < axonSamples.length; sample += 1) {
      pushCylinderSegment(axonSegments, axonSamples[sample - 1], axonSamples[sample], radius * 0.065);
    }

    branchTerminals.push(axonEnd.clone());
    pulsePaths.push(axonSamples);
  }

  const synapseSites = [];
  const maxSynapses = 260;
  for (let index = 0; index < branchTerminals.length && synapseSites.length < maxSynapses; index += 1) {
    const pre = branchTerminals[index];
    let best = null;
    let bestDistance = Infinity;

    for (let attempt = 0; attempt < 14; attempt += 1) {
      const candidate = branchTerminals[Math.floor(random() * branchTerminals.length)];
      const distance = pre.distanceTo(candidate);
      if (distance > scale * 0.035 && distance < scale * 0.18 && distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }

    if (!best) {
      continue;
    }

    const direction = best.clone().sub(pre).normalize();
    const cleft = THREE.MathUtils.clamp(bestDistance * 0.18, scale * 0.012, scale * 0.028);
    const midpoint = pre.clone().lerp(best, 0.5);
    const preTerminal = midpoint.clone().addScaledVector(direction, -cleft);
    const postTerminal = midpoint.clone().addScaledVector(direction, cleft);
    const normalA = randomUnitVector(random).cross(direction).normalize();
    if (normalA.lengthSq() < 0.0001) {
      normalA.set(0, 1, 0).cross(direction).normalize();
    }
    const normalB = direction.clone().cross(normalA).normalize();

    pushCylinderSegment(synapseSegments, preTerminal, postTerminal, scale * 0.0022);
    synapseSites.push({
      pre: preTerminal,
      post: postTerminal,
      midpoint,
      direction,
      normalA,
      normalB,
      phase: random(),
      speed: THREE.MathUtils.lerp(0.28, 0.88, random())
    });
  }

  const somaGeometry = new THREE.SphereGeometry(1, 18, 14);
  const somaMaterial = new THREE.MeshPhongMaterial({
    color: '#9ee9ff',
    emissive: '#1b7fff',
    emissiveIntensity: 0.62,
    shininess: 78,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: true,
    depthTest: true,
    toneMapped: false
  });
  const somaMesh = new THREE.InstancedMesh(somaGeometry, somaMaterial, neurons.length);
  somaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  somaMesh.renderOrder = 24;
  group.add(somaMesh);

  const somaCoreMaterial = new THREE.MeshBasicMaterial({
    color: '#66ff99',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const somaCoreMesh = new THREE.InstancedMesh(somaGeometry, somaCoreMaterial, neurons.length);
  somaCoreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  somaCoreMesh.renderOrder = 25;
  somaCoreMesh.visible = false;
  group.add(somaCoreMesh);

  const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true);
  const dendriteMaterial = new THREE.MeshPhongMaterial({
    color: '#7ddfff',
    emissive: '#0059b8',
    emissiveIntensity: 0.34,
    shininess: 64,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: true,
    depthTest: true,
    toneMapped: false
  });
  const dendriteMesh = new THREE.InstancedMesh(cylinderGeometry, dendriteMaterial, dendriteSegments.length);
  dendriteSegments.forEach((segment, index) => setCylinderSegment(dendriteMesh, index, segment));
  dendriteMesh.renderOrder = 22;
  group.add(dendriteMesh);

  const axonMaterial = new THREE.MeshPhongMaterial({
    color: '#b7f4ff',
    emissive: '#058cff',
    emissiveIntensity: 0.48,
    shininess: 72,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: true,
    depthTest: true,
    toneMapped: false
  });
  const axonMesh = new THREE.InstancedMesh(cylinderGeometry, axonMaterial, axonSegments.length);
  axonSegments.forEach((segment, index) => setCylinderSegment(axonMesh, index, segment));
  axonMesh.renderOrder = 23;
  group.add(axonMesh);

  const synapseMaterial = new THREE.MeshBasicMaterial({
    color: '#00ff88',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: true,
    depthTest: true,
    toneMapped: false
  });
  const synapseMesh = new THREE.InstancedMesh(cylinderGeometry, synapseMaterial, synapseSegments.length);
  synapseSegments.forEach((segment, index) => setCylinderSegment(synapseMesh, index, segment));
  synapseMesh.renderOrder = 26;
  synapseMesh.visible = false;
  group.add(synapseMesh);

  const terminalGeometry = new THREE.SphereGeometry(1, 10, 8);
  const terminalMaterial = new THREE.MeshBasicMaterial({
    color: '#c9f6ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const terminalMesh = new THREE.InstancedMesh(terminalGeometry, terminalMaterial, synapseSites.length * 2);
  synapseSites.forEach((site, index) => {
    tempObject.position.copy(site.pre);
    tempObject.scale.setScalar(scale * 0.0065);
    tempObject.updateMatrix();
    terminalMesh.setMatrixAt(index * 2, tempObject.matrix);
    tempObject.position.copy(site.post);
    tempObject.scale.setScalar(scale * 0.0058);
    tempObject.updateMatrix();
    terminalMesh.setMatrixAt(index * 2 + 1, tempObject.matrix);
  });
  terminalMesh.renderOrder = 25;
  terminalMesh.visible = false;
  group.add(terminalMesh);

  const pulseCount = 180;
  const pulseCloud = createPointCloud(pulseCount, '#ffffff', scale * 0.007, 0.72, 27);
  const transmitterCount = 0;
  const transmitterCloud = createPointCloud(transmitterCount, '#66ff99', scale * 0.0038, 0.82, 28);
  const transmitterParticles = Array.from({ length: transmitterCount }, (_, index) => ({
    siteIndex: index % Math.max(1, synapseSites.length),
    phase: random(),
    orbit: random() * Math.PI * 2,
    radius: THREE.MathUtils.lerp(0.35, 1, random()),
    lane: random() > 0.5 ? 1 : -1
  }));

  transmitterCloud.visible = false;
  group.add(pulseCloud, transmitterCloud);

  return {
    group,
    update(timeSeconds, reveal, intensity) {
      const deepReveal = THREE.MathUtils.smoothstep(reveal, 0.12, 0.92);
      group.visible = deepReveal > 0.01;
      if (!group.visible) {
        return;
      }

      neurons.forEach((neuron, index) => {
        const firing = Math.pow(Math.max(0, Math.sin(timeSeconds * neuron.firingRate + neuron.phase)), 6);
        const scalePulse = neuron.radius * (1 + firing * 0.34 * intensity + Math.sin(timeSeconds * 1.2 + index) * 0.035);
        tempObject.position.copy(neuron.position);
        tempObject.scale.setScalar(scalePulse);
        tempObject.updateMatrix();
        somaMesh.setMatrixAt(index, tempObject.matrix);

        const corePulse = Math.pow(Math.max(0, Math.sin(timeSeconds * (neuron.firingRate * 1.16) + neuron.phase + 0.9)), 5);
        tempObject.scale.setScalar(neuron.radius * (0.32 + corePulse * 0.28));
        tempObject.updateMatrix();
        somaCoreMesh.setMatrixAt(index, tempObject.matrix);
      });
      somaMesh.instanceMatrix.needsUpdate = true;
      somaCoreMesh.instanceMatrix.needsUpdate = true;

      boundaryMaterial.opacity = 0.002 * deepReveal;
      somaMaterial.opacity = 0.07 * deepReveal;
      somaCoreMaterial.opacity = 0;
      dendriteMaterial.opacity = 0.16 * deepReveal;
      axonMaterial.opacity = 0.18 * deepReveal;
      terminalMaterial.opacity = 0;
      synapseMaterial.opacity = 0;
      pulseCloud.material.opacity = 0.14 * deepReveal;
      transmitterCloud.material.opacity = 0;

      for (let index = 0; index < pulseCount; index += 1) {
        const path = pulsePaths[index % pulsePaths.length];
        const progress = (timeSeconds * (0.22 + intensity * 0.08) + index / pulseCount) % 1;
        const pulse = Math.sin(progress * Math.PI);
        const point = samplePath(path, progress, tempVector);
        const base = index * 3;

        pulseCloud.userData.positions[base] = point.x;
        pulseCloud.userData.positions[base + 1] = point.y;
        pulseCloud.userData.positions[base + 2] = point.z + Math.sin(timeSeconds * 4 + index) * scale * 0.004 * pulse;
      }
      pulseCloud.geometry.attributes.position.needsUpdate = true;

      if (synapseSites.length) {
        transmitterParticles.forEach((particle, index) => {
          const site = synapseSites[particle.siteIndex];
          const progress = (particle.phase + timeSeconds * site.speed * 0.34) % 1;
          const activity = Math.pow(Math.sin(progress * Math.PI), 0.85);
          const orbit = particle.orbit + timeSeconds * (1.8 + site.speed * 0.6) * particle.lane;
          const point = tempVector.copy(site.pre).lerp(site.post, progress)
            .addScaledVector(site.normalA, Math.cos(orbit) * scale * 0.01 * particle.radius * activity)
            .addScaledVector(site.normalB, Math.sin(orbit) * scale * 0.008 * particle.radius * activity);
          const base = index * 3;

          transmitterCloud.userData.positions[base] = point.x;
          transmitterCloud.userData.positions[base + 1] = point.y;
          transmitterCloud.userData.positions[base + 2] = point.z;
        });
        transmitterCloud.geometry.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      volume.shellGeometry?.dispose();
      boundaryMaterial.dispose();
      somaGeometry.dispose();
      somaMaterial.dispose();
      somaCoreMaterial.dispose();
      cylinderGeometry.dispose();
      dendriteMaterial.dispose();
      axonMaterial.dispose();
      synapseMaterial.dispose();
      terminalGeometry.dispose();
      terminalMaterial.dispose();
      pulseCloud.geometry.dispose();
      pulseCloud.material.dispose();
      transmitterCloud.geometry.dispose();
      transmitterCloud.material.dispose();
    }
  };
}

export function createMicroscopicNeuralEnvironment(parent, brainMesh, options = {}) {
  const {
    seed = 491,
    somaCount = 180,
    connectionCount = 220,
    pulseCount = 64,
    transmitterCount = 0,
    ambientParticleCount = 360
  } = options;

  const random = seededRandom(seed);
  const volume = computeBrainVolume(brainMesh, parent);
  const group = new THREE.Group();
  group.name = 'microscopic-neural-environment';
  group.renderOrder = 7;
  group.visible = false;

  const somaGeometry = new THREE.IcosahedronGeometry(1, 2);
  const somaMaterial = new THREE.MeshPhysicalMaterial({
    color: '#bfdfff',
    emissive: '#6aaeff',
    emissiveIntensity: 0.34,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.35,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true
  });
  const somaMesh = new THREE.InstancedMesh(somaGeometry, somaMaterial, somaCount);
  somaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  somaMesh.renderOrder = 8;
  group.add(somaMesh);

  const somas = [];
  const leftIndices = [];
  const rightIndices = [];

  for (let index = 0; index < somaCount; index += 1) {
    const hemisphere = index < somaCount / 2 ? 'left' : 'right';
    const position = sampleLayeredBrainInterior(random, volume, hemisphere, index, somaCount, 0.84);
    const radius = THREE.MathUtils.lerp(0.018, 0.052, Math.pow(random(), 1.15));
    const branchDensity = 5 + Math.floor(random() * 4);
    const firingPhase = random() * Math.PI * 2;
    const firingRate = THREE.MathUtils.lerp(0.42, 1.35, random());
    const soma = { position, radius, branchDensity, firingPhase, firingRate, hemisphere };
    somas.push(soma);

    if (hemisphere === 'left') {
      leftIndices.push(index);
    } else {
      rightIndices.push(index);
    }
  }

  const dendritePositions = [];

  function growDendriteBranch(origin, direction, length, depth) {
    if (depth < 0 || length < 0.035) {
      return;
    }

    const tip = clampToVolume(origin.clone().addScaledVector(direction, length), volume, 0.8);
    const mid = clampToVolume(
      origin.clone().lerp(tip, 0.58).add(randomUnitVector(random).multiplyScalar(length * 0.24)),
      volume,
      0.8
    );
    const points = new THREE.CatmullRomCurve3([origin.clone(), mid, tip], false, 'centripetal', 0.24)
      .getPoints(5)
      .map((point) => clampToVolume(point, volume, 0.8));

    pushPointSegments(dendritePositions, points);

    const branchCount = depth > 0 ? 2 : 0;
    for (let branch = 0; branch < branchCount; branch += 1) {
      growDendriteBranch(
        tip,
        bendDirection(direction, random, 1.05),
        length * THREE.MathUtils.lerp(0.48, 0.66, random()),
        depth - 1
      );
    }
  }

  somas.forEach((soma) => {
    for (let branch = 0; branch < soma.branchDensity; branch += 1) {
      const target = sampleLayeredBrainInterior(random, volume, soma.hemisphere, branch, soma.branchDensity, 0.84);
      const direction = target.sub(soma.position).normalize();
      const length = soma.radius * THREE.MathUtils.lerp(3.2, 5.8, random());
      growDendriteBranch(soma.position, bendDirection(direction, random, 0.64), length, 2);
    }
  });

  const connections = [];
  const localAxonPositions = [];
  const crossAxonPositions = [];
  const spinalTractPositions = [];
  const synapseMatrices = [];
  const terminalMatrices = [];

  function chooseConnectionTarget(startIndex, type) {
    const start = somas[startIndex];
    const sourcePool = start.hemisphere === 'left' ? leftIndices : rightIndices;
    const oppositePool = start.hemisphere === 'left' ? rightIndices : leftIndices;
    const candidatePool = type === 'cross' ? oppositePool : sourcePool;
    const mirroredTarget = new THREE.Vector3(
      type === 'cross'
        ? volume.center.x - (start.position.x - volume.center.x)
        : start.position.x + (random() - 0.5) * volume.size.x * 0.14,
      start.position.y + (random() - 0.5) * volume.size.y * 0.12,
      start.position.z + (random() - 0.5) * volume.size.z * 0.14
    );
    const preferredDistance = volume.size.length() * (type === 'cross' ? 0.42 : 0.12);
    let bestIndex = startIndex;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidateIndex = candidatePool[Math.floor(random() * candidatePool.length)];
      if (candidateIndex === startIndex) {
        continue;
      }

      const candidate = somas[candidateIndex];
      const distanceToTarget = candidate.position.distanceTo(mirroredTarget);
      const distanceToStart = candidate.position.distanceTo(start.position);
      const score = distanceToTarget + Math.abs(distanceToStart - preferredDistance) * 0.24;

      if (score < bestScore) {
        bestScore = score;
        bestIndex = candidateIndex;
      }
    }

    return bestIndex === startIndex ? candidatePool[0] : bestIndex;
  }

  const crossConnectionCount = Math.max(24, Math.floor(connectionCount * 0.14));
  const localConnectionCount = connectionCount - crossConnectionCount;

  for (let index = 0; index < connectionCount; index += 1) {
    const type = index >= localConnectionCount ? 'cross' : 'local';
    const startPool = type === 'cross'
      ? (random() > 0.5 ? leftIndices : rightIndices)
      : (random() > 0.5 ? leftIndices : rightIndices);
    const startIndex = startPool[Math.floor(random() * startPool.length)];
    const endIndex = chooseConnectionTarget(startIndex, type);
    const start = somas[startIndex].position;
    const end = somas[endIndex].position;
    const curve = createConnectionPath(start, end, volume, random, type);
    const rawSamples = curve.getPoints(type === 'cross' ? 24 : 18).map((point) => clampToVolume(point, volume, 0.76));
    const postTerminal = rawSamples[rawSamples.length - 1].clone();
    const approach = postTerminal.clone().sub(rawSamples[rawSamples.length - 2] || start).normalize();
    const gap = THREE.MathUtils.lerp(0.06, 0.12, random());
    const preTerminal = clampToVolume(postTerminal.clone().addScaledVector(approach, -gap), volume, 0.76);
    const synapseMidpoint = preTerminal.clone().lerp(postTerminal, 0.5);
    rawSamples[rawSamples.length - 1] = preTerminal;

    const targetPositions = type === 'cross' ? crossAxonPositions : localAxonPositions;
    pushPointSegments(targetPositions, rawSamples);
    connections.push({
      samples: rawSamples,
      startIndex,
      endIndex,
      type,
      synapsePre: preTerminal,
      synapsePost: postTerminal,
      synapseMidpoint,
      speed: THREE.MathUtils.lerp(type === 'cross' ? 0.1 : 0.08, type === 'cross' ? 0.22 : 0.18, random()),
      phase: random()
    });

    setInstanceMatrix(terminalMatrices, preTerminal, THREE.MathUtils.lerp(0.034, 0.07, random()));
    setInstanceMatrix(terminalMatrices, postTerminal, THREE.MathUtils.lerp(0.028, 0.058, random()));
    setInstanceMatrix(synapseMatrices, synapseMidpoint, THREE.MathUtils.lerp(0.04, 0.078, random()));
  }

  if (volume.brainstem) {
    const tractCount = Math.max(80, Math.floor(connectionCount * 0.28));

    for (let index = 0; index < tractCount; index += 1) {
      const hemisphere = index % 2 === 0 ? 'left' : 'right';
      const start = sampleLayeredBrainInterior(random, volume, hemisphere, index, tractCount, 0.82);
      start.y = Math.min(start.y, volume.neuralCenter.y - volume.innerRadii.y * THREE.MathUtils.lerp(0.14, 0.42, random()));

      const upperStem = volume.brainstem.top.clone().lerp(volume.brainstem.bottom, THREE.MathUtils.lerp(0.04, 0.18, random()));
      const lowerStem = volume.brainstem.top.clone().lerp(volume.brainstem.bottom, THREE.MathUtils.lerp(0.68, 1, random()));
      const upperAngle = random() * Math.PI * 2;
      const lowerAngle = random() * Math.PI * 2;
      upperStem.x += Math.cos(upperAngle) * volume.brainstem.radiusTop * THREE.MathUtils.lerp(0.08, 0.9, random());
      upperStem.z += Math.sin(upperAngle) * volume.brainstem.radiusTop * THREE.MathUtils.lerp(0.08, 0.9, random());
      lowerStem.x += Math.cos(lowerAngle) * volume.brainstem.radiusBottom * THREE.MathUtils.lerp(0.04, 0.74, random());
      lowerStem.z += Math.sin(lowerAngle) * volume.brainstem.radiusBottom * THREE.MathUtils.lerp(0.04, 0.74, random());

      const gather = clampToVolume(
        start.clone().lerp(upperStem, 0.54).add(randomUnitVector(random).multiplyScalar(volume.brainstem.radiusTop * 0.9)),
        volume,
        0.82
      );
      const points = new THREE.CatmullRomCurve3([
        clampToVolume(start, volume, 0.82),
        gather,
        clampToVolume(upperStem, volume, 0.86),
        clampToVolume(lowerStem, volume, 0.86)
      ], false, 'centripetal', 0.22).getPoints(16);

      pushPointSegments(spinalTractPositions, points);
    }
  }

  const dendriteGeometry = new THREE.BufferGeometry();
  dendriteGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dendritePositions, 3));
  const dendriteMaterial = new THREE.LineBasicMaterial({
    color: '#8ec9ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true
  });
  const dendriteLines = new THREE.LineSegments(dendriteGeometry, dendriteMaterial);
  dendriteLines.renderOrder = 9;
  group.add(dendriteLines);

  const localAxonGeometry = new THREE.BufferGeometry();
  localAxonGeometry.setAttribute('position', new THREE.Float32BufferAttribute(localAxonPositions, 3));
  const localAxonMaterial = new THREE.LineBasicMaterial({
    color: '#7fc6ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true
  });
  const localAxonLines = new THREE.LineSegments(localAxonGeometry, localAxonMaterial);
  localAxonLines.renderOrder = 10;
  group.add(localAxonLines);

  const crossAxonGeometry = new THREE.BufferGeometry();
  crossAxonGeometry.setAttribute('position', new THREE.Float32BufferAttribute(crossAxonPositions, 3));
  const crossAxonMaterial = new THREE.LineBasicMaterial({
    color: '#66ffcc',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true
  });
  const crossAxonLines = new THREE.LineSegments(crossAxonGeometry, crossAxonMaterial);
  crossAxonLines.renderOrder = 11;
  group.add(crossAxonLines);

  const spinalTractGeometry = new THREE.BufferGeometry();
  spinalTractGeometry.setAttribute('position', new THREE.Float32BufferAttribute(spinalTractPositions, 3));
  const spinalTractMaterial = new THREE.LineBasicMaterial({
    color: '#bfeeff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true
  });
  const spinalTractLines = new THREE.LineSegments(spinalTractGeometry, spinalTractMaterial);
  spinalTractLines.renderOrder = 12;
  group.add(spinalTractLines);

  const terminalGeometry = new THREE.SphereGeometry(1, 8, 6);
  const terminalMaterial = new THREE.MeshBasicMaterial({
    color: '#d8f2ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const terminalMesh = new THREE.InstancedMesh(terminalGeometry, terminalMaterial, terminalMatrices.length);
  terminalMatrices.forEach((matrix, index) => terminalMesh.setMatrixAt(index, matrix));
  terminalMesh.renderOrder = 12;
  terminalMesh.visible = false;
  group.add(terminalMesh);

  const synapseGeometry = new THREE.SphereGeometry(1, 8, 6);
  const synapseMaterial = new THREE.MeshBasicMaterial({
    color: '#00ff88',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const synapseMesh = new THREE.InstancedMesh(synapseGeometry, synapseMaterial, synapseMatrices.length);
  synapseMatrices.forEach((matrix, index) => synapseMesh.setMatrixAt(index, matrix));
  synapseMesh.renderOrder = 13;
  synapseMesh.visible = false;
  group.add(synapseMesh);

  const pulseGeometry = new THREE.SphereGeometry(1, 12, 8);
  const pulseMaterial = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const pulseMesh = new THREE.InstancedMesh(pulseGeometry, pulseMaterial, pulseCount);
  pulseMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pulseMesh.renderOrder = 14;
  group.add(pulseMesh);

  const transmitters = [];
  const transmitterGeometry = new THREE.BufferGeometry();
  const transmitterPositions = new Float32Array(transmitterCount * 3);
  const transmitterMaterial = new THREE.PointsMaterial({
    color: '#66ff99',
    map: createParticleTexture(),
    size: 0.028,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
    alphaTest: 0.02
  });
  transmitterGeometry.setAttribute('position', new THREE.BufferAttribute(transmitterPositions, 3));

  for (let index = 0; index < transmitterCount; index += 1) {
    transmitters.push({
      connectionIndex: Math.floor(random() * connections.length),
      phase: random(),
      speed: THREE.MathUtils.lerp(0.48, 1.65, random()),
      spread: THREE.MathUtils.lerp(0.004, 0.018, random())
    });
  }

  const transmitterCloud = new THREE.Points(transmitterGeometry, transmitterMaterial);
  transmitterCloud.renderOrder = 15;
  transmitterCloud.visible = false;
  group.add(transmitterCloud);

  const ambientGeometry = new THREE.BufferGeometry();
  const ambientPositions = new Float32Array(ambientParticleCount * 3);
  const ambientHomes = [];
  const ambientVelocities = [];
  const ambientMaterial = new THREE.PointsMaterial({
    color: '#b8d8ff',
    map: createParticleTexture(),
    size: 0.014,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
    alphaTest: 0.02
  });

  for (let index = 0; index < ambientParticleCount; index += 1) {
    const point = sampleLayeredBrainInterior(random, volume, random() > 0.5 ? 'left' : 'right', index, ambientParticleCount, 0.82);
    ambientHomes.push(point.clone());
    ambientPositions[index * 3] = point.x;
    ambientPositions[index * 3 + 1] = point.y;
    ambientPositions[index * 3 + 2] = point.z;
    ambientVelocities.push(new THREE.Vector3(
      (random() - 0.5) * 0.0015,
      (random() - 0.5) * 0.0015,
      (random() - 0.5) * 0.0015
    ));
  }

  ambientGeometry.setAttribute('position', new THREE.BufferAttribute(ambientPositions, 3));
  const ambientCloud = new THREE.Points(ambientGeometry, ambientMaterial);
  ambientCloud.renderOrder = 6;
  group.add(ambientCloud);

  const featuredSynapse = createFeaturedSynapse(volume);
  featuredSynapse.group.visible = false;
  group.add(featuredSynapse.group);

  parent.add(group);

  function updateSomas(timeSeconds, reveal, intensity) {
    somas.forEach((soma, index) => {
      const firing = Math.pow(
        Math.max(0, Math.sin(timeSeconds * soma.firingRate + soma.firingPhase)),
        8
      );
      const breathing = Math.sin(timeSeconds * 1.8 + index * 0.31) * 0.035;
      const scale = soma.radius * (1 + breathing + firing * 0.28 * intensity);

      tempObject.position.copy(soma.position);
      tempObject.scale.set(scale, scale * 0.82, scale);
      tempObject.rotation.set(
        soma.firingPhase,
        timeSeconds * 0.05 + soma.firingPhase,
        soma.firingPhase * 0.7
      );
      tempObject.updateMatrix();
      somaMesh.setMatrixAt(index, tempObject.matrix);

      tempColor.copy(baseSomaColor).lerp(activeSomaColor, firing * 0.78);
      somaMesh.setColorAt(index, tempColor);
    });

    somaMesh.instanceMatrix.needsUpdate = true;
    if (somaMesh.instanceColor) {
      somaMesh.instanceColor.needsUpdate = true;
    }
    somaMaterial.opacity = 0.18 * reveal;
    somaMaterial.emissiveIntensity = 0.32 + reveal * (0.22 + intensity * 0.16);
  }

  function updatePulses(timeSeconds, reveal, intensity) {
    for (let index = 0; index < pulseCount; index += 1) {
      const connection = connections[(index * 13) % connections.length];
      const progress = (connection.phase + timeSeconds * connection.speed * (0.7 + intensity * 0.24)) % 1;
      const point = samplePath(connection.samples, progress, tempVector);
      const pulse = Math.sin(progress * Math.PI);
      const scale = THREE.MathUtils.lerp(0.034, connection.type === 'cross' ? 0.12 : 0.092, pulse) * (0.75 + intensity * 0.28);

      tempObject.position.copy(point);
      tempObject.scale.setScalar(scale);
      tempObject.updateMatrix();
      pulseMesh.setMatrixAt(index, tempObject.matrix);
    }

    pulseMesh.instanceMatrix.needsUpdate = true;
    pulseMaterial.opacity = 0.68 * reveal;
  }

  function updateTransmitters(timeSeconds, reveal, intensity) {
    transmitters.forEach((particle, index) => {
      const connection = connections[particle.connectionIndex];
      const progress = (particle.phase + timeSeconds * particle.speed) % 1;
      const gapPulse = Math.sin(progress * Math.PI);
      const point = tempVector.copy(connection.synapsePre).lerp(connection.synapsePost, progress);
      const jitter = particle.spread * (0.35 + gapPulse * 0.65);

      transmitterPositions[index * 3] = point.x + Math.sin(timeSeconds * 8.1 + index * 1.7) * jitter;
      transmitterPositions[index * 3 + 1] = point.y + Math.cos(timeSeconds * 7.4 + index) * jitter;
      transmitterPositions[index * 3 + 2] = point.z + Math.sin(timeSeconds * 7.8 + index * 0.9) * jitter;
    });

    transmitterGeometry.attributes.position.needsUpdate = true;
    transmitterMaterial.opacity = 0;
    transmitterMaterial.size = 0.022 + intensity * 0.012;
  }

  function updateAmbient(timeSeconds, reveal) {
    for (let index = 0; index < ambientParticleCount; index += 1) {
      const base = index * 3;
      const home = ambientHomes[index];
      ambientPositions[base] += ambientVelocities[index].x + Math.sin(timeSeconds + index) * 0.00035;
      ambientPositions[base + 1] += ambientVelocities[index].y + Math.cos(timeSeconds * 0.8 + index) * 0.00035;
      ambientPositions[base + 2] += ambientVelocities[index].z + Math.sin(timeSeconds * 0.7 + index) * 0.00035;

      tempVector.set(ambientPositions[base], ambientPositions[base + 1], ambientPositions[base + 2]);
      if (tempVector.distanceToSquared(home) > 0.018) {
        ambientPositions[base] = THREE.MathUtils.lerp(ambientPositions[base], home.x, 0.08);
        ambientPositions[base + 1] = THREE.MathUtils.lerp(ambientPositions[base + 1], home.y, 0.08);
        ambientPositions[base + 2] = THREE.MathUtils.lerp(ambientPositions[base + 2], home.z, 0.08);
        ambientVelocities[index].multiplyScalar(-0.6);
      }
    }

    ambientGeometry.attributes.position.needsUpdate = true;
    ambientMaterial.opacity = 0.06 * reveal;
  }

  return {
    group,
    setVisible(visible) {
      group.visible = visible;
    },
    update(timeSeconds, intensity = 1, reveal = 1) {
      const opacity = THREE.MathUtils.clamp(reveal, 0, 1);
      group.visible = opacity > 0.025;
      if (!group.visible) {
        return;
      }

      const closeupReveal = THREE.MathUtils.smoothstep(opacity, 0.18, 0.66);
      const networkOpacity = opacity * (1 - closeupReveal * 0.97);
      const gapBackgroundOpacity = opacity * (1 - closeupReveal * 0.96);

      dendriteMaterial.opacity = 0.09 * networkOpacity;
      localAxonMaterial.opacity = (0.055 + intensity * 0.018) * networkOpacity;
      crossAxonMaterial.opacity = (0.075 + intensity * 0.024) * networkOpacity;
      spinalTractMaterial.opacity = (0.16 + intensity * 0.05) * networkOpacity;
      terminalMaterial.opacity = 0;
      synapseMaterial.opacity = 0;
      updateSomas(timeSeconds, networkOpacity, intensity);
      updatePulses(timeSeconds, networkOpacity, intensity);
      updateTransmitters(timeSeconds, gapBackgroundOpacity, intensity);
      updateAmbient(timeSeconds, opacity);
      featuredSynapse.update(timeSeconds, closeupReveal, intensity);
    },
    dispose() {
      group.parent?.remove(group);
      featuredSynapse.dispose();
      somaGeometry.dispose();
      somaMaterial.dispose();
      dendriteGeometry.dispose();
      dendriteMaterial.dispose();
      localAxonGeometry.dispose();
      localAxonMaterial.dispose();
      crossAxonGeometry.dispose();
      crossAxonMaterial.dispose();
      spinalTractGeometry.dispose();
      spinalTractMaterial.dispose();
      terminalGeometry.dispose();
      terminalMaterial.dispose();
      synapseGeometry.dispose();
      synapseMaterial.dispose();
      pulseGeometry.dispose();
      pulseMaterial.dispose();
      transmitterGeometry.dispose();
      transmitterMaterial.dispose();
      ambientGeometry.dispose();
      ambientMaterial.dispose();
    }
  };
}
