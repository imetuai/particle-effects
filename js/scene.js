import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * Curated Festive Color Palettes
 */
export const THEMES = {
  classic: {
    name: '经典金绿',
    treePrimary: [0x14d67c, 0x2df297, 0x0ea866],
    treeGold: [0xffd86b, 0xfff1b8, 0xffae34],
    ornaments: [0xff3864, 0xffd166, 0x56cfe1, 0xff6b6b],
    auroraA: new THREE.Color(0x12e2a3),
    auroraB: new THREE.Color(0x3a6bff),
    starColor: 0xffe484,
    ringColor: 0xffd479,
  },
  aurora: {
    name: '冰雪极光',
    treePrimary: [0x4de8ff, 0x70c1ff, 0x89f7fe],
    treeGold: [0xe0fbff, 0xb8c0ff, 0x7bf1a8],
    ornaments: [0xffffff, 0x9d7bff, 0x48bfe3, 0x80ffdb],
    auroraA: new THREE.Color(0x48f5ff),
    auroraB: new THREE.Color(0x7b4dff),
    starColor: 0xc8f7ff,
    ringColor: 0x6df2ff,
  },
  rosegold: {
    name: '浪漫粉金',
    treePrimary: [0xff85b3, 0xffb3c6, 0xffccd5],
    treeGold: [0xffe0b5, 0xffd4a3, 0xfff5e4],
    ornaments: [0xff4d8d, 0xffe5b4, 0xffffff, 0xffa6c9],
    auroraA: new THREE.Color(0xff7eb3),
    auroraB: new THREE.Color(0xffb86c),
    starColor: 0xffe6cc,
    ringColor: 0xffa6c9,
  },
  cyber: {
    name: '赛博霓虹',
    treePrimary: [0x00f5d4, 0x00bbf9, 0x9b5de5],
    treeGold: [0xfee440, 0xf15bb5, 0x00f5d4],
    ornaments: [0xff007f, 0xffe600, 0x00f5d4, 0x8338ec],
    auroraA: new THREE.Color(0xff007f),
    auroraB: new THREE.Color(0x00f5d4),
    starColor: 0xfff05a,
    ringColor: 0xf15bb5,
  },
};

export const THEME_KEYS = Object.keys(THEMES);

/**
 * Procedural soft glowing particle texture
 */
function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, inner);
  g.addColorStop(0.25, mid);
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 6-point delicate snowflake sprite texture
 */
function createSnowflakeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);

  // Soft outer glow
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.48);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.35, 'rgba(210, 240, 255, 0.45)');
  g.addColorStop(1, 'rgba(180, 225, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Crisp crystal branches
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -18);
    ctx.lineTo(-9, -27);
    ctx.moveTo(0, -18);
    ctx.lineTo(9, -27);
    ctx.moveTo(0, -29);
    ctx.lineTo(-6, -35);
    ctx.moveTo(0, -29);
    ctx.lineTo(6, -35);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural floating code glyph sprite texture
 */
function createGlyphTexture(text, color = '#ffd875') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.font = '600 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, size / 2, size / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class ChristmasTreeScene {
  constructor(container) {
    this.container = container;
    this.width = container.clientWidth || window.innerWidth;
    this.height = container.clientHeight || window.innerHeight;

    // Interactive state
    this.themeKey = 'classic';
    this.explosionTarget = 0; // 0 = lush tree, 1 = galaxy explosion
    this.explosionFactor = 0;
    this.defaultZoom = 19.4;
    this.defaultCamY = 1.9;
    this.zoomTarget = this.defaultZoom;
    this.camYTarget = this.defaultCamY;
    this.rotYVelocity = 0.24;
    this.targetRotYOffset = 0;
    this.targetRotXOffset = 0;
    this.windX = 0.25;
    this.windTargetX = 0.25;
    this.blizzardBoost = 0;
    this.codeAuraVisible = true;
    this.shockwaveProgress = 0;

    // Pointer / Hand tracking for magic wand trail
    this.wandActive = false;
    this.wandPos = new THREE.Vector3(0, 2, 0);

    // Fireworks list
    this.fireworks = [];

    this._initRenderer();
    this._initScene();
    this._buildStarfield();
    this._buildAurora();
    this._buildTreeParticles();
    this._buildStarTopper();
    this._buildFloorRings();
    this._buildCodeAura();
    this._buildSnow();
    this._buildMagicTrail();

    this.clock = new THREE.Clock();
    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030712);
    this.scene.fog = new THREE.FogExp2(0x040917, 0.018);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.1, 180);
    this.camera.position.set(0, this.defaultCamY, this.defaultZoom);
    this.camera.lookAt(0, 1.35, 0);

    // Post-processing Bloom for crisp cinematic glow without overexposure
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.48, // strength
      0.42, // radius
      0.38  // threshold
    );
    this.composer.addPass(this.bloomPass);
  }

  _initScene() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.glowTex = createGlowTexture();
    this.snowTex = createSnowflakeTexture();

    const ambient = new THREE.AmbientLight(0x88aaff, 0.6);
    this.scene.add(ambient);

    this.topLight = new THREE.PointLight(0xffe484, 3.2, 24);
    this.topLight.position.set(0, 7.6, 0);
    this.rootGroup.add(this.topLight);
  }

  _buildStarfield() {
    const count = 1400;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 38 + Math.random() * 65;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 8;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      c.setHSL(0.58 + Math.random() * 0.15, 0.45, 0.72 + Math.random() * 0.28);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.starfield = new THREE.Points(geo, mat);
    this.scene.add(this.starfield);
  }

  _buildAurora() {
    const theme = THEMES[this.themeKey];
    const geo = new THREE.PlaneGeometry(78, 28, 64, 16);
    this.auroraUniforms = {
      uTime: { value: 0 },
      uColorA: { value: theme.auroraA.clone() },
      uColorB: { value: theme.auroraB.clone() },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.auroraUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(pos.x * 0.11 + uTime * 0.45) * 2.2 + cos(pos.x * 0.23 - uTime * 0.35) * 1.1;
          pos.z += wave;
          pos.y += sin(pos.x * 0.08 + uTime * 0.3) * 1.2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float curtain = sin(vUv.x * 16.0 + uTime * 0.6) * 0.5 + 0.5;
          float curtain2 = sin(vUv.x * 27.0 - uTime * 0.85) * 0.5 + 0.5;
          float streaks = pow(curtain * 0.65 + curtain2 * 0.35, 2.2);

          float verticalFade = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

          vec3 col = mix(uColorA, uColorB, vUv.y * 0.8 + sin(vUv.x * 5.0 + uTime * 0.25) * 0.2);
          float alpha = streaks * verticalFade * edgeFade * 0.32;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.auroraMesh = new THREE.Mesh(geo, mat);
    this.auroraMesh.position.set(0, 12.5, -28);
    this.auroraMesh.rotation.x = 0.16;
    this.scene.add(this.auroraMesh);
  }

  _buildTreeParticles() {
    const count = 9200;
    this.treeCount = count;

    const treePositions = new Float32Array(count * 3);
    const galaxyPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const roles = new Uint8Array(count); // 0 = foliage, 1 = spiral ribbon, 2 = ornament

    const treeHeight = 10.6;
    const baseY = -3.8;
    const maxRadius = 4.25;

    for (let i = 0; i < count; i++) {
      let x, y, z, size, role;

      if (i < 6600) {
        // Lush layered pine foliage with tiered boughs
        role = 0;
        const hNorm = Math.pow(Math.random(), 0.78); // denser near base
        y = baseY + hNorm * treeHeight;

        const tierWave = Math.sin(hNorm * Math.PI * 12) * 0.14;
        const coneR = (1 - hNorm) * maxRadius * (0.94 + tierWave);
        const radialFill = Math.pow(Math.random(), 0.42);
        const r = coneR * radialFill;
        const angle = Math.random() * Math.PI * 2;

        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        size = 0.16 + Math.random() * 0.24;
      } else if (i < 8350) {
        // Double luminous golden spiral garland ribbons
        role = 1;
        const t = (i - 6600) / 1750;
        const strand = i % 2;
        const turns = 6.2;
        const angle = t * Math.PI * 2 * turns + strand * Math.PI;
        const r = (1 - t) * (maxRadius + 0.18) + 0.08;
        const jitter = (Math.random() - 0.5) * 0.16;

        x = Math.cos(angle) * (r + jitter);
        y = baseY + t * treeHeight + (Math.random() - 0.5) * 0.14;
        z = Math.sin(angle) * (r + jitter);
        size = 0.22 + Math.random() * 0.22;
      } else {
        // Glowing Christmas ornaments & crystal baubles on outer surface
        role = 2;
        const hNorm = 0.06 + Math.random() * 0.86;
        y = baseY + hNorm * treeHeight;
        const r = (1 - hNorm) * maxRadius * (0.96 + Math.random() * 0.12);
        const angle = Math.random() * Math.PI * 2;

        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        size = 0.36 + Math.random() * 0.32;
      }

      treePositions[i * 3] = x;
      treePositions[i * 3 + 1] = y;
      treePositions[i * 3 + 2] = z;

      // Exploded 3D galaxy / stardust vortex target positions
      const gRadius = 4.2 + Math.random() * 9.5;
      const gAngle = Math.random() * Math.PI * 2;
      const gSpiral = gAngle + gRadius * 0.32;
      const gY = (Math.random() - 0.5) * 9.0;

      galaxyPositions[i * 3] = Math.cos(gSpiral) * gRadius;
      galaxyPositions[i * 3 + 1] = gY + 1.4;
      galaxyPositions[i * 3 + 2] = Math.sin(gSpiral) * gRadius;

      sizes[i] = size;
      phases[i] = Math.random() * Math.PI * 2;
      roles[i] = role;
    }

    this.treeRoles = roles;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(treePositions, 3));
    geo.setAttribute('aGalaxyPos', new THREE.BufferAttribute(galaxyPositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.treeUniforms = {
      uTime: { value: 0 },
      uExplode: { value: 0 },
      uBeat: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTexture: { value: this.glowTex },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: `
        attribute vec3 aGalaxyPos;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uExplode;
        uniform float uBeat;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vColor = color;

          // Smooth swirl during explosion
          float e = smoothstep(0.0, 1.0, uExplode);
          vec3 pos = mix(position, aGalaxyPos, e);

          // Swirl rotation boost when exploded
          float swirlAngle = e * (0.9 + sin(uTime * 0.4 + aPhase) * 0.25);
          float cs = cos(swirlAngle);
          float sn = sin(swirlAngle);
          pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

          // Gentle living breathing motion
          pos.y += sin(uTime * 1.4 + aPhase) * (0.045 + e * 0.22);
          pos.x += cos(uTime * 1.1 + aPhase * 1.3) * (0.025 + e * 0.14);

          // Music beat radial pulse
          pos.xz *= (1.0 + uBeat * 0.045);

          float twinkle = 0.65 + 0.35 * sin(uTime * 3.4 + aPhase * 2.7);
          vTwinkle = twinkle + uBeat * 0.35;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * (340.0 / max(1.0, -mvPosition.z)) * uPixelRatio * (0.85 + twinkle * 0.32 + uBeat * 0.18);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vec4 tex = texture2D(uTexture, gl_PointCoord);
          if (tex.a < 0.02) discard;
          gl_FragColor = vec4(vColor * vTwinkle * 0.92, tex.a * 0.86);
        }
      `,
    });

    this.treePoints = new THREE.Points(geo, mat);
    this.rootGroup.add(this.treePoints);

    this._applyTreeColors(this.themeKey);
  }

  _applyTreeColors(themeKey) {
    const theme = THEMES[themeKey];
    const colorAttr = this.treePoints.geometry.getAttribute('color');
    const c = new THREE.Color();

    for (let i = 0; i < this.treeCount; i++) {
      const role = this.treeRoles[i];
      if (role === 0) {
        const palette = theme.treePrimary;
        c.setHex(palette[i % palette.length]);
        c.offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.08);
      } else if (role === 1) {
        const palette = theme.treeGold;
        c.setHex(palette[i % palette.length]);
      } else {
        const palette = theme.ornaments;
        c.setHex(palette[i % palette.length]);
      }
      colorAttr.setXYZ(i, c.r, c.g, c.b);
    }
    colorAttr.needsUpdate = true;
  }

  _buildStarTopper() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 7.25, 0);

    // Core 3D crystal octahedron star
    const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: THEMES[this.themeKey].starColor,
      transparent: true,
      opacity: 0.98,
    });
    this.starCore = new THREE.Mesh(coreGeo, coreMat);
    this.starGroup.add(this.starCore);

    // Secondary crossed crystal rays
    const rayGeo = new THREE.OctahedronGeometry(0.36, 0);
    rayGeo.scale(0.35, 2.6, 0.35);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    this.starRayV = new THREE.Mesh(rayGeo, rayMat);
    this.starRayH = new THREE.Mesh(rayGeo, rayMat);
    this.starRayH.rotation.z = Math.PI / 2;
    this.starRayD = new THREE.Mesh(rayGeo, rayMat);
    this.starRayD.rotation.x = Math.PI / 2;
    this.starGroup.add(this.starRayV, this.starRayH, this.starRayD);

    // Glowing halo sprite (refined so crystal rays remain crisp)
    const haloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: THEMES[this.themeKey].starColor,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starHalo = new THREE.Sprite(haloMat);
    this.starHalo.scale.set(2.3, 2.3, 1);
    this.starGroup.add(this.starHalo);

    this.rootGroup.add(this.starGroup);
  }

  _buildFloorRings() {
    this.floorGroup = new THREE.Group();
    this.floorGroup.position.y = -4.05;

    const ringRadii = [2.2, 3.6, 5.1];
    this.floorRings = ringRadii.map((r, idx) => {
      const geo = new THREE.RingGeometry(r - 0.04, r + 0.04, 96);
      const mat = new THREE.MeshBasicMaterial({
        color: THEMES[this.themeKey].ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35 - idx * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      this.floorGroup.add(mesh);
      return mesh;
    });

    // Dynamic shockwave ring for gesture feedback
    const shockGeo = new THREE.RingGeometry(0.9, 1.18, 80);
    this.shockMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockRing = new THREE.Mesh(shockGeo, this.shockMat);
    this.shockRing.rotation.x = -Math.PI / 2;
    this.floorGroup.add(this.shockRing);

    this.rootGroup.add(this.floorGroup);
  }

  _buildCodeAura() {
    const glyphs = ['</>', '{ }', '01', '★', '❄', 'fn()', 'λ', '✦', '++', '=>'];
    const colors = ['#ffd875', '#6df2ff', '#7dffab', '#ff9ec7'];
    this.codeAuraGroup = new THREE.Group();
    this.codeSprites = [];

    for (let i = 0; i < 26; i++) {
      const text = glyphs[i % glyphs.length];
      const color = colors[i % colors.length];
      const tex = createGlyphTexture(text, color);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const hNorm = Math.random();
      const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
      const radius = (1 - hNorm) * 4.5 + 1.45;
      sprite.position.set(
        Math.cos(angle) * radius,
        -3.2 + hNorm * 9.8,
        Math.sin(angle) * radius
      );
      const scale = 0.52 + Math.random() * 0.35;
      sprite.scale.set(scale, scale, 1);
      sprite.userData = {
        baseY: sprite.position.y,
        angle,
        radius,
        speed: 0.18 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      };
      this.codeAuraGroup.add(sprite);
      this.codeSprites.push(sprite);
    }

    this.rootGroup.add(this.codeAuraGroup);
  }

  _buildSnow() {
    const count = 2200;
    this.snowCount = count;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 28 - 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 38;

      velocities[i * 3] = (Math.random() - 0.5) * 0.45;
      velocities[i * 3 + 1] = -(0.65 + Math.random() * 1.45);
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.45;

      sizes[i] = 0.28 + Math.random() * 0.65;
    }

    this.snowVelocities = velocities;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: this.snowTex },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aSize;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float dist = max(1.5, -mvPosition.z);
          gl_PointSize = aSize * (280.0 / dist) * uPixelRatio;
          vAlpha = smoothstep(42.0, 6.0, dist) * 0.88;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uTexture, gl_PointCoord);
          if (tex.a < 0.03) discard;
          gl_FragColor = vec4(vec3(0.92, 0.97, 1.0), tex.a * vAlpha);
        }
      `,
    });

    this.snowPoints = new THREE.Points(geo, mat);
    this.scene.add(this.snowPoints);
  }

  _buildMagicTrail() {
    const count = 140;
    this.trailCount = count;
    const positions = new Float32Array(count * 3);
    const alphas = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -999;
      alphas[i] = 0;
    }
    this.trailCursor = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: this.glowTex },
        uColor: { value: new THREE.Color(0xffe082) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = (0.35 + aAlpha * 0.75) * (240.0 / max(1.0, -mvPosition.z)) * uPixelRatio;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uTexture, gl_PointCoord);
          if (tex.a < 0.02 || vAlpha < 0.01) discard;
          gl_FragColor = vec4(uColor * 1.4, tex.a * vAlpha);
        }
      `,
    });

    this.trailPoints = new THREE.Points(geo, mat);
    this.scene.add(this.trailPoints);
  }

  emitMagicTrail(ndcX, ndcY) {
    // Project normalized screen coords (-1..1) onto a 3D plane near the tree
    const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    const dir = vec.sub(this.camera.position).normalize();
    const dist = (4.5 - this.camera.position.z) / dir.z;
    const pos = this.camera.position.clone().add(dir.multiplyScalar(dist));

    const posAttr = this.trailPoints.geometry.getAttribute('position');
    const alphaAttr = this.trailPoints.geometry.getAttribute('aAlpha');

    for (let k = 0; k < 2; k++) {
      const idx = this.trailCursor;
      posAttr.setXYZ(
        idx,
        pos.x + (Math.random() - 0.5) * 0.25,
        pos.y + (Math.random() - 0.5) * 0.25,
        pos.z + (Math.random() - 0.5) * 0.25
      );
      alphaAttr.setX(idx, 1.0);
      this.trailCursor = (this.trailCursor + 1) % this.trailCount;
    }
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  /** Trigger celebratory 3D fireworks around the tree */
  launchFireworks(burstCount = 3) {
    const theme = THEMES[this.themeKey];
    const palette = [...theme.ornaments, ...theme.treeGold];

    for (let b = 0; b < burstCount; b++) {
      const origin = new THREE.Vector3(
        (Math.random() - 0.5) * 10.5,
        2.5 + Math.random() * 5.8,
        (Math.random() - 0.5) * 5.5 - 1.0
      );
      const count = 90;
      const positions = new Float32Array(count * 3);
      const velocities = [];
      const color = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 2.6 + Math.random() * 4.2;
        velocities.push(
          new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.cos(phi) * speed,
            Math.sin(phi) * Math.sin(theta) * speed
          )
        );
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        size: 0.48,
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const points = new THREE.Points(geo, mat);
      this.scene.add(points);
      this.fireworks.push({ points, velocities, life: 1.0 });
    }

    this.blizzardBoost = 1.6;
    this.triggerShockwave();
  }

  triggerShockwave() {
    this.shockwaveProgress = 0.01;
  }

  setTheme(themeKey) {
    if (!THEMES[themeKey]) return;
    this.themeKey = themeKey;
    const theme = THEMES[themeKey];
    this._applyTreeColors(themeKey);

    this.auroraUniforms.uColorA.value.copy(theme.auroraA);
    this.auroraUniforms.uColorB.value.copy(theme.auroraB);
    this.starCore.material.color.setHex(theme.starColor);
    this.starHalo.material.color.setHex(theme.starColor);
    this.topLight.color.setHex(theme.starColor);
    this.floorRings.forEach((ring) => ring.material.color.setHex(theme.ringColor));
    this.triggerShockwave();
  }

  cycleTheme() {
    const idx = THEME_KEYS.indexOf(this.themeKey);
    const nextKey = THEME_KEYS[(idx + 1) % THEME_KEYS.length];
    this.setTheme(nextKey);
    return nextKey;
  }

  setExploded(exploded) {
    this.explosionTarget = exploded ? 1 : 0;
    this.triggerShockwave();
  }

  setFocusStar(focused) {
    if (focused) {
      this.zoomTarget = 11.2;
      this.camYTarget = 5.4;
    } else {
      this.zoomTarget = this.defaultZoom;
      this.camYTarget = this.defaultCamY;
      this.targetRotXOffset = 0;
      this.targetRotYOffset = 0;
    }
  }

  setZoom(z) {
    this.zoomTarget = Math.max(9.0, Math.min(24.0, z));
  }

  setCodeAuraVisible(visible) {
    this.codeAuraVisible = visible;
    this.codeAuraGroup.visible = visible;
  }

  steerByHand(normX, normY) {
    // normX, normY in [-1, 1]
    this.targetRotYOffset = normX * 1.45;
    this.targetRotXOffset = normY * 0.28;
    this.windTargetX = normX * 2.4;
  }

  update(beatEnergy = 0) {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Smoothly interpolate explosion factor
    this.explosionFactor += (this.explosionTarget - this.explosionFactor) * Math.min(1, dt * 3.6);
    this.treeUniforms.uTime.value = elapsed;
    this.treeUniforms.uExplode.value = this.explosionFactor;
    this.treeUniforms.uBeat.value = beatEnergy;

    // Aurora animation
    this.auroraUniforms.uTime.value = elapsed;

    // Smooth tree rotation + hand steering
    this.rootGroup.rotation.y += dt * (this.rotYVelocity + this.explosionFactor * 0.25);
    this.rootGroup.rotation.y += (this.targetRotYOffset - this.rootGroup.rotation.y * 0.0) * 0;
    this.scene.rotation.y += (this.targetRotYOffset * 0.35 - this.scene.rotation.y) * Math.min(1, dt * 3.2);
    this.scene.rotation.x += (this.targetRotXOffset - this.scene.rotation.x) * Math.min(1, dt * 3.2);

    // Smooth camera zoom & vertical focus
    this.camera.position.z += (this.zoomTarget - this.camera.position.z) * Math.min(1, dt * 3.5);
    this.camera.position.y += (this.camYTarget - this.camera.position.y) * Math.min(1, dt * 3.5);
    this.camera.lookAt(0, 1.35 + (this.camYTarget - 2.2) * 0.72, 0);

    // Star topper animation
    const starPulse = 1.0 + Math.sin(elapsed * 3.2) * 0.08 + beatEnergy * 0.2;
    this.starGroup.rotation.y = elapsed * 0.85;
    this.starCore.rotation.x = elapsed * 0.5;
    this.starGroup.scale.setScalar(starPulse * (1.0 - this.explosionFactor * 0.35));
    this.starHalo.scale.set(2.3 * starPulse, 2.3 * starPulse, 1);

    // Floor rings gentle pulse
    this.floorRings.forEach((ring, idx) => {
      const s = 1.0 + Math.sin(elapsed * 1.8 - idx * 0.8) * 0.04 + beatEnergy * 0.08;
      ring.scale.setScalar(s);
    });

    // Shockwave ring expansion
    if (this.shockwaveProgress > 0) {
      this.shockwaveProgress += dt * 1.65;
      if (this.shockwaveProgress >= 1) {
        this.shockwaveProgress = 0;
        this.shockMat.opacity = 0;
      } else {
        const s = 1 + this.shockwaveProgress * 9.5;
        this.shockRing.scale.setScalar(s);
        this.shockMat.opacity = (1 - this.shockwaveProgress) * 0.7;
      }
    }

    // Floating code glyphs orbit
    if (this.codeAuraVisible) {
      for (const sp of this.codeSprites) {
        const u = sp.userData;
        const a = u.angle + elapsed * u.speed;
        const r = u.radius + this.explosionFactor * 3.5;
        sp.position.x = Math.cos(a) * r;
        sp.position.z = Math.sin(a) * r;
        sp.position.y = u.baseY + Math.sin(elapsed * 1.5 + u.phase) * 0.45;
        sp.material.opacity = 0.42 + 0.3 * Math.sin(elapsed * 2.2 + u.phase);
      }
    }

    // Update dreamy snow physics
    this.windX += (this.windTargetX - this.windX) * Math.min(1, dt * 2.2);
    this.blizzardBoost = Math.max(0, this.blizzardBoost - dt * 0.45);
    const speedMul = 1.0 + this.blizzardBoost * 1.65;

    const snowPos = this.snowPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.snowCount; i++) {
      let x = snowPos.getX(i);
      let y = snowPos.getY(i);
      let z = snowPos.getZ(i);

      x += (this.snowVelocities[i * 3] + this.windX + Math.sin(elapsed * 0.9 + i) * 0.25) * dt * speedMul;
      y += this.snowVelocities[i * 3 + 1] * dt * speedMul;
      z += (this.snowVelocities[i * 3 + 2] + Math.cos(elapsed * 0.7 + i) * 0.18) * dt * speedMul;

      if (y < -8) {
        y = 20;
        x = (Math.random() - 0.5) * 44;
      }
      if (x > 22) x = -22;
      if (x < -22) x = 22;
      if (z > 19) z = -19;
      if (z < -19) z = 19;

      snowPos.setXYZ(i, x, y, z);
    }
    snowPos.needsUpdate = true;

    // Fade magic wand trail
    const trailAlpha = this.trailPoints.geometry.getAttribute('aAlpha');
    let trailDirty = false;
    for (let i = 0; i < this.trailCount; i++) {
      const a = trailAlpha.getX(i);
      if (a > 0) {
        trailAlpha.setX(i, Math.max(0, a - dt * 1.65));
        trailDirty = true;
      }
    }
    if (trailDirty) trailAlpha.needsUpdate = true;

    // Update fireworks
    for (let f = this.fireworks.length - 1; f >= 0; f--) {
      const fw = this.fireworks[f];
      fw.life -= dt * 0.82;
      if (fw.life <= 0) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(f, 1);
        continue;
      }
      const posAttr = fw.points.geometry.getAttribute('position');
      for (let i = 0; i < fw.velocities.length; i++) {
        const v = fw.velocities[i];
        v.multiplyScalar(0.975);
        v.y -= 2.4 * dt;
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + v.x * dt,
          posAttr.getY(i) + v.y * dt,
          posAttr.getZ(i) + v.z * dt
        );
      }
      posAttr.needsUpdate = true;
      fw.points.material.opacity = Math.max(0, fw.life);
    }

    // Starfield subtle drift
    this.starfield.rotation.y = elapsed * 0.015;

    // Render with Bloom
    this.composer.render();
  }

  _handleResize() {
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.composer.setSize(this.width, this.height);
    this.bloomPass.setSize(this.width, this.height);
  }
}
