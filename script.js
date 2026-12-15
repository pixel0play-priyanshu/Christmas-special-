/* =========================================================
   A Little December Magic — Cinematic 3D WebGL + GSAP Engine
   ========================================================= */

const slides = [...document.querySelectorAll('.slide')];
const dots = [...document.querySelectorAll('.dot')];
const currentNo = document.getElementById('currentNo');
const sceneCounter = document.querySelector('.scene-counter');
const progressFill = document.getElementById('progressFill');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const music = document.getElementById('bgMusic');
const musicToggle = document.getElementById('musicToggle');
const musicLabel = document.getElementById('musicLabel');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let current = 0;
let busy = false;
let stage3D = null;

// Personalize greeting via ?to=Name
const params = new URLSearchParams(location.search);
const recipient = params.get('to');
if (recipient) {
  const safeName = recipient.trim().slice(0, 32);
  if (safeName) document.getElementById('friendName').textContent = safeName;
}

function setTheme(index) {
  const isNewYear = index >= 3;
  document.body.classList.toggle('newyear', isNewYear);
  if (themeMeta) {
    themeMeta.setAttribute('content', isNewYear ? '#090d1e' : '#140b15');
  }
  if (stage3D) stage3D.setTheme(isNewYear);
}

function showSlide(next, direction = 1) {
  if (busy || next < 0 || next >= slides.length || next === current) return;
  busy = true;

  const old = slides[current];
  const incoming = slides[next];
  const oldIndex = current;
  current = next;

  setTheme(current);
  currentNo.textContent = String(current + 1).padStart(2, '0');
  sceneCounter.setAttribute('aria-label', `Slide ${current + 1} of ${slides.length}`);
  progressFill.style.width = `${((current + 1) / slides.length) * 100}%`;
  dots.forEach((dot, i) => dot.classList.toggle('active', i === current));
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === slides.length - 1;

  if (stage3D) stage3D.transitionTo(oldIndex, current, direction);

  if (window.gsap && !reducedMotion) {
    const outTargets = old.querySelectorAll('.eyebrow, h1, h2, .lead, .message, .signature, .primary-btn, .text-btn');
    const inTargets = incoming.querySelectorAll('.eyebrow, h1, h2, .lead, .message, .signature, .primary-btn, .text-btn');

    gsap.killTweensOf([old, incoming, ...outTargets, ...inTargets]);
    gsap.set(incoming, { autoAlpha: 1, x: direction * 54, y: 0, z: 0, scale: 0.985 });
    gsap.set(inTargets, { y: 24, opacity: 0, filter: 'blur(8px)' });

    gsap.timeline({
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        incoming.classList.add('active');
        gsap.set(incoming, { clearProps: 'transform' });
        if (stage3D) stage3D.syncAnchor();
        busy = false;
      }
    })
      .to(old, {
        autoAlpha: 0,
        x: direction * -54,
        scale: 0.985,
        duration: 0.56,
        ease: 'power3.inOut',
        onComplete: () => old.classList.remove('active')
      }, 0)
      .to(incoming, {
        x: 0,
        scale: 1,
        duration: 0.88,
        ease: 'power4.out'
      }, 0.04)
      .to(inTargets, {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.76,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'filter'
      }, 0.14);
  } else {
    old.classList.remove('active');
    incoming.classList.add('active');
    if (stage3D) stage3D.syncAnchor();
    busy = false;
  }
}

// Controls
document.querySelectorAll('.next-btn').forEach(btn =>
  btn.addEventListener('click', () => showSlide(current + 1, 1))
);
document.querySelectorAll('.replay-btn').forEach(btn =>
  btn.addEventListener('click', () => {
    if (current !== 0) showSlide(0, -1);
  })
);
prevBtn.addEventListener('click', () => showSlide(current - 1, -1));
nextBtn.addEventListener('click', () => showSlide(current + 1, 1));
dots.forEach((dot, i) =>
  dot.addEventListener('click', () => showSlide(i, i > current ? 1 : -1))
);

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') showSlide(current + 1, 1);
  if (e.key === 'ArrowLeft') showSlide(current - 1, -1);
});

// Music toggle with animated visualizer state
musicToggle.addEventListener('click', async () => {
  if (music.paused) {
    try {
      await music.play();
      musicLabel.textContent = 'Pause music';
      musicToggle.classList.add('is-playing');
      musicToggle.setAttribute('aria-label', 'Pause music');
    } catch (e) {
      musicLabel.textContent = 'Add song file';
      alert('Add your Snowman audio file at assets/snowman.mp3, then try again.');
    }
  } else {
    music.pause();
    musicLabel.textContent = 'Play music';
    musicToggle.classList.remove('is-playing');
    musicToggle.setAttribute('aria-label', 'Play music');
  }
});

// Touch swipe navigation
let touchStartX = 0;
let touchStartY = 0;
document.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].clientX;
  touchStartY = e.changedTouches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    showSlide(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }
}, { passive: true });


/* =========================================================
   Real-Time 3D WebGL Cinematic Stage (Three.js r128)
   ========================================================= */
function init3DStage() {
  if (!window.THREE) {
    document.body.classList.add('no-webgl');
    return null;
  }

  const canvas = document.getElementById('magicCanvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    document.body.classList.add('no-webgl');
    return null;
  }

  const getPixelRatio = () => Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);
  const dpr = getPixelRatio();
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 0, 11.5);

  // Procedural studio environment reflections (no external HDRI needed)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x160d18);
  const panelGeo = new THREE.PlaneGeometry(8, 8);
  const makeLightPanel = (color, pos, look) => {
    const m = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.copy(pos);
    m.lookAt(look);
    envScene.add(m);
  };
  makeLightPanel(0xffe5bd, new THREE.Vector3(6, 7, 6), new THREE.Vector3());
  makeLightPanel(0xf3a7c4, new THREE.Vector3(-7, 3, 4), new THREE.Vector3());
  makeLightPanel(0xc8d9ff, new THREE.Vector3(0, -6, 5), new THREE.Vector3());
  makeLightPanel(0xffffff, new THREE.Vector3(0, 9, -2), new THREE.Vector3());
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Cinematic studio lighting
  const hemiLight = new THREE.HemisphereLight(0xfff1e6, 0x261428, 0.85);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xffe5c2, 1.85);
  keyLight.position.set(5, 7, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xf6b0cd, 1.35);
  rimLight.position.set(-6, 4, -4);
  scene.add(rimLight);
  const accentLight = new THREE.PointLight(0xffb4cf, 1.4, 24);
  accentLight.position.set(0, -2, 5);
  scene.add(accentLight);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6c17e, metalness: 0.92, roughness: 0.16, envMapIntensity: 1.5
  });
  const roseGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe69eb7, metalness: 0.88, roughness: 0.18, envMapIntensity: 1.45
  });
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f5, metalness: 0.08, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xfbf4f8, roughness: 0.72, metalness: 0.02 });

  function createGlowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,245,235,0.85)');
    g.addColorStop(0.55, 'rgba(255,220,235,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const glowTexture = createGlowTexture();

  function createFresnelMaterial(colorHex, intensity = 1.25) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uIntensity: { value: intensity }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.8);
          gl_FragColor = vec4(uColor, fresnel * uIntensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
  }

  function createStarGeometry(points = 5, outerR = 0.25, innerR = 0.1, depth = 0.06) {
    const shape = new THREE.Shape();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3
    });
    geo.center();
    return geo;
  }

  // Depth-of-field snow and stardust shader
  const SNOW_COUNT = 850;
  const snowGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(SNOW_COUNT * 3);
  const sScale = new Float32Array(SNOW_COUNT);
  const sPhase = new Float32Array(SNOW_COUNT);
  const sSpeed = new Float32Array(SNOW_COUNT);
  const sKind = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 24;
    sPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    sPos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
    sScale[i] = 0.4 + Math.pow(Math.random(), 2.2) * 2.4;
    sPhase[i] = Math.random() * Math.PI * 2;
    sSpeed[i] = 0.25 + Math.random() * 0.65;
    sKind[i] = Math.random();
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  snowGeo.setAttribute('aScale', new THREE.BufferAttribute(sScale, 1));
  snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(sSpeed, 1));
  snowGeo.setAttribute('aKind', new THREE.BufferAttribute(sKind, 1));

  const snowUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uNewYear: { value: 0 }
  };
  const snowShader = new THREE.ShaderMaterial({
    uniforms: snowUniforms,
    vertexShader: `
      attribute float aScale;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aKind;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vKind;
      varying float vDepth;
      void main() {
        vec3 p = position;
        float fall = mod(p.y - uTime * aSpeed * 0.65 + 8.0, 16.0) - 8.0;
        p.y = fall;
        p.x += sin(uTime * 0.55 + aPhase) * 0.45;
        p.z += cos(uTime * 0.4 + aPhase) * 0.25;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(-mvPos.z, 1.0);
        gl_PointSize = aScale * 38.0 * uPixelRatio / dist;
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + aPhase * 3.0);
        vAlpha = twinkle * smoothstep(-11.0, -3.0, mvPos.z) * smoothstep(8.0, 5.5, abs(p.y));
        vKind = aKind;
        vDepth = clamp((-mvPos.z - 2.0) / 14.0, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNewYear;
      varying float vAlpha;
      varying float vKind;
      varying float vDepth;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.04, d);
        float core = smoothstep(0.22, 0.0, d);
        vec3 warmSnow = mix(vec3(1.0, 0.94, 0.96), vec3(0.95, 0.78, 0.55), step(0.65, vKind));
        vec3 starDust = mix(vec3(0.84, 0.90, 1.0), vec3(0.98, 0.84, 0.58), step(0.5, vKind));
        vec3 col = mix(warmSnow, starDust, uNewYear);
        float alpha = (soft * 0.45 + core * 0.55) * vAlpha * mix(0.85, 0.35, vDepth);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  scene.add(new THREE.Points(snowGeo, snowShader));

  // Interactive sparkle bursts and fireworks
  const MAX_SPARKS = 600;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkCol = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = [];
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkMaxLife = new Float32Array(MAX_SPARKS);
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparkVel.push(new THREE.Vector3());
    sparkPos[i * 3 + 1] = 999;
  }
  let sparkCursor = 0;
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.22, map: glowTexture, vertexColors: true, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  function spawnBurst(origin, count, speed, palette, gravity = 0.0022) {
    for (let i = 0; i < count; i++) {
      const idx = sparkCursor;
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      sparkPos[idx * 3] = origin.x;
      sparkPos[idx * 3 + 1] = origin.y;
      sparkPos[idx * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const rSpeed = speed * (0.45 + Math.random() * 0.75);
      sparkVel[idx].set(
        Math.sin(phi) * Math.cos(theta) * rSpeed,
        Math.sin(phi) * Math.sin(theta) * rSpeed + 0.012,
        Math.cos(phi) * rSpeed
      );
      sparkVel[idx].gravity = gravity;
      const c = palette[Math.floor(Math.random() * palette.length)];
      sparkCol[idx * 3] = c.r;
      sparkCol[idx * 3 + 1] = c.g;
      sparkCol[idx * 3 + 2] = c.b;
      sparkLife[idx] = 1.0;
      sparkMaxLife[idx] = 0.9 + Math.random() * 0.65;
    }
  }

  // Five bespoke 3D hero dioramas
  const dioramas = [];
  const anchorGroup = new THREE.Group();
  scene.add(anchorGroup);

  function buildSnowGlobeDiorama() {
    const g = new THREE.Group();
    const lathePts = [
      new THREE.Vector2(0, -1.36), new THREE.Vector2(0.95, -1.36),
      new THREE.Vector2(0.98, -1.24), new THREE.Vector2(0.82, -1.16),
      new THREE.Vector2(0.75, -1.03), new THREE.Vector2(0.86, -0.94),
      new THREE.Vector2(0.8, -0.88), new THREE.Vector2(0, -0.88)
    ];
    const base = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 56),
      new THREE.MeshStandardMaterial({ color: 0x5c3046, metalness: 0.45, roughness: 0.28 }));
    g.add(base);

    [[0.84, 0.028, -0.92], [0.95, 0.025, -1.26]].forEach(([r, tube, y]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 56), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      g.add(ring);
    });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), pearlMat);
      bead.position.set(Math.cos(a) * 0.78, -1.06, Math.sin(a) * 0.78);
      g.add(bead);
    }

    const floor = new THREE.Mesh(
      new THREE.SphereGeometry(1.06, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.48), snowMat
    );
    floor.scale.set(1, 0.42, 1);
    floor.position.y = -0.68;
    g.add(floor);

    const chalet = new THREE.Group();
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xf0d2c8, roughness: 0.65 }));
    cabinBody.position.y = -0.32;
    chalet.add(cabinBody);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 4), roseGoldMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = -0.02;
    chalet.add(roof);
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.16, 4), snowMat);
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.position.y = 0.03;
    chalet.add(roofSnow);
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd58f, emissive: 0xffa63d, emissiveIntensity: 2.2, roughness: 0.2
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.19, 0.03), windowGlowMat);
    door.position.set(0, -0.39, 0.19);
    chalet.add(door);
    [-0.13, 0.13].forEach(wx => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), windowGlowMat);
      win.position.set(wx, -0.27, 0.19);
      chalet.add(win);
    });
    const cabinLight = new THREE.PointLight(0xffad48, 1.35, 3.2);
    cabinLight.position.set(0.05, -0.22, 0.35);
    chalet.add(cabinLight);
    chalet.position.set(0.06, -0.04, 0.08);
    chalet.rotation.y = -0.25;
    g.add(chalet);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x396859, roughness: 0.72 });
    const addMiniTree = (x, z, scale) => {
      const tree = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2 - i * 0.04, 0.28, 16), pineMat);
        cone.position.y = i * 0.16;
        tree.add(cone);
      }
      tree.position.set(x, -0.45, z);
      tree.scale.setScalar(scale);
      g.add(tree);
    };
    addMiniTree(-0.56, 0.12, 1.05);
    addMiniTree(-0.36, -0.38, 0.8);
    addMiniTree(0.55, -0.15, 0.92);

    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffd578, emissiveIntensity: 1.5 }));
    moon.position.set(0.48, 0.62, -0.25);
    g.add(moon);

    const innerSnowCount = 150;
    const iPos = new Float32Array(innerSnowCount * 3);
    const iData = [];
    for (let i = 0; i < innerSnowCount; i++) {
      const r = 0.2 + Math.random() * 0.85;
      const a = Math.random() * Math.PI * 2;
      const y = -0.45 + Math.random() * 1.35;
      iPos[i * 3] = Math.cos(a) * r;
      iPos[i * 3 + 1] = y;
      iPos[i * 3 + 2] = Math.sin(a) * r;
      iData.push({ r, a, y, speed: 0.35 + Math.random() * 0.55 });
    }
    const iGeo = new THREE.BufferGeometry();
    iGeo.setAttribute('position', new THREE.BufferAttribute(iPos, 3));
    const innerSnow = new THREE.Points(iGeo, new THREE.PointsMaterial({
      size: 0.07, map: glowTexture, color: 0xfff8f2, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    g.add(innerSnow);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7fbff, transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.05,
      clearcoat: 1, clearcoatRoughness: 0.04, reflectivity: 1, envMapIntensity: 2.2, depthWrite: false
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1.16, 48, 48), glassMat);
    globe.position.y = 0.14;
    g.add(globe);
    const fresnelRim = new THREE.Mesh(new THREE.SphereGeometry(1.175, 48, 48),
      createFresnelMaterial(0xffe6f2, 1.35));
    fresnelRim.position.y = 0.14;
    g.add(fresnelRim);
    const orbitStars = new THREE.Group();
    const starGeo = createStarGeometry(4, 0.09, 0.032, 0.02);
    for (let i = 0; i < 4; i++) {
      const star = new THREE.Mesh(starGeo, goldMat);
      const a = i / 4 * Math.PI * 2;
      star.position.set(Math.cos(a) * 1.48, 0.15 + Math.sin(a * 2) * 0.4, Math.sin(a) * 1.48);
      orbitStars.add(star);
    }
    g.add(orbitStars);
    g.userData.update = t => {
      g.position.y = Math.sin(t * 1.1) * 0.06;
      orbitStars.rotation.y = t * 0.35;
      orbitStars.children.forEach((star, i) => { star.rotation.y = t * 1.2 + i; });
      const attr = iGeo.attributes.position;
      for (let i = 0; i < innerSnowCount; i++) {
        const d = iData[i];
        d.a += 0.008 * d.speed;
        d.y -= 0.004 * d.speed;
        if (d.y < -0.5) d.y = 0.95;
        const maxR = Math.sqrt(Math.max(0.02, 1.02 - Math.pow(d.y - 0.14, 2)));
        const rr = Math.min(d.r, maxR * 0.92);
        attr.setXYZ(i, Math.cos(d.a) * rr, d.y, Math.sin(d.a) * rr);
      }
      attr.needsUpdate = true;
    };
    return g;
  }

  function buildTreeDiorama() {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: 0x3b2234, metalness: 0.4, roughness: 0.35 }));
    plinth.position.y = -1.2;
    g.add(plinth);
    const plinthSnow = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.14, 0.08, 48), snowMat);
    plinthSnow.position.y = -1.11;
    g.add(plinthSnow);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.45, 20),
      new THREE.MeshStandardMaterial({ color: 0x6f4739, roughness: 0.8 }));
    trunk.position.y = -0.92;
    g.add(trunk);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x2f5e50, roughness: 0.62, metalness: 0.08 });
    const tiers = [
      { r: 0.92, h: 0.72, y: -0.45 }, { r: 0.76, h: 0.64, y: -0.05 },
      { r: 0.6, h: 0.56, y: 0.32 }, { r: 0.44, h: 0.48, y: 0.66 },
      { r: 0.28, h: 0.4, y: 0.96 }
    ];
    tiers.forEach(tier => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 32), treeMat);
      cone.position.y = tier.y;
      g.add(cone);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(tier.r * 0.92, 0.022, 10, 36), snowMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = tier.y - tier.h * 0.44;
      g.add(trim);
    });
    const spiralPts = [];
    const turns = 3.8;
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const angle = u * Math.PI * 2 * turns;
      const radius = 0.88 * (1 - u * 0.78);
      spiralPts.push(new THREE.Vector3(Math.cos(angle) * radius, -0.68 + u * 1.72, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(spiralPts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.016, 8, false), goldMat));
    const fairyBulbs = [];
    const bulbGeo = new THREE.SphereGeometry(0.036, 12, 12);
    for (let i = 0; i < 24; i++) {
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff3c4, emissive: i % 2 === 0 ? 0xffbf66 : 0xff9ec2, emissiveIntensity: 1.8
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.copy(curve.getPointAt(i / 23));
      g.add(bulb);
      fairyBulbs.push({ mesh: bulb, phase: i * 0.65 });
    }
    const baubleGeo = new THREE.SphereGeometry(0.075, 20, 20);
    for (let i = 0; i < 12; i++) {
      const u = 0.1 + (i / 12) * 0.78;
      const a = i * 2.3;
      const r = 0.86 * (1 - u * 0.76);
      const mat = i % 3 === 0 ? goldMat : i % 3 === 1 ? roseGoldMat : pearlMat;
      const bauble = new THREE.Mesh(baubleGeo, mat);
      bauble.position.set(Math.cos(a) * r, -0.6 + u * 1.6, Math.sin(a) * r);
      g.add(bauble);
    }
    const starMesh = new THREE.Mesh(createStarGeometry(5, 0.22, 0.09, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0, emissive: 0xffc458, emissiveIntensity: 1.4, metalness: 0.7, roughness: 0.15
      }));
    starMesh.position.y = 1.28;
    g.add(starMesh);
    const starLight = new THREE.PointLight(0xffcb6b, 1.4, 3.8);
    starLight.position.set(0, 1.32, 0.2);
    g.add(starLight);
    const addGift = (x, z, size, boxColor, rotY) => {
      const boxGroup = new THREE.Group();
      boxGroup.add(new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.82, size),
        new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.35, metalness: 0.15 })));
      boxGroup.add(new THREE.Mesh(new THREE.BoxGeometry(size + 0.02, size * 0.84, size * 0.2), goldMat));
      boxGroup.add(new THREE.Mesh(new THREE.BoxGeometry(size * 0.2, size * 0.84, size + 0.02), goldMat));
      const bow = new THREE.Mesh(new THREE.TorusGeometry(size * 0.18, 0.022, 8, 18), goldMat);
      bow.position.y = size * 0.44;
      bow.rotation.x = Math.PI / 4;
      boxGroup.add(bow);
      boxGroup.position.set(x, -1.07 + size * 0.41, z);
      boxGroup.rotation.y = rotY;
      g.add(boxGroup);
    };
    addGift(-0.62, 0.42, 0.34, 0xc95d84, 0.35);
    addGift(0.58, 0.46, 0.28, 0xf2d9df, -0.4);
    addGift(0.12, 0.68, 0.24, 0x9b6b9e, 0.15);
    g.userData.update = t => {
      g.rotation.y = Math.sin(t * 0.4) * 0.28 + t * 0.12;
      starMesh.rotation.y = t * 0.9;
      fairyBulbs.forEach(b => {
        b.mesh.material.emissiveIntensity = 1.1 + Math.sin(t * 3 + b.phase) * 0.9;
      });
    };
    return g;
  }

  function buildLetterDiorama() {
    const g = new THREE.Group();
    const envGroup = new THREE.Group();
    const parchmentMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf0f2, roughness: 0.45, metalness: 0.04, clearcoat: 0.2
    });
    envGroup.add(new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.32, 0.1), parchmentMat));
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.09, 1.36, 0.06), goldMat);
    trim.position.z = -0.015;
    envGroup.add(trim);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-1.02, 0.66);
    flapShape.lineTo(1.02, 0.66);
    flapShape.lineTo(0, -0.14);
    flapShape.closePath();
    const flap = new THREE.Mesh(new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2
    }), new THREE.MeshStandardMaterial({ color: 0xf2dde4, roughness: 0.48 }));
    flap.position.z = 0.055;
    envGroup.add(flap);

    const card = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.05, 0.03),
      new THREE.MeshStandardMaterial({
        color: 0xfffaf3, emissive: 0x45222c, emissiveIntensity: 0.35, roughness: 0.35
      }));
    card.position.set(0, 0.36, 0.02);
    envGroup.add(card);
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.9 - i * 0.16, 0.022, 0.04), goldMat);
      line.position.set(0, 0.72 - i * 0.1, 0.022);
      envGroup.add(line);
    }

    const sealMat = new THREE.MeshStandardMaterial({ color: 0xb93c64, metalness: 0.35, roughness: 0.25 });
    const sealDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 32), sealMat);
    sealDisc.rotation.x = Math.PI / 2;
    sealDisc.position.set(0, -0.12, 0.09);
    envGroup.add(sealDisc);
    const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 12, 32), sealMat);
    sealRim.position.set(0, -0.12, 0.11);
    envGroup.add(sealRim);
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.09);
    heartShape.bezierCurveTo(-0.14, -0.01, -0.15, 0.12, -0.07, 0.14);
    heartShape.bezierCurveTo(-0.02, 0.15, 0, 0.10, 0, 0.07);
    heartShape.bezierCurveTo(0, 0.10, 0.02, 0.15, 0.07, 0.14);
    heartShape.bezierCurveTo(0.15, 0.12, 0.14, -0.01, 0, -0.09);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2
    }), goldMat);
    heart.position.set(0, -0.14, 0.12);
    envGroup.add(heart);
    envGroup.rotation.set(-0.12, 0.18, -0.06);
    g.add(envGroup);

    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.014, 12, 72), goldMat);
    halo1.rotation.set(1.15, 0.3, 0);
    g.add(halo1);
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.01, 12, 72), roseGoldMat);
    halo2.rotation.set(-0.95, 0.5, 0.4);
    g.add(halo2);
    g.userData.update = t => {
      envGroup.position.y = Math.sin(t * 1.4) * 0.08;
      envGroup.rotation.y = Math.sin(t * 0.7) * 0.25;
      envGroup.rotation.x = -0.1 + Math.cos(t * 0.9) * 0.06;
      halo1.rotation.z = t * 0.25;
      halo2.rotation.z = -t * 0.2;
    };
    return g;
  }

  function buildNewYearDiorama() {
    const g = new THREE.Group();
    const digitsGroup = new THREE.Group();
    const makeDigit2 = () => {
      const s = new THREE.Shape();
      s.moveTo(-0.44, -0.76); s.lineTo(0.45, -0.76); s.lineTo(0.45, -0.54);
      s.lineTo(-0.10, -0.54); s.quadraticCurveTo(0.18, -0.22, 0.34, 0.04);
      s.bezierCurveTo(0.47, 0.24, 0.45, 0.52, 0.28, 0.67);
      s.bezierCurveTo(0.12, 0.80, -0.18, 0.80, -0.35, 0.64);
      s.quadraticCurveTo(-0.46, 0.53, -0.46, 0.32); s.lineTo(-0.23, 0.32);
      s.quadraticCurveTo(-0.22, 0.46, -0.12, 0.53);
      s.bezierCurveTo(0, 0.60, 0.15, 0.56, 0.20, 0.42);
      s.bezierCurveTo(0.25, 0.28, 0.18, 0.10, -0.02, -0.12);
      s.quadraticCurveTo(-0.24, -0.34, -0.44, -0.56); s.closePath();
      return s;
    };
    const makeDigit0 = () => {
      const s = new THREE.Shape();
      s.absellipse(0, 0, 0.46, 0.78, 0, Math.PI * 2, false, 0);
      const hole = new THREE.Path();
      hole.absellipse(0, 0, 0.22, 0.52, 0, Math.PI * 2, true, 0);
      s.holes.push(hole);
      return s;
    };
    const makeDigit7 = () => {
      const s = new THREE.Shape();
      s.moveTo(-0.44, 0.76); s.lineTo(-0.44, 0.54); s.lineTo(0.18, 0.54);
      s.lineTo(-0.28, -0.76); s.lineTo(-0.02, -0.76); s.lineTo(0.46, 0.58);
      s.lineTo(0.46, 0.76); s.closePath();
      return s;
    };
    const digitMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbe5b8, metalness: 0.85, roughness: 0.16,
      clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.7
    });
    const extrudeOpts = {
      depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04,
      bevelSegments: 5, curveSegments: 24
    };
    const shapes = [makeDigit2(), makeDigit0(), makeDigit2(), makeDigit7()];
    const xOffsets = [-1.52, -0.51, 0.51, 1.52];
    const zOffsets = [-0.14, 0.08, 0.08, -0.14];
    const yRots = [0.16, 0.05, -0.05, -0.16];
    const digitMeshes = [];
    shapes.forEach((shape, i) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      geo.center();
      const mesh = new THREE.Mesh(geo, digitMat);
      mesh.position.set(xOffsets[i], 0, zOffsets[i]);
      mesh.rotation.y = yRots[i];
      digitsGroup.add(mesh);
      digitMeshes.push(mesh);
    });
    digitsGroup.scale.setScalar(0.76);
    g.add(digitsGroup);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.012, 10, 80),
      new THREE.MeshBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: 0.38 }));
    haloRing.rotation.x = 1.28;
    g.add(haloRing);
    const fwPalette = [
      new THREE.Color(0xffe194), new THREE.Color(0xf6a4c7),
      new THREE.Color(0x9ac2ff), new THREE.Color(0xffffff)
    ];
    let nextFwTime = 0;
    g.userData.update = (t, isActive) => {
      digitMeshes.forEach((mesh, i) => {
        mesh.position.y = Math.sin(t * 1.6 + i * 0.7) * 0.08;
        mesh.rotation.x = Math.sin(t * 1.1 + i) * 0.06;
      });
      haloRing.rotation.z = t * 0.25;
      if (isActive && !reducedMotion && t > nextFwTime) {
        nextFwTime = t + 0.75 + Math.random() * 0.45;
        const worldAnchor = new THREE.Vector3();
        g.getWorldPosition(worldAnchor);
        const burstPos = new THREE.Vector3(
          worldAnchor.x + (Math.random() - 0.5) * 3.6,
          worldAnchor.y + (Math.random() - 0.1) * 1.8,
          worldAnchor.z - 1.2 - Math.random() * 1.5
        );
        spawnBurst(burstPos, 56, 0.085, fwPalette, 0.0014);
      }
    };
    return g;
  }

  function buildFinaleDiorama() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0xf4e4f8, emissive: 0x623a6c, emissiveIntensity: 0.45, metalness: 0.18,
        roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05
      }));
    g.add(core);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.72, 40, 40), createFresnelMaterial(0xffe1b4, 1.45)));
    const centerStar = new THREE.Mesh(createStarGeometry(4, 0.28, 0.075, 0.045),
      new THREE.MeshStandardMaterial({
        color: 0xfff0c4, emissive: 0xffc66e, emissiveIntensity: 1.6,
        metalness: 0.8, roughness: 0.12
      }));
    centerStar.position.z = 0.66;
    g.add(centerStar);
    const ringSpecs = [
      { r: 0.98, tube: 0.022, mat: goldMat, tilt: [0.5, 0.2, 0.1] },
      { r: 1.18, tube: 0.018, mat: roseGoldMat, tilt: [-0.6, 0.4, -0.3] },
      { r: 1.38, tube: 0.015, mat: goldMat, tilt: [1.1, -0.3, 0.5] }
    ];
    const rings = ringSpecs.map(spec => {
      const ringGroup = new THREE.Group();
      ringGroup.add(new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 16, 80), spec.mat));
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), pearlMat);
        bead.position.set(Math.cos(a) * spec.r, Math.sin(a) * spec.r, 0);
        ringGroup.add(bead);
      }
      ringGroup.rotation.set(...spec.tilt);
      g.add(ringGroup);
      return ringGroup;
    });
    const finaleLight = new THREE.PointLight(0xffcf88, 1.5, 5);
    finaleLight.position.set(0, 0.2, 1.2);
    g.add(finaleLight);
    g.userData.update = t => {
      g.position.y = Math.sin(t * 1.2) * 0.07;
      rings[0].rotation.x += 0.006; rings[0].rotation.y += 0.008;
      rings[1].rotation.y -= 0.007; rings[1].rotation.z += 0.005;
      rings[2].rotation.x -= 0.004; rings[2].rotation.z -= 0.006;
      centerStar.rotation.z = Math.sin(t * 1.4) * 0.15;
      centerStar.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06);
    };
    return g;
  }

  dioramas.push(
    buildSnowGlobeDiorama(),
    buildTreeDiorama(),
    buildLetterDiorama(),
    buildNewYearDiorama(),
    buildFinaleDiorama()
  );
  dioramas.forEach((d, idx) => {
    d.visible = idx === 0;
    anchorGroup.add(d);
  });

  function syncAnchor() {
    const activeSlide = slides[current];
    const spacer = activeSlide && activeSlide.querySelector('.hero-stage-spacer');
    if (!spacer) return;
    const rect = spacer.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const ndcX = (centerX / window.innerWidth) * 2 - 1;
    const ndcY = -(centerY / window.innerHeight) * 2 + 1;
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    anchorGroup.position.x = ndcX * (visW / 2);
    anchorGroup.position.y = ndcY * (visH / 2);
    const targetWorldHeight = (rect.height / window.innerHeight) * visH;
    const scale = THREE.MathUtils.clamp(targetWorldHeight / 3.05, 0.55, 1.38);
    anchorGroup.scale.setScalar(scale);
  }

  syncAnchor();
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(getPixelRatio());
    snowUniforms.uPixelRatio.value = getPixelRatio();
    syncAnchor();
  });

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  window.addEventListener('pointermove', e => {
    pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  const tapPalette = [
    new THREE.Color(0xffe1a6),
    new THREE.Color(0xf6abc8),
    new THREE.Color(0xffffff)
  ];
  window.addEventListener('pointerdown', e => {
    if (reducedMotion || e.target.closest('button')) return;
    const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    const worldPt = new THREE.Vector3(ndcX * (visW / 2), ndcY * (visH / 2), 1.5);
    spawnBurst(worldPt, 24, 0.055, tapPalette, 0.0012);
  }, { passive: true });

  function set3DTheme(isNewYear) {
    const targetVal = isNewYear ? 1 : 0;
    const targetRim = isNewYear ? new THREE.Color(0x88b4ff) : new THREE.Color(0xf6b0cd);
    const targetAccent = isNewYear ? new THREE.Color(0x84acff) : new THREE.Color(0xffb4cf);
    if (window.gsap && !reducedMotion) {
      gsap.to(snowUniforms.uNewYear, { value: targetVal, duration: 1.2, ease: 'power2.inOut' });
      gsap.to(rimLight.color, { r: targetRim.r, g: targetRim.g, b: targetRim.b, duration: 1.2 });
      gsap.to(accentLight.color, { r: targetAccent.r, g: targetAccent.g, b: targetAccent.b, duration: 1.2 });
    } else {
      snowUniforms.uNewYear.value = targetVal;
      rimLight.color.copy(targetRim);
      accentLight.color.copy(targetAccent);
    }
  }

  function transitionTo(oldIndex, newIndex, direction) {
    const outD = dioramas[oldIndex];
    const inD = dioramas[newIndex];
    if (!outD || !inD) return;
    if (window.gsap && !reducedMotion) {
      gsap.killTweensOf([outD.position, outD.rotation, outD.scale, inD.position, inD.rotation, inD.scale]);
      inD.visible = true;
      inD.position.set(direction * 4.5, 0, -2.8);
      inD.rotation.set(0, direction * -0.9, 0);
      inD.scale.setScalar(0.35);
      gsap.to(outD.position, {
        x: direction * -4.2, z: -2.4, duration: 0.68, ease: 'power3.inOut'
      });
      gsap.to(outD.rotation, { y: direction * 0.85, duration: 0.68, ease: 'power3.inOut' });
      gsap.to(outD.scale, {
        x: 0.25, y: 0.25, z: 0.25, duration: 0.68, ease: 'power3.inOut',
        onComplete: () => {
          outD.visible = false;
          outD.position.set(0, 0, 0);
          outD.rotation.set(0, 0, 0);
          outD.scale.setScalar(1);
        }
      });
      gsap.to(inD.position, {
        x: 0, z: 0, duration: 0.95, delay: 0.1, ease: 'power4.out'
      });
      gsap.to(inD.rotation, { y: 0, duration: 1.0, delay: 0.1, ease: 'power3.out' });
      gsap.to(inD.scale, {
        x: 1, y: 1, z: 1, duration: 0.95, delay: 0.1, ease: 'power4.out'
      });
    } else {
      outD.visible = false;
      inD.visible = true;
    }
  }

  let elapsed = 0;
  let lastFrameTime = performance.now();
  let animationFrame = 0;
  function animate() {
    animationFrame = requestAnimationFrame(animate);
    const now = performance.now();
    const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    if (!reducedMotion) elapsed += delta;
    const t = elapsed;
    snowUniforms.uTime.value = t;
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;
    camera.position.x = pointer.x * 0.35 + Math.sin(t * 0.35) * 0.08;
    camera.position.y = -pointer.y * 0.22 + Math.cos(t * 0.28) * 0.06;
    camera.lookAt(0, 0, 0);
    anchorGroup.rotation.y = pointer.x * 0.22;
    anchorGroup.rotation.x = pointer.y * 0.14;

    dioramas.forEach((d, idx) => {
      if (!reducedMotion && d.visible && d.userData.update) d.userData.update(t, idx === current);
    });

    const sAttr = sparkGeo.attributes.position;
    const cAttr = sparkGeo.attributes.color;
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (sparkLife[i] > 0) {
        sparkLife[i] -= 0.016 / sparkMaxLife[i];
        sparkVel[i].multiplyScalar(0.968);
        sparkVel[i].y -= sparkVel[i].gravity || 0.002;
        sparkPos[i * 3] += sparkVel[i].x;
        sparkPos[i * 3 + 1] += sparkVel[i].y;
        sparkPos[i * 3 + 2] += sparkVel[i].z;
        const fade = Math.max(0, sparkLife[i]);
        sparkCol[i * 3] *= fade > 0.85 ? 1 : 0.975;
        sparkCol[i * 3 + 1] *= fade > 0.85 ? 1 : 0.97;
        sparkCol[i * 3 + 2] *= fade > 0.85 ? 1 : 0.965;
        if (sparkLife[i] <= 0) sparkPos[i * 3 + 1] = 999;
      }
    }
    sAttr.needsUpdate = true;
    cAttr.needsUpdate = true;
    renderer.render(scene, camera);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    } else if (!animationFrame) {
      lastFrameTime = performance.now();
      animate();
    }
  });
  animate();

  return { setTheme: set3DTheme, transitionTo, syncAnchor };
}

stage3D = init3DStage();

if (window.gsap && !reducedMotion) {
  const firstCopy = document.querySelector('.slide.active .slide-copy');
  gsap.fromTo(firstCopy.children,
    { y: 24, autoAlpha: 0, filter: 'blur(9px)' },
    {
      y: 0,
      autoAlpha: 1,
      filter: 'blur(0px)',
      duration: 0.9,
      stagger: 0.11,
      delay: 0.18,
      ease: 'power3.out',
      clearProps: 'filter,transform'
    }
  );
}
