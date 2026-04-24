import * as THREE                from 'three';
import { OrbitControls }         from 'three/addons/controls/OrbitControls.js';
import { ARButton }              from 'three/addons/webxr/ARButton.js';
import { RoundedBoxGeometry }    from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment }       from 'three/addons/environments/RoomEnvironment.js';

// ── Renderer ─────────────────────────────────────────────────────
const canvas   = document.getElementById('threeCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled  = true;
renderer.shadowMap.type     = THREE.PCFSoftShadowMap;
renderer.toneMapping        = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace   = THREE.SRGBColorSpace;
renderer.xr.enabled         = true;

// ── Scene + environment map ───────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f3ef);

const pmrem   = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
pmrem.dispose();

// ── Camera + controls ─────────────────────────────────────────────
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
camera.position.set(0, 1.4, 5.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping   = true;
controls.dampingFactor   = 0.06;
controls.minDistance     = 1.8;
controls.maxDistance     = 9;
controls.maxPolarAngle   = Math.PI / 2.08;
controls.target.set(0, 0.7, 0);
controls.update();

// ── Lighting ──────────────────────────────────────────────────────
const ambient = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xfff8f0, 2.2);
key.position.set(-3, 8, 5);
key.castShadow = true;
key.shadow.mapSize.setScalar(2048);
key.shadow.camera.near = 1;
key.shadow.camera.far  = 25;
key.shadow.camera.left = key.shadow.camera.bottom = -5;
key.shadow.camera.right = key.shadow.camera.top   = 5;
key.shadow.bias = -0.001;
scene.add(key);

const fill = new THREE.DirectionalLight(0xf0f4ff, 0.9);
fill.position.set(6, 3, -2);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffffff, 0.45);
rim.position.set(0, 5, -7);
scene.add(rim);

// ── Floor ─────────────────────────────────────────────────────────
const floorMat = new THREE.MeshPhysicalMaterial({
  color: 0xeceae5,
  roughness: 0.35,
  metalness: 0.0,
  reflectivity: 0.15
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ── Helpers ───────────────────────────────────────────────────────
function mkMesh(geo, mat, castShadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow    = castShadow;
  m.receiveShadow = true;
  return m;
}
function rbox(w, h, d, seg = 3, r = 0.03) {
  return new RoundedBoxGeometry(w, h, d, seg, r);
}

// ── Wood grain canvas texture ─────────────────────────────────────
function makeWoodTex(baseHex, grainHex) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 28; i++) {
    const y = i * 19 + Math.random() * 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      130, y + (Math.random() - 0.5) * 7,
      380, y + (Math.random() - 0.5) * 7,
      512, y + (Math.random() - 0.5) * 9
    );
    ctx.lineWidth  = 0.5 + Math.random() * 0.8;
    ctx.globalAlpha = 0.06 + Math.random() * 0.1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

// ── Sofa ──────────────────────────────────────────────────────────
const sofaGroup = new THREE.Group();

// ·· Materials ····················
const upholMat = new THREE.MeshPhysicalMaterial({
  color: 0x4a5a7a,
  roughness: 0.92,
  metalness: 0.0,
  sheen: 1.0,
  sheenRoughness: 0.88,
  sheenColor: new THREE.Color(0x6070a0)
});
const sofaFrameMat = new THREE.MeshPhysicalMaterial({
  color: 0x2a2420,
  roughness: 0.88,
  metalness: 0.0
});
const sofaLegMat = new THREE.MeshPhysicalMaterial({
  color: 0x5c3d20,
  roughness: 0.65,
  metalness: 0.0
});

// ·· Base platform ·················
const base = mkMesh(rbox(2.44, 0.14, 0.98, 3, 0.02), sofaFrameMat);
base.position.set(0, 0.07, 0);
sofaGroup.add(base);

// ·· Seat platform ·················
const seat = mkMesh(rbox(2.40, 0.22, 0.94, 3, 0.02), sofaFrameMat);
seat.position.set(0, 0.25, 0);
sofaGroup.add(seat);

// ·· 3 seat cushions (with gaps for realism) ··
const cW = 0.71, cGap = 0.025;
[-0.735 - cGap, 0, 0.735 + cGap].forEach(x => {
  const c = mkMesh(rbox(cW, 0.21, 0.83, 4, 0.06), upholMat.clone());
  c.position.set(x, 0.47, 0.03);
  sofaGroup.add(c);
});

// ·· Backrest structure ············
const backFrame = mkMesh(rbox(2.44, 0.80, 0.19, 3, 0.02), sofaFrameMat);
backFrame.position.set(0, 0.80, -0.40);
sofaGroup.add(backFrame);

// ·· 3 back cushions ···············
[-0.735 - cGap, 0, 0.735 + cGap].forEach(x => {
  const bc = mkMesh(rbox(0.70, 0.60, 0.17, 4, 0.06), upholMat.clone());
  bc.position.set(x, 0.78, -0.30);
  sofaGroup.add(bc);
});

// ·· Armrests ·····················
[-1.195, 1.195].forEach(x => {
  const arm = mkMesh(rbox(0.22, 0.58, 0.96, 4, 0.04), upholMat.clone());
  arm.position.set(x, 0.50, 0);
  sofaGroup.add(arm);

  const armTop = mkMesh(rbox(0.26, 0.07, 1.0, 3, 0.03), upholMat.clone());
  armTop.position.set(x, 0.825, 0.01);
  sofaGroup.add(armTop);
});

// ·· Legs (tapered cylinders) ·····
[[-0.98, -0.39], [0.98, -0.39], [-0.98, 0.38], [0.98, 0.38]].forEach(([lx, lz]) => {
  const leg = mkMesh(new THREE.CylinderGeometry(0.028, 0.022, 0.21, 8), sofaLegMat);
  leg.position.set(lx, 0.105, lz);
  sofaGroup.add(leg);
});

sofaGroup.position.y = 0.105;
scene.add(sofaGroup);

// ── Wardrobe ──────────────────────────────────────────────────────
const wardrobeGroup = new THREE.Group();
wardrobeGroup.visible = false;

// ·· Materials ····················
const oakTex   = makeWoodTex('#c8a97e', '#a07040');
const woodMat  = new THREE.MeshPhysicalMaterial({
  color: 0xd4b890,
  roughness: 0.72,
  metalness: 0.0,
  map: oakTex
});
const doorMat  = new THREE.MeshPhysicalMaterial({
  color: 0xd4b890,
  roughness: 0.68,
  metalness: 0.0,
  map: oakTex
});
const brassHdl = new THREE.MeshPhysicalMaterial({
  color: 0xd4af50,
  roughness: 0.12,
  metalness: 0.95,
  clearcoat: 0.4
});

// ·· Cabinet body ·················
const body = mkMesh(new THREE.BoxGeometry(1.80, 2.20, 0.60), woodMat);
body.position.set(0, 1.10, 0);
wardrobeGroup.add(body);

// ·· Doors (with thin inset panel detail) ·
[-0.455, 0.455].forEach(x => {
  const door = mkMesh(new THREE.BoxGeometry(0.855, 2.04, 0.042), doorMat.clone());
  door.position.set(x, 1.10, 0.321);
  wardrobeGroup.add(door);

  // Inset panel frame
  const inset = mkMesh(new THREE.BoxGeometry(0.70, 1.72, 0.006), woodMat.clone());
  inset.material.color.multiplyScalar(0.93);
  inset.position.set(x, 1.08, 0.345);
  wardrobeGroup.add(inset);

  // Handle
  const hdl = mkMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 12), brassHdl);
  hdl.rotation.z = Math.PI / 2;
  hdl.position.set(x > 0 ? x - 0.19 : x + 0.19, 1.08, 0.36);
  wardrobeGroup.add(hdl);

  // Handle caps
  [-0.12, 0.12].forEach(dx => {
    const cap = mkMesh(new THREE.SphereGeometry(0.018, 8, 8), brassHdl);
    cap.position.set((x > 0 ? x - 0.19 : x + 0.19) + dx, 1.08, 0.36);
    wardrobeGroup.add(cap);
  });
});

// ·· Crown moulding ···············
const crown = mkMesh(rbox(1.90, 0.09, 0.65, 2, 0.01), woodMat.clone());
crown.material.color.multiplyScalar(0.92);
crown.position.set(0, 2.245, 0);
wardrobeGroup.add(crown);

// ·· Plinth ·······················
const plinth = mkMesh(new THREE.BoxGeometry(1.84, 0.07, 0.62), woodMat.clone());
plinth.material.color.multiplyScalar(0.90);
plinth.position.set(0, 0.035, 0);
wardrobeGroup.add(plinth);

// ·· Legs (metal) ·················
[[-0.82, -0.25], [0.82, -0.25], [-0.82, 0.25], [0.82, 0.25]].forEach(([lx, lz]) => {
  const leg = mkMesh(new THREE.CylinderGeometry(0.035, 0.03, 0.10, 8), brassHdl);
  leg.position.set(lx, 0.05, lz);
  wardrobeGroup.add(leg);
});

// ·· Middle gap seam (centre line detail) ·
const seam = mkMesh(new THREE.BoxGeometry(0.008, 2.04, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x1a1610, roughness: 1 }));
seam.position.set(0, 1.10, 0.322);
wardrobeGroup.add(seam);

scene.add(wardrobeGroup);

// ── Camera presets ────────────────────────────────────────────────
let targetPos = new THREE.Vector3(0, 1.4, 5.2);
let targetTgt = new THREE.Vector3(0, 0.72, 0);

// ── AR reticle ────────────────────────────────────────────────────
const reticleGeo = new THREE.RingGeometry(0.12, 0.17, 32);
reticleGeo.rotateX(-Math.PI / 2);
const reticle = new THREE.Mesh(
  reticleGeo,
  new THREE.MeshBasicMaterial({ color: 0x9b7d57, side: THREE.DoubleSide })
);
reticle.visible = false;
scene.add(reticle);

let hitTestSrc = null;

renderer.xr.addEventListener('sessionstart', () => {
  controls.enabled = false;
  const session = renderer.xr.getSession();
  session.requestReferenceSpace('viewer').then(ref => {
    session.requestHitTestSource({ space: ref }).then(src => { hitTestSrc = src; });
  });
  session.addEventListener('end', () => {
    hitTestSrc = null; reticle.visible = false; controls.enabled = true;
  });
});

renderer.domElement.addEventListener('click', () => {
  if (renderer.xr.isPresenting && reticle.visible) {
    const active = sofaGroup.visible ? sofaGroup : wardrobeGroup;
    active.position.setFromMatrixPosition(reticle.matrix);
    reticle.visible = false;
  }
});

// ── Resize ────────────────────────────────────────────────────────
function resize() {
  const w = canvas.parentElement.clientWidth;
  const h = canvas.parentElement.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);
resize();

// ── Render loop ───────────────────────────────────────────────────
renderer.setAnimationLoop((_, frame) => {
  camera.position.lerp(targetPos, 0.07);
  controls.target.lerp(targetTgt, 0.07);
  controls.update();

  if (frame && hitTestSrc) {
    const ref  = renderer.xr.getReferenceSpace();
    const hits = frame.getHitTestResults(hitTestSrc);
    reticle.visible = hits.length > 0;
    if (hits.length) {
      reticle.matrix.fromArray(hits[0].getPose(ref).transform.matrix);
    }
  }
  renderer.render(scene, camera);
});

// Hide loading overlay
const loadOverlay = document.getElementById('cfgLoading');
if (loadOverlay) requestAnimationFrame(() => requestAnimationFrame(() => loadOverlay.classList.add('done')));

// ── Panel wiring ──────────────────────────────────────────────────

// Furniture switcher
document.querySelectorAll('.furn-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.furn;
    document.querySelectorAll('.furn-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const isSofa = t === 'sofa';
    sofaGroup.visible     = isSofa;
    wardrobeGroup.visible = !isSofa;

    document.getElementById('sofaControls').style.display     = isSofa ? '' : 'none';
    document.getElementById('wardrobeControls').style.display  = isSofa ? 'none' : '';

    document.getElementById('canvasBadge').textContent =
      isSofa ? 'Luxury 3-Seater Sofa' : 'Fitted Wardrobe';

    targetPos = isSofa
      ? new THREE.Vector3(0, 1.4, 5.2)
      : new THREE.Vector3(0, 1.65, 4.5);
    targetTgt = isSofa
      ? new THREE.Vector3(0, 0.72, 0)
      : new THREE.Vector3(0, 1.1, 0);
  });
});

// ── Upholstery colour presets ─────────────────────────────────────
const upholPresets = [
  { hex: 0x4a5a7a, sheen: 0x6070a0, r: 0.92, name: 'Midnight Navy' },
  { hex: 0x7a3318, sheen: 0x9a5030, r: 0.38, name: 'Cognac Leather' },
  { hex: 0x8c8070, sheen: 0xaaa090, r: 0.82, name: 'Stone Linen' },
  { hex: 0x4a6741, sheen: 0x607a55, r: 0.88, name: 'Sage Velvet' },
  { hex: 0xd4c5b0, sheen: 0xe0d5c5, r: 0.90, name: 'Ivory Boucle' },
  { hex: 0x2e2018, sheen: 0x504030, r: 0.32, name: 'Espresso Leather' }
];

function applyUpholstery(preset) {
  sofaGroup.children.forEach(child => {
    if (child.material && child.material.sheen !== undefined) {
      child.material.color.setHex(preset.hex);
      child.material.roughness = preset.r;
      child.material.sheen = preset.r > 0.6 ? 1.0 : 0.0;
      child.material.sheenColor.setHex(preset.sheen);
      child.material.clearcoat = preset.r < 0.5 ? 0.35 : 0.0;
      child.material.clearcoatRoughness = 0.45;
      child.material.needsUpdate = true;
    }
  });
}

document.querySelectorAll('[data-uph]').forEach(el => {
  el.addEventListener('click', () => {
    const p = upholPresets[+el.dataset.uph];
    applyUpholstery(p);
    document.querySelectorAll('[data-uph]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// Material texture pills
const matRoughness = { velvet: 0.92, leather: 0.34, linen: 0.80, boucle: 0.95 };
document.querySelectorAll('[data-mat]').forEach(el => {
  el.addEventListener('click', () => {
    const r = matRoughness[el.dataset.mat] ?? 0.85;
    sofaGroup.children.forEach(child => {
      if (child.material && child.material.sheen !== undefined) {
        child.material.roughness = r;
        child.material.sheen     = r > 0.6 ? 1.0 : 0.0;
        child.material.clearcoat = r < 0.5 ? 0.35 : 0.0;
        child.material.needsUpdate = true;
      }
    });
    document.querySelectorAll('[data-mat]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Wood finish presets ───────────────────────────────────────────
const woodPresets = [
  { base: '#c8a97e', grain: '#a07040', hex: 0xd4b890, r: 0.72 },
  { base: '#3d2010', grain: '#1e0e06', hex: 0x4a2818, r: 0.68 },
  { base: '#f2f0ee', grain: '#d8d5d0', hex: 0xf5f3f0, r: 0.08 },
  { base: '#2a2a2a', grain: '#1a1a1a', hex: 0x2e2e2e, r: 0.92 },
  { base: '#7a5c3a', grain: '#5a3c1a', hex: 0x8a6848, r: 0.70 }
];

function applyWood(preset) {
  const tex = makeWoodTex(preset.base, preset.grain);
  wardrobeGroup.children.forEach(child => {
    if (child.material && child.material !== brassHdl &&
        child.material.metalness < 0.5) {
      child.material.color.setHex(preset.hex);
      child.material.roughness = preset.r;
      if (child.material.map !== undefined) child.material.map = tex;
      child.material.needsUpdate = true;
    }
  });
}

document.querySelectorAll('[data-wood]').forEach(el => {
  el.addEventListener('click', () => {
    applyWood(woodPresets[+el.dataset.wood]);
    document.querySelectorAll('[data-wood]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// Handle finish
const handleFinish = {
  brass:  { hex: 0xd4af50, r: 0.12, m: 0.95 },
  chrome: { hex: 0xd8d8d8, r: 0.05, m: 0.98 },
  matte:  { hex: 0x2a2a2a, r: 0.80, m: 0.50 }
};
document.querySelectorAll('[data-hdl]').forEach(el => {
  el.addEventListener('click', () => {
    const f = handleFinish[el.dataset.hdl];
    brassHdl.color.setHex(f.hex);
    brassHdl.roughness  = f.r;
    brassHdl.metalness  = f.m;
    brassHdl.needsUpdate = true;
    document.querySelectorAll('[data-hdl]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Quote button ──────────────────────────────────────────────────
document.getElementById('quoteBtn')?.addEventListener('click', () => {
  const item  = sofaGroup.visible ? 'Luxury 3-Seater Sofa' : 'Fitted Wardrobe';
  const color = document.querySelector('[data-uph].active')?.dataset.name ||
                document.querySelector('[data-wood].active')?.dataset.name || 'Custom';
  alert(`Quote request received!\n\nItem: ${item}\nSelected finish: ${color}\n\nOur design team will contact you within 24 hours to discuss your requirements and provide a detailed quote.`);
});

// ── AR setup ──────────────────────────────────────────────────────
const arArea = document.getElementById('arArea');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-ar').then(ok => {
    const btn = ok
      ? ARButton.createButton(renderer, { requiredFeatures: ['hit-test'] })
      : (() => {
          const b = document.createElement('button');
          b.disabled  = true;
          b.innerHTML = '📱 AR — mobile only';
          return b;
        })();
    btn.className = 'ar-trigger';
    arArea.prepend(btn);
  });
} else {
  const b = document.createElement('button');
  b.className = 'ar-trigger';
  b.disabled  = true;
  b.innerHTML = '📱 AR — open on mobile';
  arArea.prepend(b);
}

// ── Hide hint after first touch ───────────────────────────────────
renderer.domElement.addEventListener('pointerdown', () => {
  setTimeout(() => document.getElementById('canvasHint')?.classList.add('gone'), 1500);
}, { once: true });
