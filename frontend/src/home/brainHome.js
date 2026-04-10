import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { attachBrainSynapseField } from '../lib/brainSynapseField.js';

const canvas = document.getElementById('home-stage-canvas');

if (canvas) {
    const titleEl = document.getElementById('stage-selected-title');
    const instructionEl = document.getElementById('stage-selected-instruction');
    const detailEl = document.getElementById('stage-selected-detail');
    const copyEl = document.getElementById('stage-selected-copy');
    const stageLinks = Array.from(document.querySelectorAll('[data-stage-target]'));

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.localClippingEnabled = true;
    const stageElement = canvas.parentElement;
    const bubbleEl = document.createElement('div');
    bubbleEl.className = 'brain-region-bubble';
    bubbleEl.innerHTML = '<strong></strong><span></span>';
    stageElement.appendChild(bubbleEl);
    const bubbleTitleEl = bubbleEl.querySelector('strong');
    const bubbleSubtitleEl = bubbleEl.querySelector('span');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    camera.position.set(6.7, 2.1, 11.4);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 7.5;
    controls.maxDistance = 18;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.95;
    controls.target.set(0, 0.1, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(9, 9);
    const tmpVec = new THREE.Vector3();

    const root = new THREE.Group();
    const modelGroup = new THREE.Group();
    const seamGroup = new THREE.Group();
    const hitGroup = new THREE.Group();
    scene.add(root);
    root.add(modelGroup);
    root.add(seamGroup);
    root.add(hitGroup);
    const overlayMeshes = [];
    const brainMaterials = [];
    let seamMaterialRef = null;
    let synapseField = null;
    let primaryBrainMesh = null;

    const state = {
        loaded: false,
        selectedIndex: null,
        hoveredIndex: null,
        pointerDownX: 0,
        pointerDownY: 0,
        dragged: false,
        orbiting: false,
        cameraAnimating: false,
        defaultViewPosition: new THREE.Vector3(),
        defaultViewTarget: new THREE.Vector3(),
        desiredViewPosition: new THREE.Vector3(),
        desiredViewTarget: new THREE.Vector3(),
        revealStartDistance: 0,
        revealEndDistance: 0,
        revealProgress: 0
    };

    function readColor(name, fallback) {
        const value = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return new THREE.Color(value || fallback);
    }

    const palette = {
        brainBase: new THREE.Color('#c7a299'),
        brainShadow: new THREE.Color('#9a766f'),
        cerebellum: new THREE.Color('#b08d86'),
        seam: new THREE.Color('#7d655f'),
        visual: readColor('--season-evergreen', '#4fab8a'),
        memory: readColor('--season-sky', '#7cb9d6'),
        cognition: readColor('--season-sun', '#d1ab58'),
        subconscious: readColor('--season-berry', '#c56473'),
        text: readColor('--season-meta', '#d5e0e8'),
        fog: readColor('--season-bg-primary', '#091019')
    };

    scene.fog = new THREE.FogExp2(palette.fog, 0.042);

    const fallbackCards = [
        {
            title: 'Left Frontal Region | Visual Psychology',
            copy: 'The left frontal region opens the HTML, CSS, JavaScript, and Three.js implementation, where the visual language is built without framework abstraction.',
            detail: 'Foundation craft mapped to the left frontal cortex',
            instruction: 'Drag to rotate the brain. Click the left frontal region once to highlight it, then click it again to enter.',
            url: '/visual-psychology.html'
        },
        {
            title: 'Left Posterior Region | Responsive Mind',
            copy: 'The left posterior region leads into the Tailwind layer, where the same psychology concept is rebuilt through utility-first structure and modular interaction.',
            detail: 'Tailwind implementation mapped to the left posterior cortex',
            instruction: 'Rotate toward the left rear of the brain and click to preview the Tailwind implementation.',
            url: '/responsive-psychology/responsive.html'
        },
        {
            title: 'Right Frontal Region | Interactive Cognition',
            copy: 'The right frontal region opens the React layer, where state, SEO, monitoring, and motion all stay in sync.',
            detail: 'React, Three.js, and state mapped to the right frontal cortex',
            instruction: 'Rotate toward the right frontal region and click to highlight the React implementation.',
            url: '/interactive/'
        },
        {
            title: 'Right Posterior Region | Subconscious Systems',
            copy: 'The right posterior region leads into the backend story beneath the interface: Node.js, Express, MongoDB, validation, and analytics.',
            detail: 'Backend systems mapped to the right posterior cortex',
            instruction: 'Rotate toward the right rear of the brain and click to preview the backend layer.',
            url: '/interactive/overview#subconscious-systems'
        }
    ];

    const hotspotConfigs = (stageLinks.length ? stageLinks : [null, null, null, null]).map((link, index) => ({
        title: link?.dataset.title || fallbackCards[index].title,
        copy: link?.dataset.copy || fallbackCards[index].copy,
        detail: link?.dataset.detail || fallbackCards[index].detail,
        instruction: link?.dataset.instruction || fallbackCards[index].instruction,
        url: link?.dataset.url || link?.getAttribute('href') || fallbackCards[index].url,
        bubbleTitle: (link?.textContent || '').trim() || fallbackCards[index].title.split('|')[1]?.trim() || fallbackCards[index].title,
        accent: [palette.visual, palette.memory, palette.cognition, palette.subconscious][index],
        hitPosition: [
            new THREE.Vector3(-1.75, 0.95, 0.95),
            new THREE.Vector3(-1.65, 0.3, -1.1),
            new THREE.Vector3(1.7, 0.92, 0.95),
            new THREE.Vector3(1.7, 0.3, -1.12)
        ][index],
        labelPosition: [
            new THREE.Vector3(-1.88, 1.48, 1.32),
            new THREE.Vector3(-1.82, 0.72, -1.02),
            new THREE.Vector3(1.82, 1.44, 1.26),
            new THREE.Vector3(1.86, 0.74, -1.02)
        ][index],
        hitScale: [
            [1.75, 1.55, 1.55],
            [1.75, 1.25, 1.45],
            [1.75, 1.55, 1.55],
            [1.75, 1.25, 1.45]
        ][index],
        hemisphere: index < 2 ? 'left' : 'right',
        depth: index % 2 === 0 ? 'front' : 'back',
        viewPosition: null,
        viewTarget: null
    }));

    function setStageCopy(index) {
        if (index == null) {
            bubbleEl.classList.remove('is-visible');
            state.desiredViewPosition.copy(state.defaultViewPosition);
            state.desiredViewTarget.copy(state.defaultViewTarget);
            state.cameraAnimating = true;
            if (titleEl) {
                titleEl.textContent = 'Interactive Brain Navigator';
            }
            if (instructionEl) {
                instructionEl.textContent = 'Drag to rotate the brain, zoom inward to resolve the shell into the synapse field, and click a cortical region to highlight it before entering.';
            }
            if (detailEl) {
                detailEl.textContent = 'Real brain model with four selectable cortical regions';
            }
            if (copyEl) {
                copyEl.textContent = 'The home scene now starts as a readable outer brain shell and resolves into the neuron field as you zoom inward. Each mapped region still highlights on the cortex before it opens its own page.';
            }
            stageLinks.forEach((link) => link.classList.remove('is-active'));
            return;
        }

        const item = hotspotConfigs[index];
        if (item.viewPosition && item.viewTarget) {
            state.desiredViewPosition.copy(item.viewPosition);
            state.desiredViewTarget.copy(item.viewTarget);
            state.cameraAnimating = true;
        }
        if (titleEl) {
            titleEl.textContent = item.title;
        }
        if (instructionEl) {
            instructionEl.textContent = item.instruction;
        }
        if (detailEl) {
            detailEl.textContent = item.detail;
        }
        if (copyEl) {
            copyEl.textContent = item.copy;
        }
        stageLinks.forEach((link, linkIndex) => {
            link.classList.toggle('is-active', linkIndex === index);
        });
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return;
        }
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
    }

    function createLights() {
        const ambient = new THREE.AmbientLight('#fff6f2', 1.35);
        const key = new THREE.DirectionalLight('#fff8f4', 2.25);
        key.position.set(4.5, 6.8, 7.2);
        const fill = new THREE.PointLight('#f0d7d2', 18, 18, 2);
        fill.position.set(-5.4, 1.8, 5.8);
        const rim = new THREE.PointLight('#9bc8de', 11, 18, 2);
        rim.position.set(5.8, 1.2, -5.2);
        scene.add(ambient, key, fill, rim);
    }

    function fitSynapseFieldToBrain(field = synapseField, brainMesh = primaryBrainMesh) {
        if (!field || !brainMesh) {
            return;
        }

        if (!brainMesh.geometry.boundingBox) {
            brainMesh.geometry.computeBoundingBox();
        }

        const localBox = brainMesh.geometry.boundingBox;
        const localCenter = localBox.getCenter(new THREE.Vector3());
        const localSize = localBox.getSize(new THREE.Vector3());
        const sourceSize = field.sourceSize;
        const uniformScale = Math.min(
            (localSize.x * brainMesh.scale.x) / Math.max(sourceSize.x, 0.001),
            (localSize.y * brainMesh.scale.y) / Math.max(sourceSize.y, 0.001),
            (localSize.z * brainMesh.scale.z) / Math.max(sourceSize.z, 0.001)
        ) * 0.76;
        const fitScale = new THREE.Vector3(uniformScale, uniformScale, uniformScale);
        field.setBaseScale(fitScale);
        field.setPosition(
            brainMesh.position.clone().add(localCenter.clone().multiply(brainMesh.scale))
        );
        field.group.rotation.set(0, 0, 0);
        field.group.quaternion.identity();
        const targetParent = brainMesh.parent || modelGroup;
        if (field.group.parent !== targetParent) {
            field.group.parent?.remove(field.group);
            targetParent.add(field.group);
        }
    }

    function normalizeModel(model) {
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);
        const scale = 4.8 / maxDimension;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -center.y * scale + 0.12, -center.z * scale);
        model.updateMatrixWorld(true);
    }

    function createNeutralBrainMaterial(color, roughness = 0.68) {
        const material = new THREE.MeshPhysicalMaterial({
            color,
            emissive: color.clone().multiplyScalar(0.06),
            roughness,
            metalness: 0.02,
            clearcoat: 0.08,
            clearcoatRoughness: 0.5,
            transparent: true,
            opacity: 0.94
        });
        material.userData.baseOpacity = 0.94;
        brainMaterials.push(material);
        return material;
    }

    function addSeamLines() {
        const seamMaterial = new THREE.MeshStandardMaterial({
            color: palette.seam,
            emissive: palette.seam.clone().multiplyScalar(0.04),
            roughness: 0.58,
            metalness: 0.04
        });
        seamMaterial.transparent = true;
        seamMaterial.opacity = 0.92;
        seamMaterial.userData.baseOpacity = 0.92;
        seamMaterialRef = seamMaterial;

        const curves = [
            [
                new THREE.Vector3(0, 2.05, 0.02),
                new THREE.Vector3(0.08, 1.25, 0.06),
                new THREE.Vector3(0.04, 0.25, 0.08),
                new THREE.Vector3(0.02, -0.92, 0.18)
            ],
            [
                new THREE.Vector3(-1.15, 1.42, 0.05),
                new THREE.Vector3(-1.1, 1.0, -0.55),
                new THREE.Vector3(-1.02, 0.48, -0.98),
                new THREE.Vector3(-0.82, -0.08, -1.12)
            ],
            [
                new THREE.Vector3(1.15, 1.42, 0.05),
                new THREE.Vector3(1.1, 1.0, -0.55),
                new THREE.Vector3(1.02, 0.48, -0.98),
                new THREE.Vector3(0.82, -0.08, -1.12)
            ]
        ];

        curves.forEach((points) => {
            const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 44, 0.042, 8, false);
            seamGroup.add(new THREE.Mesh(geometry, seamMaterial));
        });
    }

    function createRegionHighlightMaterial(config) {
        const material = new THREE.MeshPhysicalMaterial({
            color: config.accent,
            emissive: config.accent.clone().multiplyScalar(0.28),
            roughness: 0.34,
            metalness: 0.02,
            clearcoat: 0.18,
            clearcoatRoughness: 0.36,
            transparent: true,
            opacity: 0,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
            depthWrite: false
        });

        material.onBeforeCompile = (shader) => {
            shader.uniforms.hemisphereSide = { value: config.hemisphere === 'left' ? -1 : 1 };
            shader.uniforms.depthSide = { value: config.depth === 'front' ? -1 : 1 };
            shader.uniforms.edgeSoftness = { value: 3.5 };
            shader.uniforms.sliceBias = { value: 1.2 };

            shader.vertexShader = `
                varying vec3 vRegionPosition;
            ` + shader.vertexShader.replace(
                '#include <begin_vertex>',
                `
                    #include <begin_vertex>
                    vRegionPosition = transformed;
                `
            );

            shader.fragmentShader = `
                uniform float hemisphereSide;
                uniform float depthSide;
                uniform float edgeSoftness;
                uniform float sliceBias;
                varying vec3 vRegionPosition;
            ` + shader.fragmentShader.replace(
                'vec4 diffuseColor = vec4( diffuse, opacity );',
                `
                    float hemisphereValue = vRegionPosition.x * hemisphereSide;
                    float depthValue = vRegionPosition.y * depthSide;
                    float hemisphereMask = smoothstep(-edgeSoftness, edgeSoftness, hemisphereValue);
                    float depthMask = smoothstep(-edgeSoftness, edgeSoftness, depthValue + sliceBias);
                    float regionMask = hemisphereMask * depthMask;
                    if (regionMask <= 0.001) discard;
                    vec4 diffuseColor = vec4(diffuse, opacity * regionMask);
                `
            );

            material.userData.shader = shader;
        };

        return material;
    }

    function addSelectionVolumes(brainMesh) {
        hotspotConfigs.forEach((config, index) => {
            const overlayMaterial = createRegionHighlightMaterial(config);

            const overlay = new THREE.Mesh(brainMesh.geometry, overlayMaterial);
            overlay.position.copy(brainMesh.position);
            overlay.rotation.copy(brainMesh.rotation);
            overlay.scale.copy(brainMesh.scale).multiplyScalar(1.002);
            overlay.renderOrder = 3;
            overlay.userData = {
                hotspotIndex: index,
                kind: 'overlay',
                material: overlayMaterial
            };
            brainMesh.parent.add(overlay);
            overlayMeshes.push(overlay);

            const hit = new THREE.Mesh(
                new THREE.SphereGeometry(1, 18, 18),
                new THREE.MeshBasicMaterial({ visible: false })
            );
            hit.position.copy(config.hitPosition);
            hit.scale.set(...config.hitScale);
            hit.userData = { hotspotIndex: index };
            hitGroup.add(hit);
        });
    }

    function applyModel(gltf) {
        const imported = gltf.scene;
        normalizeModel(imported);

        const meshes = [];
        imported.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = false;
                child.receiveShadow = false;
                const box = new THREE.Box3().setFromObject(child);
                const size = box.getSize(new THREE.Vector3());
                meshes.push({ child, volume: size.x * size.y * size.z });
            }
        });

        meshes.sort((a, b) => b.volume - a.volume);
        const brainMesh = meshes[0]?.child || null;
        primaryBrainMesh = brainMesh;

        meshes.forEach(({ child }, meshIndex) => {
            child.material = createNeutralBrainMaterial(meshIndex === 0 ? palette.brainBase : palette.cerebellum, meshIndex === 0 ? 0.7 : 0.74);
        });

        modelGroup.add(imported);
        addSeamLines();

        if (brainMesh) {
            addSelectionVolumes(brainMesh);
            fitSynapseFieldToBrain(undefined, brainMesh);
        }

        const bounds = new THREE.Box3().setFromObject(imported);
        const sphere = bounds.getBoundingSphere(new THREE.Sphere());
        controls.target.copy(sphere.center).add(new THREE.Vector3(0, 0.08, 0));
        const baseDistance = sphere.radius * 3.15;
        controls.minDistance = sphere.radius * 2.25;
        controls.maxDistance = sphere.radius * 5.8;
        state.revealStartDistance = sphere.radius * 3.05;
        state.revealEndDistance = sphere.radius * 2.32;
        camera.position.set(sphere.center.x + baseDistance * 0.86, sphere.center.y + sphere.radius * 0.4, sphere.center.z + baseDistance * 1.02);
        state.defaultViewPosition.copy(camera.position);
        state.defaultViewTarget.copy(controls.target);
        state.desiredViewPosition.copy(camera.position);
        state.desiredViewTarget.copy(controls.target);

        hotspotConfigs.forEach((config) => {
            const hemisphereSide = config.hemisphere === 'left' ? -1 : 1;
            const depthSide = config.depth === 'front' ? 1 : -1;
            config.viewTarget = new THREE.Vector3(
                sphere.center.x + sphere.radius * 0.34 * hemisphereSide,
                sphere.center.y + sphere.radius * 0.12,
                sphere.center.z + sphere.radius * 0.34 * depthSide
            );
            config.viewPosition = new THREE.Vector3(
                sphere.center.x + baseDistance * 0.88 * hemisphereSide,
                sphere.center.y + sphere.radius * 0.26,
                sphere.center.z + baseDistance * 0.88 * depthSide
            );
        });
        controls.update();

        state.loaded = true;
        setStageCopy(null);
    }

    function loadBrain() {
        const loader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        const ktx2Loader = new KTX2Loader();

        dracoLoader.setDecoderPath('/draco/');
        ktx2Loader.setTranscoderPath('/basis/');
        ktx2Loader.detectSupport(renderer);
        loader.setDRACOLoader(dracoLoader);
        loader.setKTX2Loader(ktx2Loader);

        loader.load(
            '/models/brain-hub.glb',
            (gltf) => applyModel(gltf),
            undefined,
            (error) => {
                console.error('Failed to load brain model:', error);
                setStageCopy(null);
                if (copyEl) {
                    copyEl.textContent = 'The imported brain model could not be loaded. Check /frontend/public/models/brain-hub.glb and refresh the page.';
                }
            }
        );
    }

    function updateSelectionVisuals() {
        overlayMeshes.forEach((overlay) => {
            const active = overlay.userData.hotspotIndex === state.selectedIndex;
            const targetOpacity = active ? 0.5 * (1 - state.revealProgress * 0.45) : 0;
            overlay.userData.material.opacity = THREE.MathUtils.lerp(overlay.userData.material.opacity, targetOpacity, 0.12);
            overlay.userData.material.emissiveIntensity = active ? 0.98 : 0.18;
        });
    }

    function updateBubble() {
        if (state.selectedIndex == null) {
            bubbleEl.classList.remove('is-visible');
            return;
        }

        const config = hotspotConfigs[state.selectedIndex];
        const rect = canvas.getBoundingClientRect();
        const projected = config.labelPosition.clone().project(camera);
        const visible = projected.z > -1 && projected.z < 1;

        if (!visible) {
            bubbleEl.classList.remove('is-visible');
            return;
        }

        const x = ((projected.x + 1) * 0.5) * rect.width;
        const y = ((-projected.y + 1) * 0.5) * rect.height;

        bubbleEl.style.left = `${x}px`;
        bubbleEl.style.top = `${y}px`;
        bubbleEl.style.borderColor = `${config.accent.getStyle()}`;
        bubbleTitleEl.textContent = config.bubbleTitle;
        bubbleSubtitleEl.textContent = config.title.split('|')[0].trim();
        bubbleEl.classList.add('is-visible');
    }

    function getHoveredIndex(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hitGroup.children, false);
        return hits.length ? hits[0].object.userData.hotspotIndex : null;
    }

    function onPointerMove(event) {
        state.hoveredIndex = getHoveredIndex(event.clientX, event.clientY);
        if ((event.buttons & 1) === 1) {
            const dx = event.clientX - state.pointerDownX;
            const dy = event.clientY - state.pointerDownY;
            if (Math.abs(dx) + Math.abs(dy) > 6) {
                state.dragged = true;
            }
        }
    }

    function onPointerDown(event) {
        state.pointerDownX = event.clientX;
        state.pointerDownY = event.clientY;
        state.dragged = false;
    }

    function onCanvasClick(event) {
        if (state.dragged) {
            return;
        }

        const index = getHoveredIndex(event.clientX, event.clientY);
        if (index == null) {
            state.selectedIndex = null;
            setStageCopy(null);
            return;
        }

        if (state.selectedIndex === index) {
            window.location.href = hotspotConfigs[index].url;
            return;
        }

        state.selectedIndex = index;
        setStageCopy(index);
    }

    createLights();
    resize();
    attachBrainSynapseField(scene, {
        color: '#90c4d7',
        region: 'all',
        centerMode: 'global',
        renderStyle: 'classic',
        scale: 18,
        yOffset: 0,
        tubeOpacity: 0.11,
        particleDensity: 4,
        particleSize: 0.022,
        thicknessScale: 0.95,
        driftSpeed: 0
    })
        .then((field) => {
            synapseField = field;
            synapseField.group.visible = false;
            synapseField.setIntensity(0.78);
            fitSynapseFieldToBrain(field);
        })
        .catch((error) => {
            console.error('Failed to attach home synapse field:', error);
        });
    loadBrain();
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('click', onCanvasClick);
    window.addEventListener('resize', resize);
    controls.addEventListener('start', () => {
        state.orbiting = true;
        state.cameraAnimating = false;
    });
    controls.addEventListener('end', () => {
        state.orbiting = false;
        state.desiredViewPosition.copy(camera.position);
        state.desiredViewTarget.copy(controls.target);
    });

    renderer.setAnimationLoop(() => {
        controls.autoRotate = state.selectedIndex == null && !state.orbiting && !state.cameraAnimating;
        if (state.cameraAnimating && !state.orbiting) {
            camera.position.lerp(state.desiredViewPosition, 0.08);
            controls.target.lerp(state.desiredViewTarget, 0.08);
            if (
                camera.position.distanceTo(state.desiredViewPosition) < 0.02 &&
                controls.target.distanceTo(state.desiredViewTarget) < 0.02
            ) {
                camera.position.copy(state.desiredViewPosition);
                controls.target.copy(state.desiredViewTarget);
                state.cameraAnimating = false;
            }
        }
        controls.update();

        if (state.revealStartDistance > state.revealEndDistance) {
            const distance = camera.position.distanceTo(controls.target);
            state.revealProgress = THREE.MathUtils.clamp(
                (state.revealStartDistance - distance) / (state.revealStartDistance - state.revealEndDistance),
                0,
                1
            );
        }

        const revealGate = THREE.MathUtils.smoothstep(state.revealProgress, 0.18, 0.92);

        brainMaterials.forEach((material) => {
            const targetOpacity = THREE.MathUtils.lerp(material.userData.baseOpacity ?? 0.94, 0.04, revealGate);
            material.opacity = THREE.MathUtils.lerp(material.opacity, targetOpacity, 0.12);
        });

        if (seamMaterialRef) {
            const seamTarget = THREE.MathUtils.lerp(seamMaterialRef.userData.baseOpacity ?? 0.92, 0.04, revealGate);
            seamMaterialRef.opacity = THREE.MathUtils.lerp(seamMaterialRef.opacity, seamTarget, 0.12);
        }

        updateSelectionVisuals();
        updateBubble();

        if (synapseField) {
            synapseField.group.visible = revealGate > 0.02;
            if (synapseField.group.visible) {
                synapseField.update(performance.now() * 0.001, 0.88 + revealGate * 0.18, revealGate);
            }
        }

        if (state.loaded) {
            const hoverTarget = state.hoveredIndex == null ? 1 : 1.012;
            modelGroup.scale.lerp(tmpVec.setScalar(hoverTarget), 0.025);
        }
        renderer.render(scene, camera);
    });
}
