// Kasımpatı (Chrysanthemum) 3D Botanical Modeling & Animation Engine

class KasimPatiFlower {
  constructor(scene) {
    this.scene = scene;
    this.flowerGroup = new THREE.Group();
    this.scene.add(this.flowerGroup);

    this.petals = [];
    this.leaves = [];
    this.fallingPetals = [];
    this.dewDrops = [];

    this.bloomProgress = 0; // 0: bud, 1: full bloom
    this.targetBloom = 1.0;
    this.bloomSpeed = 0.5;

    this.windIntensity = 1.0;
    this.time = 0;

    // Color Palettes
    this.palettes = {
      purple: {
        name: 'Asil Mor',
        base: new THREE.Color('#380635'),
        mid: new THREE.Color('#b5179e'),
        tip: new THREE.Color('#f7aef8'),
        core: new THREE.Color('#ffd166'),
        stem: new THREE.Color('#2d6a4f'),
        leaf: new THREE.Color('#1b4332')
      },
      rose: {
        name: 'Gül Pembesi',
        base: new THREE.Color('#4c0519'),
        mid: new THREE.Color('#f72585'),
        tip: new THREE.Color('#ffd6e0'),
        core: new THREE.Color('#ffe169'),
        stem: new THREE.Color('#2d6a4f'),
        leaf: new THREE.Color('#1b4332')
      },
      gold: {
        name: 'Sonbahar Altını',
        base: new THREE.Color('#582f0e'),
        mid: new THREE.Color('#f77f00'),
        tip: new THREE.Color('#ffe49e'),
        core: new THREE.Color('#d62828'),
        stem: new THREE.Color('#386641'),
        leaf: new THREE.Color('#244a2c')
      },
      white: {
        name: 'İnci Beyazı',
        base: new THREE.Color('#1b3a2b'),
        mid: new THREE.Color('#e0fbfc'),
        tip: new THREE.Color('#ffffff'),
        core: new THREE.Color('#a7c957'),
        stem: new THREE.Color('#2d6a4f'),
        leaf: new THREE.Color('#1b4332')
      },
      neon: {
        name: 'Gece Parıltısı',
        base: new THREE.Color('#03071e'),
        mid: new THREE.Color('#00f5d4'),
        tip: new THREE.Color('#caf0f8'),
        core: new THREE.Color('#7b2cbf'),
        stem: new THREE.Color('#0f4c5c'),
        leaf: new THREE.Color('#0a2e36')
      }
    };

    this.currentPalette = 'rose';
    this.currentColorLerp = 1.0;
    this.sourcePalette = null;
    this.targetPaletteObj = this.palettes.rose;

    this.initTextures();
    this.buildFlower();
    this.buildStem();
    this.buildLeaves();
    this.buildCalyx();
    this.buildCenterCore();
    this.buildDewDrops();
    this.buildVase();
    this.buildFallingPetals();
  }

  // Generate procedural vein texture for petals
  initTextures() {
    // Petal texture
    const petalCanvas = document.createElement('canvas');
    petalCanvas.width = 256;
    petalCanvas.height = 512;
    const pctx = petalCanvas.getContext('2d');

    // Base subtle gradient
    const grad = pctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(255,255,255,0.7)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,1.0)');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, 256, 512);

    // Fine delicate longitudinal striations (veins)
    pctx.lineWidth = 1;
    for (let x = 10; x < 246; x += 6) {
      pctx.strokeStyle = `rgba(255,255,255,${0.08 + Math.random() * 0.12})`;
      pctx.beginPath();
      pctx.moveTo(x, 0);
      pctx.bezierCurveTo(
        x + (Math.random() - 0.5) * 8, 170,
        x + (Math.random() - 0.5) * 8, 340,
        x, 512
      );
      pctx.stroke();
    }
    this.petalTexture = new THREE.CanvasTexture(petalCanvas);

    // Sparkle texture for particles
    const sparkleCanvas = document.createElement('canvas');
    sparkleCanvas.width = 128;
    sparkleCanvas.height = 128;
    const sctx = sparkleCanvas.getContext('2d');
    const sgrad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    sgrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    sgrad.addColorStop(0.2, 'rgba(255, 215, 240, 0.8)');
    sgrad.addColorStop(0.5, 'rgba(255, 120, 190, 0.3)');
    sgrad.addColorStop(1, 'rgba(255, 120, 190, 0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 128, 128);

    // Cross glint
    sctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(64, 20); sctx.lineTo(64, 108);
    sctx.moveTo(20, 64); sctx.lineTo(108, 64);
    sctx.stroke();

    this.sparkleTexture = new THREE.CanvasTexture(sparkleCanvas);
  }

  // Parametric petal geometry with spoon-cupping and longitudinal curl
  createPetalGeometry(length, maxWidth, curlZ, cupDepth) {
    const geom = new THREE.BufferGeometry();
    const widthSegs = 6;
    const lenSegs = 14;

    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    for (let j = 0; j <= lenSegs; j++) {
      const v = j / lenSegs; // 0 (base) to 1 (tip)

      // Width profile: slender base -> maximum width at v=0.5 -> tapering tip
      const wFactor = Math.sin(Math.pow(v, 0.68) * Math.PI) * (1.0 - 0.15 * v);
      const currentWidth = maxWidth * wFactor;

      // Longitudinal curve (arch along length)
      const zPos = v * length;
      // Arch curve: inner petals curve up/in, outer petals curl down/out
      const yArch = Math.pow(v, 1.7) * curlZ;

      for (let i = 0; i <= widthSegs; i++) {
        const u = i / widthSegs;
        const normU = (u - 0.5) * 2; // -1 to 1

        // Cross-sectional spoon cupping (trough shape)
        const yCup = (1.0 - normU * normU) * cupDepth * Math.sin(v * Math.PI * 0.95);

        const xPos = normU * (currentWidth * 0.5);
        const yPos = yArch + yCup;

        positions.push(xPos, yPos, zPos);
        uvs.push(u, v);
        // Default white vertex colors (will be dynamically tinted)
        colors.push(1, 1, 1);
      }
    }

    for (let j = 0; j < lenSegs; j++) {
      for (let i = 0; i < widthSegs; i++) {
        const a = j * (widthSegs + 1) + i;
        const b = (j + 1) * (widthSegs + 1) + i;
        const c = (j + 1) * (widthSegs + 1) + (i + 1);
        const d = j * (widthSegs + 1) + (i + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    return geom;
  }

  // Build 420 petals arranged in Fibonacci Phyllotaxis
  buildFlower() {
    this.petalGroup = new THREE.Group();
    this.flowerGroup.add(this.petalGroup);

    const numPetals = 430;
    const goldenAngle = 137.507764 * (Math.PI / 180);

    // Pre-create 8 distinct petal geometries for maximum variety and performance
    this.geometries = [];
    for (let g = 0; g < 8; g++) {
      const gProgress = g / 7;
      const len = 0.55 + gProgress * 2.85; // 0.55 to 3.4
      const width = 0.14 + gProgress * 0.28; // 0.14 to 0.42
      // Inner petals curve up/inwards (+), outer petals curve outward/downward (-)
      const curl = (1.0 - gProgress * 1.5) * 0.65;
      const cup = 0.08 + (1 - gProgress * 0.3) * 0.14;
      this.geometries.push(this.createPetalGeometry(len, width, curl, cup));
    }

    // Shared material with rich satin sheen and vertex color blend
    this.petalMaterial = new THREE.MeshStandardMaterial({
      map: this.petalTexture,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
      vertexColors: true,
      shadowSide: THREE.DoubleSide
    });

    const pal = this.palettes[this.currentPalette];

    for (let i = 0; i < numPetals; i++) {
      const t = i / (numPetals - 1); // 0 (center) to 1 (outer rim)
      const theta = i * goldenAngle;

      // Select geometry based on progress
      const geomIdx = Math.min(7, Math.floor(t * 8));
      const geom = this.geometries[geomIdx].clone();

      // Vertex color gradient from base to tip
      const colors = geom.attributes.color;
      const uvs = geom.attributes.uv;

      // Color variation across radial progress
      const petalBaseColor = pal.base.clone().lerp(pal.mid, t * 0.4);
      const petalTipColor = pal.mid.clone().lerp(pal.tip, t * 0.85);

      for (let v = 0; v < colors.count; v++) {
        const vCoord = uvs.getY(v); // 0 at base, 1 at tip
        const finalColor = petalBaseColor.clone().lerp(petalTipColor, Math.pow(vCoord, 1.2));
        colors.setXYZ(v, finalColor.r, finalColor.g, finalColor.b);
      }
      colors.needsUpdate = true;

      const petal = new THREE.Mesh(geom, this.petalMaterial);
      petal.castShadow = true;
      petal.receiveShadow = true;

      // Full Bloom Target Configuration
      const bloomRadius = 0.12 + Math.pow(t, 0.72) * 2.3;
      const bloomY = 0.5 * (1.0 - Math.pow(t, 1.35)) - 0.25 * t;

      // Petal Tilt Angle (from vertical)
      // Center (t=0): ~16 deg (almost upright)
      // Mid (t=0.5): ~55 deg
      // Outer (t=1.0): ~102 deg (arching gently downward)
      const bloomTilt = 0.25 + Math.pow(t, 0.85) * 1.55;

      // Closed Bud Configuration
      const budRadius = 0.08 + t * 0.28;
      const budY = 0.1 + (1.0 - t) * 0.4;
      const budTilt = 0.12 + t * 0.22; // tightly closed upright

      petal.userData = {
        index: i,
        t: t,
        theta: theta,
        bloomRadius: bloomRadius,
        bloomY: bloomY,
        bloomTilt: bloomTilt,
        budRadius: budRadius,
        budY: budY,
        budTilt: budTilt,
        delay: Math.pow(1.0 - t, 0.7) * 0.75, // blooms from outside-in or inside-out
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 1.5 + Math.random() * 2.0,
        flutterAmp: 0.02 + t * 0.06
      };

      this.petals.push(petal);
      this.petalGroup.add(petal);
    }

    this.updatePetalTransforms(0); // initialize at closed/bud or initial bloom
  }

  // Position & orient each petal based on current bloom factor (0..1)
  updatePetalTransforms(bloom) {
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      const u = p.userData;

      // Individual petal bloom progress with progressive timing curve
      const localBloom = THREE.MathUtils.clamp((bloom - u.delay) / (1.0 - u.delay + 0.001), 0, 1);
      // Smooth cubic ease out
      const easedBloom = 1 - Math.pow(1 - localBloom, 3);

      const r = THREE.MathUtils.lerp(u.budRadius, u.bloomRadius, easedBloom);
      const y = THREE.MathUtils.lerp(u.budY, u.bloomY, easedBloom);
      const tilt = THREE.MathUtils.lerp(u.budTilt, u.bloomTilt, easedBloom);

      // Base Position on receptacle
      const x = r * Math.sin(u.theta);
      const z = r * Math.cos(u.theta);
      p.position.set(x, y, z);

      // Direction vector for petal length
      // Flutter breeze effect
      const flutter = Math.sin(this.time * u.flutterSpeed + u.flutterPhase) * u.flutterAmp * this.windIntensity;
      const currentTilt = tilt + flutter;

      const dx = Math.sin(currentTilt) * Math.sin(u.theta);
      const dz = Math.sin(currentTilt) * Math.cos(u.theta);
      const dy = Math.cos(currentTilt);

      // Orient petal so local +Z points along (dx, dy, dz)
      p.lookAt(x + dx, y + dy, z + dz);
      // Slight natural twist around longitudinal axis
      p.rotateZ(flutter * 0.5);
    }
  }

  // Botanical disc core (central florets cluster)
  buildCenterCore() {
    const coreGeom = new THREE.CylinderGeometry(0.35, 0.1, 0.35, 32);
    const coreMat = new THREE.MeshStandardMaterial({
      color: this.palettes[this.currentPalette].core,
      roughness: 0.6,
      metalness: 0.1
    });
    this.coreMesh = new THREE.Mesh(coreGeom, coreMat);
    this.coreMesh.position.y = 0.35;
    this.flowerGroup.add(this.coreMesh);

    // Add tiny golden sparkle beads in the center
    const beadGeom = new THREE.SphereGeometry(0.035, 8, 8);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x664400,
      emissiveIntensity: 0.4
    });

    const beadGroup = new THREE.Group();
    for (let b = 0; b < 65; b++) {
      const br = Math.sqrt(b / 64) * 0.32;
      const btheta = b * 2.39996;
      const bx = br * Math.cos(btheta);
      const bz = br * Math.sin(btheta);
      const by = 0.52 - (br * br) * 0.35;

      const bead = new THREE.Mesh(beadGeom, beadMat);
      bead.position.set(bx, by, bz);
      beadGroup.add(bead);
    }
    this.flowerGroup.add(beadGroup);
  }

  // Sparkling dew droplets on selective petals
  buildDewDrops() {
    this.dewDropGroup = new THREE.Group();
    this.flowerGroup.add(this.dewDropGroup);

    const dropGeom = new THREE.SphereGeometry(0.045, 12, 12);
    // Scale slightly to make droplet flattened on surface
    dropGeom.scale(1, 0.6, 1.2);

    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.95,
      ior: 1.33, // water refractive index
      transparent: true,
      opacity: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    });

    // Place on 24 random petals across mid and outer layers
    for (let d = 0; d < 24; d++) {
      const pIdx = Math.floor(120 + Math.random() * 260);
      const parentPetal = this.petals[pIdx];

      const drop = new THREE.Mesh(dropGeom, dropMat);
      // Place halfway up the petal along its length
      drop.position.set(
        (Math.random() - 0.5) * 0.1,
        0.02,
        0.8 + Math.random() * 0.8
      );
      drop.rotation.y = (Math.random() - 0.5) * 0.4;

      parentPetal.add(drop);
      this.dewDrops.push(drop);
    }
  }

  // Elegant Luxury Glass Vase at the base of the flower stem
  buildVase() {
    this.vaseGroup = new THREE.Group();
    this.scene.add(this.vaseGroup);
    this.vaseGroup.position.set(0, -5.2, 0);

    // Fluted glass vase points (lathe profile)
    const points = [];
    points.push(new THREE.Vector2(0.0, 0.0));
    points.push(new THREE.Vector2(1.1, 0.0));
    points.push(new THREE.Vector2(1.15, 0.15));
    points.push(new THREE.Vector2(0.85, 0.8));
    points.push(new THREE.Vector2(0.65, 1.6));
    points.push(new THREE.Vector2(0.55, 2.3));
    points.push(new THREE.Vector2(0.75, 3.1));
    points.push(new THREE.Vector2(0.9, 3.4));
    points.push(new THREE.Vector2(0.82, 3.4)); // rim lip
    points.push(new THREE.Vector2(0.68, 3.0));
    points.push(new THREE.Vector2(0.48, 2.2));
    points.push(new THREE.Vector2(0.58, 1.5));
    points.push(new THREE.Vector2(0.78, 0.7));
    points.push(new THREE.Vector2(0.85, 0.2));
    points.push(new THREE.Vector2(0.0, 0.2));

    const vaseGeom = new THREE.LatheGeometry(points, 48);
    const vaseMat = new THREE.MeshPhysicalMaterial({
      color: 0x90caf9,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.9,
      ior: 1.5,
      transparent: true,
      opacity: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    });

    this.vaseMesh = new THREE.Mesh(vaseGeom, vaseMat);
    this.vaseMesh.receiveShadow = true;
    this.vaseGroup.add(this.vaseMesh);

    // Water level inside vase
    const waterGeom = new THREE.CylinderGeometry(0.58, 0.8, 1.8, 32);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x48cae4,
      roughness: 0.05,
      metalness: 0.05,
      transmission: 0.85,
      transparent: true,
      opacity: 0.45
    });
    const waterMesh = new THREE.Mesh(waterGeom, waterMat);
    waterMesh.position.y = 1.1;
    this.vaseGroup.add(waterMesh);

    // Golden decorative ring on vase base
    const ringGeom = new THREE.TorusGeometry(1.12, 0.035, 16, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.85,
      roughness: 0.25
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.1;
    this.vaseGroup.add(ringMesh);

    // Soft reflective pedestal under the vase
    const pedestalGeom = new THREE.CylinderGeometry(2.2, 2.4, 0.15, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x140d22,
      roughness: 0.3,
      metalness: 0.7
    });
    const pedestal = new THREE.Mesh(pedestalGeom, pedestalMat);
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = true;
    this.vaseGroup.add(pedestal);
  }

  // Calyx & Sepals (green protective bracts hugging flower base)
  buildCalyx() {
    this.calyxGroup = new THREE.Group();
    this.flowerGroup.add(this.calyxGroup);

    const sepalGeom = this.createPetalGeometry(1.2, 0.25, -0.2, 0.06);
    this.sepalMat = new THREE.MeshStandardMaterial({
      color: this.palettes[this.currentPalette].stem,
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    for (let s = 0; s < 24; s++) {
      const angle = (s / 24) * Math.PI * 2;
      const sepal = new THREE.Mesh(sepalGeom, this.sepalMat);
      const r = 0.32;
      const y = -0.3;
      sepal.position.set(r * Math.sin(angle), y, r * Math.cos(angle));

      const tilt = 1.95; // arching upward & outward to cup the bloom
      const dx = Math.sin(tilt) * Math.sin(angle);
      const dz = Math.sin(tilt) * Math.cos(angle);
      const dy = Math.cos(tilt);

      sepal.lookAt(sepal.position.x + dx, sepal.position.y + dy, sepal.position.z + dz);
      this.calyxGroup.add(sepal);
    }
  }

  // Gracefully curved organic stem
  buildStem() {
    this.stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.15, 0),
      new THREE.Vector3(0.04, -1.2, 0.05),
      new THREE.Vector3(-0.06, -2.4, -0.04),
      new THREE.Vector3(0.05, -3.8, 0.02),
      new THREE.Vector3(-0.02, -5.4, -0.01)
    ]);

    const stemGeom = new THREE.TubeGeometry(this.stemCurve, 64, 0.075, 12, false);
    this.stemMat = new THREE.MeshStandardMaterial({
      color: this.palettes[this.currentPalette].stem,
      roughness: 0.45,
      metalness: 0.05
    });
    this.stemMesh = new THREE.Mesh(stemGeom, this.stemMat);
    this.stemMesh.castShadow = true;
    this.stemMesh.receiveShadow = true;
    this.flowerGroup.add(this.stemMesh);
  }

  // Distinctive lobed chrysanthemum leaves
  buildLeaves() {
    this.leafGroup = new THREE.Group();
    this.flowerGroup.add(this.leafGroup);

    // Create 2D lobed leaf shape
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    // Left side lobes
    shape.bezierCurveTo(0.12, 0.2, 0.35, 0.4, 0.42, 0.65);
    shape.bezierCurveTo(0.3, 0.75, 0.2, 0.72, 0.45, 1.1);
    shape.bezierCurveTo(0.32, 1.25, 0.18, 1.2, 0.35, 1.6);
    shape.bezierCurveTo(0.2, 1.75, 0.08, 1.85, 0, 2.1); // Tip
    // Right side lobes
    shape.bezierCurveTo(-0.08, 1.85, -0.2, 1.75, -0.35, 1.6);
    shape.bezierCurveTo(-0.18, 1.2, -0.32, 1.25, -0.45, 1.1);
    shape.bezierCurveTo(-0.2, 0.72, -0.3, 0.75, -0.42, 0.65);
    shape.bezierCurveTo(-0.35, 0.4, -0.12, 0.2, 0, 0);

    const leafGeom = new THREE.ShapeGeometry(shape, 12);
    // Bend leaf slightly along spine
    const pos = leafGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      // Spoon bend
      const lz = -Math.pow(ly / 2.1, 1.6) * 0.35 - (lx * lx) * 0.4;
      pos.setZ(i, lz);
    }
    leafGeom.computeVertexNormals();

    this.leafMat = new THREE.MeshStandardMaterial({
      color: this.palettes[this.currentPalette].leaf,
      roughness: 0.4,
      metalness: 0.08,
      side: THREE.DoubleSide
    });

    const leafConfigs = [
      { tStem: 0.25, angle: 0.2, scale: 0.9, tilt: 1.1 },
      { tStem: 0.45, angle: 2.3, scale: 1.1, tilt: 1.25 },
      { tStem: 0.65, angle: 4.4, scale: 1.0, tilt: 1.15 },
      { tStem: 0.85, angle: 1.1, scale: 0.8, tilt: 1.05 }
    ];

    leafConfigs.forEach((cfg, idx) => {
      const pt = this.stemCurve.getPointAt(cfg.tStem);
      const leafMesh = new THREE.Mesh(leafGeom, this.leafMat);

      leafMesh.scale.set(cfg.scale, cfg.scale, cfg.scale);
      leafMesh.position.copy(pt);
      leafMesh.rotation.y = cfg.angle;
      leafMesh.rotation.x = cfg.tilt;
      leafMesh.rotation.z = (Math.random() - 0.5) * 0.3;

      leafMesh.userData = {
        baseRotX: leafMesh.rotation.x,
        baseRotZ: leafMesh.rotation.z,
        phase: idx * 1.5
      };

      this.leaves.push(leafMesh);
      this.leafGroup.add(leafMesh);
    });
  }

  // Floating ambient petals drifting in the breeze
  buildFallingPetals() {
    this.fallingGroup = new THREE.Group();
    this.scene.add(this.fallingGroup);

    const petalGeom = this.createPetalGeometry(0.8, 0.28, 0.15, 0.08);

    for (let f = 0; f < 35; f++) {
      const mesh = new THREE.Mesh(petalGeom, this.petalMaterial);
      mesh.scale.set(0.6, 0.6, 0.6);
      this.resetFallingPetal(mesh);
      mesh.position.y = (Math.random() - 0.5) * 10;
      this.fallingPetals.push(mesh);
      this.fallingGroup.add(mesh);
    }
  }

  resetFallingPetal(p) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.5 + Math.random() * 4.5;
    p.position.set(dist * Math.cos(angle), 5.5 + Math.random() * 3.0, dist * Math.sin(angle));
    p.rotation.set(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);

    p.userData = {
      fallSpeed: 0.015 + Math.random() * 0.02,
      swaySpeed: 1.2 + Math.random() * 1.8,
      swayRadius: 0.02 + Math.random() * 0.03,
      rotSpeedX: (Math.random() - 0.5) * 0.03,
      rotSpeedY: (Math.random() - 0.5) * 0.03,
      phase: Math.random() * Math.PI * 2
    };
  }

  // Switch Color Theme smoothly
  setPalette(name) {
    if (!this.palettes[name] || name === this.currentPalette) return;

    this.sourcePalette = this.palettes[this.currentPalette];
    this.targetPaletteObj = this.palettes[name];
    this.currentPalette = name;
    this.currentColorLerp = 0;
  }

  // Set palette immediately without lerp (used on initial build or quick switch)
  setImmediatePalette(name) {
    if (!this.palettes[name]) return;
    this.currentPalette = name;
    const pal = this.palettes[name];
    this.sourcePalette = pal;
    this.targetPaletteObj = pal;
    this.currentColorLerp = 1.0;

    for (let i = 0; i < this.petals.length; i++) {
      const petal = this.petals[i];
      const t = petal.userData.t;
      const geom = petal.geometry;
      const colors = geom.attributes.color;
      const uvs = geom.attributes.uv;

      const pBase = pal.base.clone().lerp(pal.mid, t * 0.4);
      const pTip = pal.mid.clone().lerp(pal.tip, t * 0.85);

      for (let v = 0; v < colors.count; v++) {
        const vCoord = uvs.getY(v);
        const finalCol = pBase.clone().lerp(pTip, Math.pow(vCoord, 1.2));
        colors.setXYZ(v, finalCol.r, finalCol.g, finalCol.b);
      }
      colors.needsUpdate = true;
    }

    if (this.coreMesh) this.coreMesh.material.color.copy(pal.core);
    if (this.stemMat) this.stemMat.color.copy(pal.stem);
    if (this.sepalMat) this.sepalMat.color.copy(pal.stem);
    if (this.leafMat) this.leafMat.color.copy(pal.leaf);
  }

  // Generate unique flower characteristics tailored to the specific name
  customizeForName(name, preferredPalette) {
    let hash = 0;
    const clean = (name || '').trim();
    for (let i = 0; i < clean.length; i++) {
      hash = (hash << 5) - hash + clean.charCodeAt(i);
      hash |= 0;
    }
    const seed = Math.abs(hash);

    const palKeys = ['rose', 'purple', 'gold', 'white', 'neon'];
    const selectedPal = preferredPalette && this.palettes[preferredPalette]
      ? preferredPalette
      : palKeys[seed % palKeys.length];

    this.setPalette(selectedPal);

    // Subtle botanical variations tuned to this name's energy
    this.windIntensity = 0.85 + (seed % 5) * 0.08;
    this.bloomSpeed = 0.45 + (seed % 4) * 0.05;

    this.triggerRebloom();
    return { palette: selectedPal, seed };
  }

  triggerRebloom() {
    this.bloomProgress = 0;
    this.targetBloom = 1.0;
  }

  update(delta) {
    this.time += delta;

    // Smooth Bloom Animation
    if (this.bloomProgress < this.targetBloom) {
      this.bloomProgress += delta * this.bloomSpeed;
      if (this.bloomProgress > this.targetBloom) this.bloomProgress = this.targetBloom;
      this.updatePetalTransforms(this.bloomProgress);
    }

    // Dynamic Wind & Fluttering
    const flowerSwayX = Math.sin(this.time * 0.8) * 0.035 * this.windIntensity;
    const flowerSwayZ = Math.cos(this.time * 0.6) * 0.035 * this.windIntensity;
    this.flowerGroup.rotation.x = flowerSwayX;
    this.flowerGroup.rotation.z = flowerSwayZ;

    // If fully bloomed, continue subtle flutter updates
    if (this.bloomProgress >= this.targetBloom) {
      this.updatePetalTransforms(1.0);
    }

    // Leaves gentle wind sway
    this.leaves.forEach(leaf => {
      const u = leaf.userData;
      leaf.rotation.x = u.baseRotX + Math.sin(this.time * 1.5 + u.phase) * 0.08 * this.windIntensity;
      leaf.rotation.z = u.baseRotZ + Math.cos(this.time * 1.2 + u.phase) * 0.05 * this.windIntensity;
    });

    // Falling Petals simulation
    this.fallingPetals.forEach(p => {
      const u = p.userData;
      p.position.y -= u.fallSpeed * (1 + this.windIntensity * 0.5);
      p.position.x += Math.sin(this.time * u.swaySpeed + u.phase) * u.swayRadius;
      p.position.z += Math.cos(this.time * u.swaySpeed + u.phase) * u.swayRadius;

      p.rotation.x += u.rotSpeedX;
      p.rotation.y += u.rotSpeedY;

      if (p.position.y < -5.5) {
        this.resetFallingPetal(p);
      }
    });

    // Color Theme Smooth Transition
    if (this.currentColorLerp < 1.0 && this.sourcePalette) {
      this.currentColorLerp += delta * 1.8;
      if (this.currentColorLerp > 1.0) this.currentColorLerp = 1.0;

      const alpha = this.currentColorLerp;
      const curBase = this.sourcePalette.base.clone().lerp(this.targetPaletteObj.base, alpha);
      const curMid = this.sourcePalette.mid.clone().lerp(this.targetPaletteObj.mid, alpha);
      const curTip = this.sourcePalette.tip.clone().lerp(this.targetPaletteObj.tip, alpha);
      const curCore = this.sourcePalette.core.clone().lerp(this.targetPaletteObj.core, alpha);
      const curStem = this.sourcePalette.stem.clone().lerp(this.targetPaletteObj.stem, alpha);
      const curLeaf = this.sourcePalette.leaf.clone().lerp(this.targetPaletteObj.leaf, alpha);

      // Update petal vertex colors
      for (let i = 0; i < this.petals.length; i++) {
        const petal = this.petals[i];
        const t = petal.userData.t;
        const geom = petal.geometry;
        const colors = geom.attributes.color;
        const uvs = geom.attributes.uv;

        const pBase = curBase.clone().lerp(curMid, t * 0.4);
        const pTip = curMid.clone().lerp(curTip, t * 0.85);

        for (let v = 0; v < colors.count; v++) {
          const vCoord = uvs.getY(v);
          const finalCol = pBase.clone().lerp(pTip, Math.pow(vCoord, 1.2));
          colors.setXYZ(v, finalCol.r, finalCol.g, finalCol.b);
        }
        colors.needsUpdate = true;
      }

      this.coreMesh.material.color.copy(curCore);
      this.stemMat.color.copy(curStem);
      this.sepalMat.color.copy(curStem);
      this.leafMat.color.copy(curLeaf);
    }
  }
}

window.KasimPatiFlower = KasimPatiFlower;

