// Main Application Controller: Three.js Setup, Atmosphere, Post-Processing & Personalized Interactions

let scene, camera, renderer, composer, controls;
let flower, stardustSystem, textSystem, sparkExplosions = [];
let pointLightCore, orbitLight1, orbitLight2, rimLight, keyLight;
let targetCameraPos = null, targetCameraLook = null;
let isAutoRotating = true;
const clock = new THREE.Clock();

// Current Personalized Session State
let currentName = '';
let currentPalette = 'rose';
let isModalEditing = false;
let toastTimeout = null;

// Mouse tracking for parallax and interaction
const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };

// Palette color schemes for scene lights & 3D text
const scenePaletteThemes = {
  purple: {
    coreLight: 0xff33cc,
    orbit1: 0xb5179e,
    orbit2: 0x7209b7,
    textStart: new THREE.Color('#f7aef8'),
    textEnd: new THREE.Color('#ffd166')
  },
  rose: {
    coreLight: 0xff4081,
    orbit1: 0xf72585,
    orbit2: 0xffb3c6,
    textStart: new THREE.Color('#ffd6e0'),
    textEnd: new THREE.Color('#ffe169')
  },
  gold: {
    coreLight: 0xffaa00,
    orbit1: 0xf77f00,
    orbit2: 0xffd166,
    textStart: new THREE.Color('#ffe49e'),
    textEnd: new THREE.Color('#ffffff')
  },
  white: {
    coreLight: 0xa8dadc,
    orbit1: 0xffffff,
    orbit2: 0x90e0ef,
    textStart: new THREE.Color('#ffffff'),
    textEnd: new THREE.Color('#a7c957')
  },
  neon: {
    coreLight: 0x00f5d4,
    orbit1: 0x00bbf9,
    orbit2: 0x9b5de5,
    textStart: new THREE.Color('#00f5d4'),
    textEnd: new THREE.Color('#caf0f8')
  }
};

let loveWhispers = [];
let whisperIdx = 0;

function init() {
  const container = document.getElementById('canvas-container');

  // Scene
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0614, 0.045);

  // Camera
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.4, 7.2);

  // Renderer
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true // Allows screenshot capture
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Orbit Controls
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxDistance = 14;
  controls.minDistance = 2.0;
  controls.target.set(0, 0.4, 0);

  // Setup Post-Processing (UnrealBloomPass)
  setupPostProcessing();

  // Setup Lighting
  setupLighting();

  // Instantiate the 3D Chrysanthemum (Kasımpatı)
  flower = new KasimPatiFlower(scene);
  // Keep in early resting state initially until name is chosen
  flower.bloomProgress = 0.08;
  flower.targetBloom = 0.08;

  // Setup Ambient Rising Stardust Particles
  setupStardust();

  // Event Listeners
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerdown', onPointerDown);

  // Setup Controls and Modals
  setupUI();
  setupWelcomeModal();

  // Start Animation Loop
  animate();
}

function setupPostProcessing() {
  try {
    const renderPass = new THREE.RenderPass(scene, camera);

    // Unreal Bloom Pass for soft fairy-tale glow
    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.25, // strength
      0.45, // radius
      0.82  // threshold
    );

    composer = new THREE.EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
  } catch (err) {
    console.warn("Post-processing init fallback:", err);
    composer = null;
  }
}

function setupLighting() {
  // Ambient fill
  const ambientLight = new THREE.AmbientLight(0x2a173d, 1.4);
  scene.add(ambientLight);

  // Main Key Directional Light (Warm Sun/Moon)
  keyLight = new THREE.DirectionalLight(0xfff0dd, 2.2);
  keyLight.position.set(4, 8, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.bias = -0.001;
  scene.add(keyLight);

  // Rim Backlight (Accentuates delicate translucent petal edges)
  rimLight = new THREE.DirectionalLight(0xff69b4, 2.6);
  rimLight.position.set(-3, 3, -6);
  scene.add(rimLight);

  // Subsurface Core Light (Glows from inside the center of the blossom)
  pointLightCore = new THREE.PointLight(0xffbe5c, 2.2, 5.0, 1.5);
  pointLightCore.position.set(0, 0.5, 0);
  scene.add(pointLightCore);

  // Orbiting Magical Firefly Lights
  orbitLight1 = new THREE.PointLight(0xff5599, 1.6, 6.0);
  scene.add(orbitLight1);

  orbitLight2 = new THREE.PointLight(0x55ddff, 1.4, 6.0);
  scene.add(orbitLight2);
}

// 3D Celestial Particle Constellation for the custom Name
function setup3DTextConstellation(name, paletteName) {
  if (textSystem) {
    scene.remove(textSystem);
    if (textSystem.geometry) textSystem.geometry.dispose();
    if (textSystem.material) textSystem.material.dispose();
    textSystem = null;
  }

  const textToRender = (name || '').trim();
  if (!textToRender) return;

  const textCanvas = document.createElement('canvas');
  textCanvas.width = 1200;
  textCanvas.height = 320;
  const ctx = textCanvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, textCanvas.width, textCanvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Responsive font sizing based on string length & canvas boundaries
  let fontSize = 96;
  ctx.font = `bold ${fontSize}px "Playfair Display", "Cinzel", "Montserrat", "Segoe UI", serif`;
  const maxAllowedWidth = textCanvas.width - 160;
  let textMetrics = ctx.measureText(textToRender);

  if (textMetrics.width > maxAllowedWidth) {
    fontSize = Math.max(38, Math.floor(fontSize * (maxAllowedWidth / textMetrics.width)));
    ctx.font = `bold ${fontSize}px "Playfair Display", "Cinzel", "Montserrat", "Segoe UI", serif`;
  }

  ctx.fillText(textToRender, textCanvas.width / 2, textCanvas.height / 2);

  const imgData = ctx.getImageData(0, 0, textCanvas.width, textCanvas.height);
  const data = imgData.data;

  const positions = [];
  const basePositions = [];
  const colors = [];
  const phases = [];
  const step = fontSize < 55 ? 3 : 4;

  const activeTheme = scenePaletteThemes[paletteName] || scenePaletteThemes[currentPalette] || scenePaletteThemes.rose;

  for (let y = 0; y < textCanvas.height; y += step) {
    for (let x = 0; x < textCanvas.width; x += step) {
      const idx = (y * textCanvas.width + x) * 4;
      if (data[idx] > 105) {
        // Map to 3D world space coordinates centered above the flower crown
        const px = (x - textCanvas.width / 2) * 0.0062;
        const py = -(y - textCanvas.height / 2) * 0.0062 + 2.85;
        const pz = (Math.random() - 0.5) * 0.14;

        positions.push(px, py, pz);
        basePositions.push(px, py, pz);

        // Radiant gradient across the letters matching current palette
        const t = x / textCanvas.width;
        const c = activeTheme.textStart.clone().lerp(activeTheme.textEnd, t);
        colors.push(c.r, c.g, c.b);

        phases.push(Math.random() * Math.PI * 2);
      }
    }
  }

  if (positions.length === 0) return;

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.08,
    map: flower ? flower.sparkleTexture : null,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  textSystem = new THREE.Points(geom, mat);
  textSystem.userData = {
    basePositions: basePositions,
    phases: phases,
    time: 0
  };
  scene.add(textSystem);
}

// Ambient Floating Stardust Swarm
function setupStardust() {
  const particleCount = 700;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const userData = [];

  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.5 + Math.random() * 4.2;
    const y = (Math.random() - 0.5) * 9.0;

    positions[i * 3] = radius * Math.cos(angle);
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = radius * Math.sin(angle);

    // Warm gold and rose stardust colors
    const col = new THREE.Color().setHSL(0.85 + Math.random() * 0.25, 0.85, 0.75);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    userData.push({
      speedY: 0.008 + Math.random() * 0.018,
      spiralSpeed: (0.3 + Math.random() * 0.5) * (Math.random() < 0.5 ? 1 : -1),
      radius: radius,
      angle: angle,
      phase: Math.random() * Math.PI * 2
    });
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.09,
    map: flower ? flower.sparkleTexture : null,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  stardustSystem = new THREE.Points(geom, mat);
  stardustSystem.userData = userData;
  scene.add(stardustSystem);
}

// Sparkle Burst Particle Effect on Click
function createSparkleBurst(pos3D) {
  const count = 40;
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = [];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = pos3D.x;
    positions[i * 3 + 1] = pos3D.y;
    positions[i * 3 + 2] = pos3D.z;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    const speed = 0.04 + Math.random() * 0.08;

    velocities.push(new THREE.Vector3(
      speed * Math.sin(phi) * Math.cos(theta),
      speed * Math.sin(phi) * Math.sin(theta) + 0.02,
      speed * Math.cos(phi)
    ));
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: flower ? flower.sparkleTexture : null,
    color: 0xffd700,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const burst = new THREE.Points(geom, mat);
  burst.userData = { velocities, life: 1.0 };
  scene.add(burst);
  sparkExplosions.push(burst);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
}

function onPointerMove(e) {
  mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;

  // 3D Tilt Card effect in UI
  const titleCard = document.querySelector('.title-card');
  if (titleCard) {
    const tiltX = (e.clientY / window.innerHeight - 0.5) * -18;
    const tiltY = (e.clientX / window.innerWidth - 0.5) * 22;
    titleCard.style.transform = `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;
  }
}

function updateLoveWhispers(name) {
  const n = (name || 'Sana Özel').trim();
  loveWhispers = [
    `${n} ✨`,
    `${n} için sonsuz zarafetle... 🌸`,
    `Gözlerin gibi ışıl ışıl ✦`,
    `${n}, dünyanın en nadide çiçeği 🌼`,
    `Zarafetin hiç solmasın 💫`,
    `Her mevsim seninle güzel 🍃`,
    `İyi ki varsın ${n} 💖`,
    `Işıltın dünyaya değer ✨`,
    `${n}'e sonsuz sevgiyle... 🌷`
  ];
  whisperIdx = 0;
}

function spawnFloatingWhisper(x, y) {
  if (!loveWhispers.length) updateLoveWhispers(currentName);
  const el = document.createElement('div');
  el.className = 'floating-whisper';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.textContent = loveWhispers[whisperIdx % loveWhispers.length];
  whisperIdx++;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function onPointerDown(e) {
  // If clicking on UI, ignore 3D raycast click
  if (e.target.closest('.dock-container, .quick-tools, .title-card, .modal-overlay, .welcome-overlay')) return;

  // Unproject mouse click to 3D world space
  const raycaster = new THREE.Raycaster();
  const clickMouse = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(clickMouse, camera);

  const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const targetPt = new THREE.Vector3();
  raycaster.ray.intersectPlane(planeZ, targetPt);

  createSparkleBurst(targetPt.length() > 0.1 ? targetPt : new THREE.Vector3(0, 1.2, 0));
  spawnFloatingWhisper(e.clientX, e.clientY);
}

// Camera transition interpolation
function setCameraView(pos, lookTarget) {
  targetCameraPos = pos;
  targetCameraLook = lookTarget;
  isAutoRotating = false;
  document.getElementById('btn-rotate').classList.remove('active');
}

// Update lights and 3D text colors when switching palette
function updateScenePaletteTheme(paletteName) {
  const theme = scenePaletteThemes[paletteName];
  if (!theme) return;

  if (pointLightCore) pointLightCore.color.setHex(theme.coreLight);
  if (orbitLight1) orbitLight1.color.setHex(theme.orbit1);
  if (orbitLight2) orbitLight2.color.setHex(theme.orbit2);

  if (textSystem && textSystem.geometry) {
    const colors = textSystem.geometry.attributes.color;
    for (let i = 0; i < colors.count; i++) {
      const t = i / colors.count;
      const c = theme.textStart.clone().lerp(theme.textEnd, t);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function sanitizeFilename(str) {
  return (str || 'Ozel').replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ\s_-]/g, '').trim().replace(/\s+/g, '-');
}

function updateLetterContent(name) {
  const safeName = (name || 'Sana Özel').trim();
  const titleEl = document.getElementById('letter-title');
  const bodyEl = document.getElementById('letter-body');

  if (titleEl) {
    titleEl.textContent = `${safeName} İçin...`;
  }
  if (bodyEl) {
    bodyEl.innerHTML = `
      "Kasımpatı; sonbaharın en asil, en zarif çiçeğidir.<br><br>
      Tüm doğa kışa hazırlanıp yaprak dökerken, o inadına en muhteşem renkleriyle açar ve etrafına ışık saçar.<br><br>
      Tıpkı senin gibi <strong>${escapeHtml(safeName)}</strong>... Varlığınla dünyayı güzelleştiren, her daim ışıldayan ve zarafetiyle hayran bırakan en nadide çiçeksin.<br><br>
      Bu kasımpatı, senin için sonsuza dek solmadan açsın..."
    `;
  }
}

// Toast notification banner
function showToast(message) {
  const toast = document.getElementById('app-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('visible');
  }, 3200);
}

// Share personalized link
function copyShareLink() {
  const url = new URL(window.location.href);
  url.searchParams.set('isim', currentName || 'Sana Özel');
  const shareUrl = url.toString();

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareUrl).then(() => {
      showToast(`✨ ${currentName || 'Sana Özel'} kasımpatısı linki kopyalandı!`);
    }).catch(() => {
      prompt("Özel kasımpatı linkini kopyalayabilirsiniz:", shareUrl);
    });
  } else {
    prompt("Özel kasımpatı linkini kopyalayabilirsiniz:", shareUrl);
  }
}

// Apply the entered name and personalize flower, 3D text, and atmosphere
function applyCustomName(name, paletteName, playMusic = true) {
  const cleanName = (name || '').trim() || 'Sana Özel';
  currentName = cleanName;
  currentPalette = paletteName || currentPalette || 'rose';

  // Save to localStorage for convenience
  try {
    localStorage.setItem('kasimpati_custom_name', currentName);
  } catch (e) {}

  // Update URL search parameters without page reload
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('isim', currentName);
    window.history.replaceState(null, '', url.toString());
  } catch (e) {}

  // Customize flower botanical parameters & trigger bloom
  if (flower) {
    flower.customizeForName(currentName, currentPalette);
  }

  // Update scene lighting theme
  updateScenePaletteTheme(currentPalette);

  // Generate 3D Celestial Text Constellation
  setup3DTextConstellation(currentName, currentPalette);

  // Update DOM header & document title
  const displayNameEl = document.getElementById('display-name');
  const displaySubEl = document.getElementById('display-subtitle');
  if (displayNameEl) displayNameEl.textContent = currentName.toUpperCase();
  if (displaySubEl) displaySubEl.textContent = `${currentName} İçin Sonsuz Zarafetle Açan 3D Kasımpatı`;
  document.title = `${currentName} • 3D Kasımpatı Deneyimi`;

  // Update personalized Whispers and Romantic Letter
  updateLoveWhispers(currentName);
  updateLetterContent(currentName);

  // Sync dock palette selector
  document.querySelectorAll('.palette-dot').forEach(dot => {
    dot.classList.toggle('active', dot.dataset.palette === currentPalette);
  });

  // Start background procedural audio upon user gesture
  if (playMusic && window.romanticAudio && !window.romanticAudio.isPlaying) {
    window.romanticAudio.toggle();
    const audioBtn = document.getElementById('btn-audio');
    if (audioBtn) {
      audioBtn.classList.add('active');
      audioBtn.innerHTML = '🎵 Melodi: Çalıyor';
    }
  }

  // Celebratory visual bursts
  createSparkleBurst(new THREE.Vector3(0, 1.2, 0));
  spawnFloatingWhisper(window.innerWidth / 2, window.innerHeight * 0.45);
}

// Setup Welcome / Name Entry Modal
function setupWelcomeModal() {
  const welcomeModal = document.getElementById('welcome-modal');
  const nameForm = document.getElementById('name-form');
  const nameInput = document.getElementById('name-input');
  const welcomeClose = document.getElementById('welcome-close');
  const welcomeBadge = document.getElementById('welcome-badge');
  const welcomeTitle = document.getElementById('welcome-title');
  const welcomeSubtitle = document.getElementById('welcome-subtitle');
  const submitBtnText = document.getElementById('btn-submit-text');
  const musicCheck = document.getElementById('welcome-music-check');

  // Check URL Query parameter ?isim=... or ?name=...
  const urlParams = new URLSearchParams(window.location.search);
  const queryName = urlParams.get('isim') || urlParams.get('name') || urlParams.get('i');

  let initialCandidate = '';
  if (queryName && queryName.trim()) {
    initialCandidate = queryName.trim();
    if (welcomeBadge) welcomeBadge.style.display = 'inline-flex';
    if (welcomeTitle) welcomeTitle.textContent = 'Sana Özel Kasımpatı';
    if (welcomeSubtitle) welcomeSubtitle.textContent = `"${escapeHtml(initialCandidate)}" için sonsuz zarafetle açan bir çiçek hazırlandı.`;
    if (submitBtnText) submitBtnText.textContent = `${initialCandidate} İçin Açtır`;
  } else {
    try {
      const stored = localStorage.getItem('kasimpati_custom_name');
      if (stored && stored.trim()) initialCandidate = stored.trim();
    } catch (e) {}
  }

  if (initialCandidate && nameInput) {
    nameInput.value = initialCandidate;
  }

  // Palette choice buttons in modal
  document.querySelectorAll('.palette-choice').forEach(choice => {
    choice.addEventListener('click', () => {
      document.querySelectorAll('.palette-choice').forEach(c => c.classList.remove('active'));
      choice.classList.add('active');
      currentPalette = choice.dataset.palette;
      if (flower) flower.setPalette(currentPalette);
      updateScenePaletteTheme(currentPalette);
    });
  });

  // Submit action
  function handleFormSubmit() {
    const entered = (nameInput.value || '').trim() || 'Sana Özel';
    const activeChoice = document.querySelector('.palette-choice.active');
    const selectedPalette = activeChoice ? activeChoice.dataset.palette : currentPalette;
    const shouldPlayMusic = musicCheck ? musicCheck.checked : true;

    applyCustomName(entered, selectedPalette, shouldPlayMusic);
    closeWelcomeModal();
  }

  nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleFormSubmit();
  });

  // Close button (when editing)
  if (welcomeClose) {
    welcomeClose.addEventListener('click', () => {
      if (currentName) closeWelcomeModal();
    });
  }

  // Click outside to close (only when editing existing flower)
  if (welcomeModal) {
    welcomeModal.addEventListener('click', (e) => {
      if (e.target === welcomeModal && currentName && isModalEditing) {
        closeWelcomeModal();
      }
    });
  }

  // Escape key handler
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isModalEditing && currentName) {
      closeWelcomeModal();
    }
  });
}

function openWelcomeModal(isEditing = false) {
  isModalEditing = isEditing;
  const welcomeModal = document.getElementById('welcome-modal');
  const nameInput = document.getElementById('name-input');
  const welcomeClose = document.getElementById('welcome-close');
  const welcomeTitle = document.getElementById('welcome-title');
  const welcomeSubtitle = document.getElementById('welcome-subtitle');
  const submitBtnText = document.getElementById('btn-submit-text');
  const welcomeBadge = document.getElementById('welcome-badge');

  if (welcomeBadge) welcomeBadge.style.display = 'none';

  if (isEditing) {
    if (welcomeClose) welcomeClose.style.display = 'block';
    if (welcomeTitle) welcomeTitle.textContent = 'İsmi Değiştir';
    if (welcomeSubtitle) welcomeSubtitle.textContent = 'Kimin için yeni bir kasımpatı açtırmak istersiniz?';
    if (submitBtnText) submitBtnText.textContent = 'Kasımpatını Güncelle & Açtır';
  } else {
    if (welcomeClose) welcomeClose.style.display = 'none';
  }

  if (nameInput) {
    if (currentName) nameInput.value = currentName;
    setTimeout(() => {
      nameInput.focus();
      nameInput.select();
    }, 150);
  }

  if (welcomeModal) {
    welcomeModal.classList.remove('closing');
    welcomeModal.classList.add('open');
  }
}

function closeWelcomeModal() {
  const welcomeModal = document.getElementById('welcome-modal');
  if (!welcomeModal) return;

  welcomeModal.classList.add('closing');
  setTimeout(() => {
    welcomeModal.classList.remove('open');
    welcomeModal.classList.remove('closing');
    isModalEditing = false;
  }, 400);
}

function setupUI() {
  // Color Palette Buttons in Dock
  document.querySelectorAll('.palette-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.palette-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      const paletteName = dot.dataset.palette;
      currentPalette = paletteName;
      if (flower) flower.setPalette(paletteName);
      updateScenePaletteTheme(paletteName);
      createSparkleBurst(new THREE.Vector3(0, 1.2, 0));

      // Sync welcome modal selection
      document.querySelectorAll('.palette-choice').forEach(c => {
        c.classList.toggle('active', c.dataset.palette === paletteName);
      });
    });
  });

  // Re-bloom Button
  document.getElementById('btn-bloom').addEventListener('click', () => {
    if (flower) flower.triggerRebloom();
    createSparkleBurst(new THREE.Vector3(0, 0.5, 0));
  });

  // Camera Presets
  document.getElementById('cam-general').addEventListener('click', (e) => {
    updateActiveCamBtn(e.target);
    setCameraView(new THREE.Vector3(0, 1.4, 7.2), new THREE.Vector3(0, 0.4, 0));
  });

  document.getElementById('cam-top').addEventListener('click', (e) => {
    updateActiveCamBtn(e.target);
    setCameraView(new THREE.Vector3(0, 5.8, 0.1), new THREE.Vector3(0, 0.4, 0));
  });

  document.getElementById('cam-profile').addEventListener('click', (e) => {
    updateActiveCamBtn(e.target);
    setCameraView(new THREE.Vector3(2.4, 0.9, 3.2), new THREE.Vector3(0, 0.6, 0));
  });

  // Auto-Rotate Toggle
  const rotateBtn = document.getElementById('btn-rotate');
  rotateBtn.addEventListener('click', () => {
    isAutoRotating = !isAutoRotating;
    rotateBtn.classList.toggle('active', isAutoRotating);
  });

  // Audio Toggle
  const audioBtn = document.getElementById('btn-audio');
  audioBtn.addEventListener('click', () => {
    if (!window.romanticAudio) return;
    const isPlaying = window.romanticAudio.toggle();
    audioBtn.classList.toggle('active', isPlaying);
    audioBtn.innerHTML = isPlaying ? '🎵 Melodi: Çalıyor' : '🔇 Melodi: Kapalı';
  });

  // Romantic Note Modal
  const noteBtn = document.getElementById('btn-note');
  const modal = document.getElementById('note-modal');
  const modalClose = document.getElementById('modal-close');

  noteBtn.addEventListener('click', () => {
    modal.classList.add('open');
  });

  modalClose.addEventListener('click', () => {
    modal.classList.remove('open');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  // Letter action share button
  const letterShareBtn = document.getElementById('btn-letter-share');
  if (letterShareBtn) {
    letterShareBtn.addEventListener('click', () => {
      copyShareLink();
    });
  }

  // Edit Name Button in Quick Tools
  const editNameBtn = document.getElementById('btn-edit-name');
  if (editNameBtn) {
    editNameBtn.addEventListener('click', () => {
      openWelcomeModal(true);
    });
  }

  // Header Title Card click triggers name editor or sparkle
  const titleCard = document.getElementById('title-card-btn');
  if (titleCard) {
    titleCard.addEventListener('click', () => {
      openWelcomeModal(true);
      createSparkleBurst(new THREE.Vector3(0, 2.8, 0));
    });
  }

  // Share Link Button in Quick Tools
  const shareBtn = document.getElementById('btn-share');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      copyShareLink();
    });
  }

  // Fullscreen Toggle Button
  const fsBtn = document.getElementById('btn-fullscreen');
  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }

  // Screenshot Capture Button
  document.getElementById('btn-screenshot').addEventListener('click', () => {
    renderScene();
    const dataURL = renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${sanitizeFilename(currentName)}-Kasimpati-3D.png`;
    link.href = dataURL;
    link.click();
    showToast(`📸 ${currentName || 'Kasımpatı'} fotoğrafı indirildi!`);
  });
}

function updateActiveCamBtn(activeBtn) {
  document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
  if (activeBtn) activeBtn.classList.add('active');
}

function renderScene() {
  if (composer) {
    try {
      composer.render();
      return;
    } catch (e) {
      console.warn("Composer render fallback:", e);
    }
  }
  renderer.render(scene, camera);
}

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const elapsedTime = clock.getElapsedTime();

  // Smooth mouse lerping
  mouse.x += (mouse.targetX - mouse.x) * 0.05;
  mouse.y += (mouse.targetY - mouse.y) * 0.05;

  // Update Flower Model & Physics
  if (flower) flower.update(delta);

  // Orbiting Lights animation
  if (orbitLight1) {
    orbitLight1.position.set(
      Math.sin(elapsedTime * 0.9) * 2.8,
      1.0 + Math.cos(elapsedTime * 1.3) * 0.8,
      Math.cos(elapsedTime * 0.9) * 2.8
    );
  }
  if (orbitLight2) {
    orbitLight2.position.set(
      Math.cos(elapsedTime * 0.7) * 3.2,
      0.5 + Math.sin(elapsedTime * 1.1) * 0.9,
      Math.sin(elapsedTime * 0.7) * 3.2
    );
  }

  // Update 3D Text Constellation Breathing
  if (textSystem && textSystem.geometry) {
    const pos = textSystem.geometry.attributes.position;
    const base = textSystem.userData.basePositions;
    const phases = textSystem.userData.phases;

    if (base && phases) {
      for (let i = 0; i < phases.length; i++) {
        const idx = i * 3;
        const phase = phases[i];
        // Subtle organic harmonic floating
        pos.setX(idx, base[idx] + Math.sin(elapsedTime * 2.0 + phase) * 0.025);
        pos.setY(idx, base[idx + 1] + Math.cos(elapsedTime * 1.7 + phase) * 0.03);
      }
      pos.needsUpdate = true;
    }
  }

  // Update Ambient Floating Stardust Swarm
  if (stardustSystem) {
    const pos = stardustSystem.geometry.attributes.position;
    const uData = stardustSystem.userData;

    for (let i = 0; i < uData.length; i++) {
      const u = uData[i];
      let y = pos.getY(i) + u.speedY;
      if (y > 4.5) y = -4.5; // Loop elevation
      pos.setY(i, y);

      u.angle += delta * u.spiralSpeed * 0.15;
      pos.setX(i, u.radius * Math.cos(u.angle));
      pos.setZ(i, u.radius * Math.sin(u.angle));
    }
    pos.needsUpdate = true;
  }

  // Update Sparkle Bursts
  for (let b = sparkExplosions.length - 1; b >= 0; b--) {
    const burst = sparkExplosions[b];
    const pos = burst.geometry.attributes.position;
    const vels = burst.userData.velocities;

    burst.userData.life -= delta * 1.2;
    burst.material.opacity = Math.max(0, burst.userData.life);

    for (let i = 0; i < vels.length; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) + vels[i].x,
        pos.getY(i) + vels[i].y,
        pos.getZ(i) + vels[i].z
      );
      vels[i].y -= delta * 0.03; // gravity
    }
    pos.needsUpdate = true;

    if (burst.userData.life <= 0) {
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      sparkExplosions.splice(b, 1);
    }
  }

  // Smooth Camera transition interpolation
  if (targetCameraPos) {
    camera.position.lerp(targetCameraPos, 0.045);
    controls.target.lerp(targetCameraLook, 0.045);
    if (camera.position.distanceTo(targetCameraPos) < 0.05) {
      targetCameraPos = null;
      targetCameraLook = null;
    }
  } else if (isAutoRotating) {
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
  } else {
    controls.autoRotate = false;
  }

  controls.update();

  // Render
  renderScene();
}

window.addEventListener('DOMContentLoaded', init);
