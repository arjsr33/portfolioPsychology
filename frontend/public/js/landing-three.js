import * as THREE from '/vendor/three.module.min.js';

const cards = Array.from(document.querySelectorAll('[data-stage-target]'));
const canvas = document.getElementById('home-stage-canvas');
const titleNode = document.getElementById('stage-selected-title');
const copyNode = document.getElementById('stage-selected-copy');

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const createGlowTexture = (hex) => {
  const size = 256;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = size;
  glowCanvas.height = size;
  const context = glowCanvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  const color = new THREE.Color(hex);
  const rgba = (alpha) =>
    `rgba(${Math.round(color.r * 255)}, ${Math.round(color.g * 255)}, ${Math.round(color.b * 255)}, ${alpha})`;

  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.2, rgba(0.36));
  gradient.addColorStop(0.58, rgba(0.18));
  gradient.addColorStop(1, rgba(0));
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(glowCanvas);
};

const createGlowSprite = (hex, scale, opacity) => {
  const material = new THREE.SpriteMaterial({
    map: createGlowTexture(hex),
    color: hex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
};

const createPortalGlyph = (index, color) => {
  if (index === 0) {
    const group = new THREE.Group();
    const lens = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color: 0xc9d5db,
        emissive: color,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.38
      })
    );
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.028, 14, 120),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.42
      })
    );
    const ringB = ringA.clone();
    ringB.material = ringA.material.clone();
    ringB.scale.setScalar(0.72);
    ringB.rotation.y = Math.PI / 2;
    group.add(ringA, ringB, lens);
    return group;
  }

  if (index === 1) {
    const group = new THREE.Group();
    for (let layer = 0; layer < 4; layer += 1) {
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(0.28 + layer * 0.1, 0.025, 10, 90),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          roughness: 0.24,
          metalness: 0.18
        })
      );
      frame.rotation.x = Math.PI / 2;
      frame.position.y = (layer - 1.5) * 0.045;
      group.add(frame);
    }
    return group;
  }

  if (index === 2) {
    const group = new THREE.Group();
    const orbA = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.03, 16, 120),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.26,
        roughness: 0.22,
        metalness: 0.36
      })
    );
    const orbB = orbA.clone();
    orbB.rotation.x = Math.PI / 2;
    const orbC = orbA.clone();
    orbC.rotation.z = Math.PI / 2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.64,
        roughness: 0.16,
        metalness: 0.22
      })
    );
    group.add(orbA, orbB, orbC, shard);
    return group;
  }

  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.32),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.62,
      roughness: 0.22,
      metalness: 0.18
    })
  );
  group.add(core);
  [-0.28, 0.28].forEach((offsetX) => {
    [-0.2, 0.2].forEach((offsetY) => {
      const node = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.14),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.5,
          roughness: 0.22,
          metalness: 0.12
        })
      );
      node.position.set(offsetX, offsetY, 0);
      group.add(node);
    });
  });
  return group;
};

if (canvas && cards.length > 0) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x091018, 0.046);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  camera.position.set(0, 4.4, 15.4);

  const ambient = new THREE.HemisphereLight(0xe7edf0, 0x091018, 1.18);
  const rim = new THREE.DirectionalLight(0xb0c2cf, 1.4);
  rim.position.set(7, 10, 8);
  const warmFill = new THREE.PointLight(0xf4c95d, 1.4, 24, 2);
  warmFill.position.set(-5.8, 3.7, 6.2);
  const coolFill = new THREE.PointLight(0x1f8a70, 1.45, 24, 2);
  coolFill.position.set(5.4, 3.2, 4.6);
  scene.add(ambient, rim, warmFill, coolFill);

  const pointer = { x: 0, y: 0 };
  const palette = [0x7ed7f7, 0x78d381, 0xf4c95d, 0xc6454f];
  const portalAngles = [-0.92, -0.32, 0.32, 0.92];

  const chamber = new THREE.Group();
  scene.add(chamber);

  const basePlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 9, 0.78, 84),
    new THREE.MeshStandardMaterial({
      color: 0x13202a,
      emissive: 0x0c141b,
      emissiveIntensity: 0.52,
      metalness: 0.42,
      roughness: 0.46
    })
  );
  basePlatform.position.y = -1.96;
  chamber.add(basePlatform);

  const innerPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(5.9, 6.25, 0.18, 72),
    new THREE.MeshStandardMaterial({
      color: 0x1a2a35,
      emissive: 0x101922,
      emissiveIntensity: 0.24,
      metalness: 0.28,
      roughness: 0.44
    })
  );
  innerPlatform.position.y = -1.54;
  chamber.add(innerPlatform);

  const floorRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.05, 0.07, 16, 180),
    new THREE.MeshBasicMaterial({
      color: 0x7ed7f7,
      transparent: true,
      opacity: 0.22
    })
  );
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = -1.53;
  chamber.add(floorRing);

  const chamberColumns = new THREE.Group();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const column = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 3.8, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0x223441,
        emissive: 0x7ed7f7,
        emissiveIntensity: 0.08,
        metalness: 0.24,
        roughness: 0.34
      })
    );
    column.position.set(Math.cos(angle) * 6.1, 0.2, Math.sin(angle) * 3.5 - 0.9);
    chamberColumns.add(column);
  }
  chamber.add(chamberColumns);

  const ceilingRings = new THREE.Group();
  for (let index = 0; index < 3; index += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.25 + index * 0.82, 0.04, 10, 180),
      new THREE.MeshBasicMaterial({
        color: index === 1 ? 0xf4c95d : 0x1f8a70,
        transparent: true,
        opacity: index === 1 ? 0.22 : 0.15
      })
    );
    ring.rotation.x = Math.PI / 2.5;
    ring.rotation.z = index * 0.34;
    ring.position.set(0, 3.8 + index * 0.24, -0.9);
    ceilingRings.add(ring);
  }
  chamber.add(ceilingRings);

  const beaconGroup = new THREE.Group();
  const beaconPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.04, 0.44, 28),
    new THREE.MeshStandardMaterial({
      color: 0x223340,
      emissive: 0x101820,
      emissiveIntensity: 0.36,
      metalness: 0.24,
      roughness: 0.42
    })
  );
  beaconPlinth.position.set(0, -1.24, 2.05);
  const beaconCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe7edf0,
      emissive: 0x7ed7f7,
      emissiveIntensity: 0.94,
      roughness: 0.08,
      metalness: 0.18
    })
  );
  beaconCore.position.set(0, -0.08, 2.05);
  const beaconGlow = createGlowSprite(0x7ed7f7, 3.3, 0.35);
  beaconGlow.position.set(0, 0.05, 2.05);
  const beaconWarmGlow = createGlowSprite(0xf4c95d, 2.1, 0.16);
  beaconWarmGlow.position.set(0, -0.12, 2.12);
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.16, 3.6, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7ed7f7,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    })
  );
  beaconBeam.position.set(0, 1.2, 2.05);
  beaconGroup.add(beaconPlinth, beaconCore, beaconGlow, beaconWarmGlow, beaconBeam);
  chamber.add(beaconGroup);

  const guideShard = new THREE.Group();
  const guideCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: 0xcfd9de,
      emissive: 0x1f8a70,
      emissiveIntensity: 0.56,
      roughness: 0.16,
      metalness: 0.34
    })
  );
  const guideHaloA = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.03, 12, 100),
    new THREE.MeshStandardMaterial({
      color: 0x1f8a70,
      emissive: 0x1f8a70,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.3
    })
  );
  guideHaloA.rotation.x = Math.PI / 2;
  const guideHaloB = guideHaloA.clone();
  guideHaloB.material = guideHaloA.material.clone();
  guideHaloB.material.color = new THREE.Color(0xf4c95d);
  guideHaloB.material.emissive = new THREE.Color(0xf4c95d);
  guideHaloB.material.emissiveIntensity = 0.14;
  guideHaloB.scale.setScalar(1.2);
  guideHaloB.rotation.z = Math.PI / 4;
  const guideGlow = createGlowSprite(0x1f8a70, 2.25, 0.24);
  guideShard.add(guideCore, guideHaloA, guideHaloB, guideGlow);
  guideShard.position.set(0, -0.1, 1.55);
  chamber.add(guideShard);

  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let index = 0; index < dustCount; index += 1) {
    dustPositions[index * 3] = (Math.random() - 0.5) * 24;
    dustPositions[index * 3 + 1] = Math.random() * 9 - 1.2;
    dustPositions[index * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xe7edf0,
      size: 0.04,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    })
  );
  chamber.add(dust);

  const portals = cards.map((card, index) => {
    const color = palette[index];
    const angle = portalAngles[index];
    const position = new THREE.Vector3(Math.sin(angle) * 5.75, -0.1, Math.cos(angle) * 1.85 - 1.15);

    const group = new THREE.Group();
    group.position.copy(position);
    chamber.add(group);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.1, 0.34, 28),
      new THREE.MeshStandardMaterial({
        color: 0x1b2a34,
        emissive: 0x101820,
        emissiveIntensity: 0.24,
        metalness: 0.3,
        roughness: 0.48
      })
    );
    plinth.position.y = -1.18;
    group.add(plinth);

    const postMaterial = new THREE.MeshStandardMaterial({
      color: 0x233542,
      emissive: color,
      emissiveIntensity: 0.14,
      metalness: 0.32,
      roughness: 0.34
    });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.34), postMaterial);
    leftPost.position.set(-0.78, -0.02, 0);
    const rightPost = leftPost.clone();
    rightPost.position.x = 0.78;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.18, 0.26), postMaterial.clone());
    lintel.position.set(0, 1.18, 0);
    group.add(leftPost, rightPost, lintel);

    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.04, 12, 120, Math.PI),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.18,
        roughness: 0.24,
        metalness: 0.34
      })
    );
    crown.rotation.z = Math.PI;
    crown.position.set(0, 1.18, 0.04);
    group.add(crown);

    const membrane = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 1.84, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x15212b,
        emissive: color,
        emissiveIntensity: 0.08,
        roughness: 0.5,
        metalness: 0.22
      })
    );
    membrane.position.set(0, 0.12, -0.04);
    group.add(membrane);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.045, 14, 120),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.24,
        roughness: 0.22,
        metalness: 0.4
      })
    );
    halo.rotation.y = Math.PI / 2;
    halo.position.set(0, 0.15, 0.08);
    group.add(halo);

    const glyph = createPortalGlyph(index, color);
    glyph.position.set(0, 0.18, 0.22);
    group.add(glyph);

    const glow = createGlowSprite(color, 2.4, 0.26);
    glow.position.set(0, 0.18, -0.16);
    group.add(glow);

    const guideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.45, 2.05),
      new THREE.Vector3(position.x * 0.2, -1.42, 1.45),
      new THREE.Vector3(position.x * 0.58, -1.38, 0.82),
      new THREE.Vector3(position.x, -1.22, position.z + 0.18)
    ]);

    const guideTube = new THREE.Mesh(
      new THREE.TubeGeometry(guideCurve, 52, 0.04, 10, false),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.26
      })
    );
    chamber.add(guideTube);

    const guideLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(guideCurve.getPoints(80)),
      new THREE.LineBasicMaterial({
        color: 0xe7edf0,
        transparent: true,
        opacity: 0.1
      })
    );
    chamber.add(guideLine);

    const particles = Array.from({ length: 4 }, (_, particleIndex) => {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.8
        })
      );
      chamber.add(particle);
      return {
        mesh: particle,
        offset: particleIndex / 4
      };
    });

    return {
      card,
      group,
      plinth,
      leftPost,
      rightPost,
      lintel,
      membrane,
      halo,
      crown,
      glyph,
      glow,
      color,
      position,
      guideCurve,
      guideTube,
      guideLine,
      particles
    };
  });

  let selectedIndex = 2;

  const updateSelectedCopy = () => {
    const activePortal = portals[selectedIndex];
    if (titleNode) {
      titleNode.textContent = activePortal.card.dataset.title;
    }

    if (copyNode) {
      copyNode.textContent = activePortal.card.dataset.copy;
    }

    cards.forEach((card, index) => {
      card.classList.toggle('is-selected', index === selectedIndex);
    });
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  };

  const selectByPointer = () => {
    const index = Math.round(((pointer.x + 1) / 2) * (portals.length - 1));
    selectedIndex = clamp(index, 0, portals.length - 1);
    updateSelectedCopy();
  };

  canvas.addEventListener('pointermove', (event) => {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    selectByPointer();
  });

  canvas.addEventListener('pointerleave', () => {
    pointer.x = 0;
    pointer.y = 0;
  });

  canvas.addEventListener('click', () => {
    window.location.href = portals[selectedIndex].card.dataset.url;
  });

  cards.forEach((card, index) => {
    card.addEventListener('mouseenter', () => {
      selectedIndex = index;
      updateSelectedCopy();
    });
  });

  window.addEventListener('resize', resize);
  resize();
  updateSelectedCopy();

  const clock = new THREE.Clock();

  const animate = () => {
    const elapsed = clock.getElapsedTime();
    const activePortal = portals[selectedIndex];
    const guideTarget = new THREE.Vector3(
      activePortal.position.x * 0.64,
      -0.02,
      1.1 + activePortal.position.z * 0.25
    );

    ceilingRings.rotation.y = elapsed * 0.07;
    floorRing.rotation.z = elapsed * 0.09;
    dust.rotation.y = elapsed * 0.018;
    dust.rotation.x = Math.sin(elapsed * 0.16) * 0.05;

    beaconCore.rotation.y += 0.008;
    beaconCore.rotation.x = Math.sin(elapsed * 0.75) * 0.22;
    beaconCore.position.y = -0.08 + Math.sin(elapsed * 1.1) * 0.08;
    beaconGlow.material.opacity = 0.28 + Math.sin(elapsed * 1.3) * 0.06;
    beaconWarmGlow.material.opacity = 0.12 + Math.sin(elapsed * 1.1) * 0.04;

    guideShard.position.lerp(guideTarget, 0.045);
    guideShard.position.y = guideTarget.y + Math.sin(elapsed * 2.1) * 0.07;
    guideCore.rotation.y += 0.02;
    guideCore.rotation.x += 0.008;
    guideHaloA.rotation.z += 0.018;
    guideHaloB.rotation.z -= 0.012;
    guideGlow.material.opacity = 0.18 + Math.sin(elapsed * 1.8) * 0.05;

    portals.forEach((portal, index) => {
      const isSelected = index === selectedIndex;
      const intensity = isSelected ? 1 : 0;
      const bob = Math.sin(elapsed * 1.1 + index * 0.8) * 0.05;

      portal.group.position.y += (((isSelected ? 0.16 : 0) + bob) - portal.group.position.y) * 0.08;
      portal.leftPost.material.emissiveIntensity += ((isSelected ? 0.36 : 0.12) - portal.leftPost.material.emissiveIntensity) * 0.08;
      portal.rightPost.material.emissiveIntensity += ((isSelected ? 0.36 : 0.12) - portal.rightPost.material.emissiveIntensity) * 0.08;
      portal.lintel.material.emissiveIntensity += ((isSelected ? 0.36 : 0.12) - portal.lintel.material.emissiveIntensity) * 0.08;
        portal.membrane.material.emissiveIntensity += ((isSelected ? 0.36 : 0.08) - portal.membrane.material.emissiveIntensity) * 0.08;
        portal.glow.material.opacity += ((isSelected ? 0.54 : 0.24) - portal.glow.material.opacity) * 0.08;
        portal.plinth.material.emissiveIntensity += ((isSelected ? 0.5 : 0.22) - portal.plinth.material.emissiveIntensity) * 0.08;
        portal.halo.material.emissiveIntensity += ((isSelected ? 0.52 : 0.24) - portal.halo.material.emissiveIntensity) * 0.08;
        portal.crown.material.emissiveIntensity += ((isSelected ? 0.46 : 0.18) - portal.crown.material.emissiveIntensity) * 0.08;
        portal.halo.rotation.z += isSelected ? 0.02 : 0.008;
        portal.crown.rotation.z += isSelected ? 0.012 : 0.004;

      portal.glyph.rotation.y += isSelected ? 0.022 : 0.009;
      portal.glyph.rotation.x = Math.sin(elapsed * 0.7 + index) * 0.09;
      portal.glyph.position.y = 0.18 + Math.sin(elapsed * 1.4 + index * 0.5) * 0.05;

      portal.guideTube.material.opacity += ((isSelected ? 0.66 : 0.22) - portal.guideTube.material.opacity) * 0.08;
      portal.guideLine.material.opacity += ((isSelected ? 0.26 : 0.08) - portal.guideLine.material.opacity) * 0.08;

      portal.particles.forEach((particle, particleIndex) => {
        const travel = (elapsed * (0.06 + intensity * 0.08) + particle.offset + particleIndex * 0.06) % 1;
        const point = portal.guideCurve.getPointAt(travel);
        particle.mesh.position.copy(point);
        particle.mesh.material.opacity = isSelected ? 0.9 : 0.34;
      });
    });

    camera.position.x += ((pointer.x * 1.1) - camera.position.x) * 0.025;
    camera.position.y += ((4.4 + pointer.y * -0.52) - camera.position.y) * 0.025;
    camera.lookAt(0, 0.5, 0.25);

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };

  animate();
}

