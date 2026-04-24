import * as THREE             from 'three';
import { OrbitControls }      from 'three/addons/controls/OrbitControls.js';
import { ARButton }           from 'three/addons/webxr/ARButton.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment }    from 'three/addons/environments/RoomEnvironment.js';

// ─────────────────────────────────────────────────────────────────
// RENDERER
// ─────────────────────────────────────────────────────────────────
const canvas   = document.getElementById('threeCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled   = true;
renderer.shadowMap.type      = THREE.PCFSoftShadowMap;
renderer.toneMapping         = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace    = THREE.SRGBColorSpace;
renderer.xr.enabled          = true;

// ─────────────────────────────────────────────────────────────────
// SCENE + ENVIRONMENT
// ─────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3f1ed);

const pmrem   = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment         = pmrem.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.9;
pmrem.dispose();

// ─────────────────────────────────────────────────────────────────
// CAMERA + CONTROLS
// ─────────────────────────────────────────────────────────────────
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
camera.position.set(0, 1.45, 5.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping  = true;
controls.dampingFactor  = 0.055;
controls.minDistance    = 1.6;
controls.maxDistance    = 9;
controls.maxPolarAngle  = Math.PI / 2.05;
controls.target.set(0, 0.75, 0);
controls.update();

// ─────────────────────────────────────────────────────────────────
// LIGHTING  (3-point + env)
// ─────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0xffffff, 0.45));

const key = new THREE.DirectionalLight(0xfff8ef, 2.4);
key.position.set(-3.5, 9, 5);
key.castShadow = true;
key.shadow.mapSize.setScalar(2048);
key.shadow.camera.near = 1;
key.shadow.camera.far  = 22;
key.shadow.camera.left = key.shadow.camera.bottom = -5;
key.shadow.camera.right = key.shadow.camera.top   =  5;
key.shadow.bias         = -0.0008;
key.shadow.normalBias   = 0.02;
scene.add(key);

const fill = new THREE.DirectionalLight(0xedf2ff, 1.0);
fill.position.set(7, 4, -2);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffffff, 0.5);
rim.position.set(0, 6, -8);
scene.add(rim);

// ─────────────────────────────────────────────────────────────────
// PROCEDURAL TEXTURES
// ─────────────────────────────────────────────────────────────────

/** Woven fabric – subtle plain-weave interlace + pixel noise */
function makeFabricTex(cssHex, weaveAlpha = 0.045, noiseAmt = 10) {
  const cv  = document.createElement('canvas');
  cv.width  = cv.height = 512;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = cssHex;
  ctx.fillRect(0, 0, 512, 512);

  // Plain-weave pattern – alternating over/under threads
  const pitch = 5;
  for (let row = 0; row < 512 / pitch; row++) {
    for (let col = 0; col < 512 / pitch; col++) {
      const px = col * pitch;
      const py = row * pitch;
      const isEven = (row + col) % 2 === 0;
      ctx.fillStyle = isEven
        ? `rgba(255,255,255,${weaveAlpha})`
        : `rgba(0,0,0,${weaveAlpha * 0.8})`;
      ctx.fillRect(px, py, pitch - 1, pitch - 1);
    }
  }

  // Per-pixel noise for natural variance
  const id = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (Math.random() - 0.5) * noiseAmt;
    id.data[i]     = Math.min(255, Math.max(0, id.data[i]     + n));
    id.data[i + 1] = Math.min(255, Math.max(0, id.data[i + 1] + n));
    id.data[i + 2] = Math.min(255, Math.max(0, id.data[i + 2] + n));
  }
  ctx.putImageData(id, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  return tex;
}

/** Leather – pore grain dots + fine horizontal crease lines */
function makeLeatherTex(cssHex) {
  const cv  = document.createElement('canvas');
  cv.width  = cv.height = 512;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = cssHex;
  ctx.fillRect(0, 0, 512, 512);

  // Grain pores
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 0.4 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0,0,0,${0.015 + Math.random() * 0.05})`;
    ctx.fill();
  }
  // Fine surface lines
  for (let i = 0; i < 14; i++) {
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      128, y + (Math.random() - 0.5) * 6,
      384, y + (Math.random() - 0.5) * 6,
      512, y + (Math.random() - 0.5) * 8
    );
    ctx.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.04})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

/** Wood grain – layered curves, colour-band variation, subtle knot hints */
function makeWoodTex(cfg) {
  const cv  = document.createElement('canvas');
  cv.width  = 512;
  cv.height = 1024;
  const ctx = cv.getContext('2d');

  // Base grain gradient (centre lighter)
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0,    cfg.shadow);
  grad.addColorStop(0.25, cfg.base);
  grad.addColorStop(0.75, cfg.base);
  grad.addColorStop(1,    cfg.shadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Alternating colour bands
  for (let i = 0; i < 22; i++) {
    const y = i * 48 + Math.random() * 18;
    const bGrad = ctx.createLinearGradient(0, y, 0, y + 38);
    bGrad.addColorStop(0, `rgba(0,0,0,0)`);
    bGrad.addColorStop(0.4, `rgba(0,0,0,${0.025 + Math.random() * 0.03})`);
    bGrad.addColorStop(1, `rgba(0,0,0,0)`);
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, y, 512, 38);
  }

  // Fine grain lines
  for (let i = 0; i < 55; i++) {
    const y = i * 19 + Math.random() * 9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      110 + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 8,
      400 + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 8,
      512, y + (Math.random() - 0.5) * 10
    );
    ctx.strokeStyle = cfg.grain;
    ctx.lineWidth   = 0.3 + Math.random() * 1.0;
    ctx.globalAlpha = 0.04 + Math.random() * 0.11;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

/** Light oak showroom floor */
function makeFloorTex() {
  const cv  = document.createElement('canvas');
  cv.width  = 1024; cv.height = 256;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = '#e9e5de';
  ctx.fillRect(0, 0, 1024, 256);

  const plankH = 63;
  for (let p = 0; p < 4; p++) {
    const py = p * (plankH + 1) + 1;
    const alpha = 0.03 + Math.random() * 0.04;
    ctx.fillStyle = `rgba(${p % 2 === 0 ? '200,185,165' : '180,165,145'},${alpha})`;
    ctx.fillRect(0, py, 1024, plankH);
    // grain on this plank
    for (let g = 0; g < 18; g++) {
      const gx = Math.random() * 1024;
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx + (Math.random() - 0.5) * 40, py + plankH);
      ctx.strokeStyle = `rgba(130,100,70,${0.02 + Math.random() * 0.03})`;
      ctx.lineWidth = 0.5 + Math.random() * 0.8;
      ctx.stroke();
    }
    // joint
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, py + plankH, 1024, 1);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

// ─────────────────────────────────────────────────────────────────
// FLOOR
// ─────────────────────────────────────────────────────────────────
const floorTex = makeFloorTex();
const floorMat = new THREE.MeshPhysicalMaterial({
  map:          floorTex,
  color:        0xf0ede7,
  roughness:    0.40,
  metalness:    0.0,
  reflectivity: 0.18
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ─────────────────────────────────────────────────────────────────
// CONTACT SHADOW helper
// ─────────────────────────────────────────────────────────────────
function makeContactShadow(w, d, opacity) {
  const cv  = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0,   `rgba(0,0,0,${opacity})`);
  grd.addColorStop(0.6, `rgba(0,0,0,${opacity * 0.4})`);
  grd.addColorStop(1,   'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 256);
  const mat  = new THREE.MeshBasicMaterial({
    map:         new THREE.CanvasTexture(cv),
    transparent: true,
    depthWrite:  false
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.001;
  return m;
}

// ─────────────────────────────────────────────────────────────────
// MESH HELPER
// ─────────────────────────────────────────────────────────────────
function mk(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function rbox(w, h, d, seg = 3, r = 0.025) {
  return new RoundedBoxGeometry(w, h, d, seg, r);
}

// ─────────────────────────────────────────────────────────────────
// UPHOLSTERY PRESETS  (colour → texture pairing)
// ─────────────────────────────────────────────────────────────────
const UPHOL_PRESETS = [
  { label: 'Midnight Navy',     hex: 0x2e3a5a, cssHex: '#2e3a5a', sheen: 0x4a5882, r: 0.91, isLeather: false },
  { label: 'Cognac Leather',    hex: 0x7a3318, cssHex: '#7a3318', sheen: 0x9a5030, r: 0.40, isLeather: true  },
  { label: 'Stone Linen',       hex: 0x8c8070, cssHex: '#8c8070', sheen: 0xaaa090, r: 0.83, isLeather: false },
  { label: 'Sage Velvet',       hex: 0x4a6741, cssHex: '#4a6741', sheen: 0x607a55, r: 0.90, isLeather: false },
  { label: 'Ivory Boucle',      hex: 0xd4c5b0, cssHex: '#d4c5b0', sheen: 0xe0d5c5, r: 0.92, isLeather: false },
  { label: 'Espresso Leather',  hex: 0x2e2018, cssHex: '#2e2018', sheen: 0x504030, r: 0.35, isLeather: true  }
];

// Cache textures lazily
const texCache = {};
function getUpholTex(preset) {
  if (!texCache[preset.label]) {
    texCache[preset.label] = preset.isLeather
      ? makeLeatherTex(preset.cssHex)
      : makeFabricTex(preset.cssHex);
  }
  return texCache[preset.label];
}

// ─────────────────────────────────────────────────────────────────
// SOFA
// ─────────────────────────────────────────────────────────────────
const sofaGroup = new THREE.Group();

// Materials
const upholMat = new THREE.MeshPhysicalMaterial({
  color:          0x2e3a5a,
  roughness:      0.91,
  metalness:      0.0,
  sheen:          1.0,
  sheenRoughness: 0.88,
  sheenColor:     new THREE.Color(0x4a5882),
  map:            makeFabricTex('#2e3a5a')
});
const frameMat = new THREE.MeshPhysicalMaterial({
  color:     0x221e1a,
  roughness: 0.92,
  metalness: 0.0
});
const legMat = new THREE.MeshPhysicalMaterial({
  color:        0x4a3318,
  roughness:    0.60,
  metalness:    0.0,
  map:          makeWoodTex({ base: '#5c3e22', shadow: '#3a2510', grain: 'rgba(0,0,0,1)' })
});
const weltMat = new THREE.MeshPhysicalMaterial({
  color:     0x1a1410,
  roughness: 0.95,
  metalness: 0.0
});

// ·· Plinth / base ············································
const sofa_base = mk(rbox(2.46, 0.10, 0.98, 2, 0.01), frameMat);
sofa_base.position.set(0, 0.05, 0);
sofaGroup.add(sofa_base);

// ·· Seat platform ············································
const sofa_seat = mk(rbox(2.42, 0.22, 0.97, 3, 0.015), frameMat);
sofa_seat.position.set(0, 0.21, 0);
sofaGroup.add(sofa_seat);

// ·· 3 seat cushions + piping welt ····························
const CW = 0.724, CG = 0.022; // cushion width, gap
[-0.746 - CG, 0, 0.746 + CG].forEach(x => {
  // Cushion body — slightly flattened on bottom (scaled)
  const c = mk(rbox(CW, 0.23, 0.86, 4, 0.07), upholMat.clone());
  c.position.set(x, 0.445, 0.02);
  c.scale.y = 0.92; // slight compression = sat-on look
  sofaGroup.add(c);

  // Welt — front and back base edges of each cushion
  [0.43, -0.43].forEach(z => {
    const w = mk(new THREE.BoxGeometry(CW - 0.01, 0.014, 0.016), weltMat);
    w.position.set(x, 0.337, z);
    sofaGroup.add(w);
  });
  // Welt — left and right sides
  [-CW / 2, CW / 2].forEach(dx => {
    const w = mk(new THREE.BoxGeometry(0.016, 0.014, 0.84), weltMat);
    w.position.set(x + dx, 0.337, 0.02);
    sofaGroup.add(w);
  });
});

// ·· Backrest structure ·······································
const sofa_back = mk(rbox(2.46, 0.76, 0.20, 3, 0.015), frameMat);
sofa_back.position.set(0, 0.78, -0.385);
sofaGroup.add(sofa_back);

// ·· 3 back cushions + piping ·································
[-0.746 - CG, 0, 0.746 + CG].forEach(x => {
  const bc = mk(rbox(CW, 0.62, 0.19, 4, 0.07), upholMat.clone());
  bc.position.set(x, 0.76, -0.275);
  sofaGroup.add(bc);

  // Side welts
  [-CW / 2, CW / 2].forEach(dx => {
    const w = mk(new THREE.BoxGeometry(0.016, 0.60, 0.014), weltMat);
    w.position.set(x + dx, 0.76, -0.275);
    sofaGroup.add(w);
  });
});

// ·· Armrests ·················································
[-1.21, 1.21].forEach(sx => {
  // Main arm body
  const arm = mk(rbox(0.21, 0.54, 0.99, 4, 0.04), upholMat.clone());
  arm.position.set(sx, 0.48, 0.0);
  sofaGroup.add(arm);

  // Padded top cap (slightly wider, very rounded)
  const cap = mk(rbox(0.25, 0.065, 1.01, 3, 0.025), upholMat.clone());
  cap.position.set(sx, 0.77, 0.0);
  sofaGroup.add(cap);

  // Welt under cap
  const cw = mk(new THREE.BoxGeometry(0.21 - 0.01, 0.014, 0.97), weltMat);
  cw.position.set(sx, 0.738, 0.0);
  sofaGroup.add(cw);
});

// ·· Legs – slender tapered (luxury Minotti style) ············
[[-1.00, -0.40], [1.00, -0.40], [-1.00, 0.40], [1.00, 0.40]].forEach(([lx, lz]) => {
  const leg = mk(new THREE.CylinderGeometry(0.022, 0.015, 0.22, 10), legMat);
  leg.position.set(lx, 0.11, lz);
  sofaGroup.add(leg);
});

sofaGroup.position.y = 0.11;
scene.add(sofaGroup);

// Contact shadow for sofa
const sofaShadow = makeContactShadow(3.0, 1.3, 0.32);
scene.add(sofaShadow);

// ─────────────────────────────────────────────────────────────────
// WARDROBE
// ─────────────────────────────────────────────────────────────────
const wardrobeGroup = new THREE.Group();
wardrobeGroup.visible = false;

// Materials
const oakCfg = { base: '#c8a97e', shadow: '#a07848', grain: 'rgba(0,0,0,1)' };
const woodMat = new THREE.MeshPhysicalMaterial({
  color:     0xd0b182,
  roughness: 0.68,
  metalness: 0.0,
  map:       makeWoodTex(oakCfg)
});
const doorMat = new THREE.MeshPhysicalMaterial({
  color:     0xd4b688,
  roughness: 0.65,
  metalness: 0.0,
  map:       makeWoodTex(oakCfg)
});
const brassMat = new THREE.MeshPhysicalMaterial({
  color:     0xd4af50,
  roughness: 0.10,
  metalness: 0.95,
  clearcoat: 0.5,
  clearcoatRoughness: 0.08
});
const edgeMat = new THREE.MeshPhysicalMaterial({
  color:     0x1e1a14,
  roughness: 1.0,
  metalness: 0.0
});

// ·· Cabinet carcass ··········································
const w_body = mk(new THREE.BoxGeometry(1.80, 2.20, 0.59), woodMat);
w_body.position.set(0, 1.10, 0);
wardrobeGroup.add(w_body);

// ·· Doors ····················································
[-0.454, 0.454].forEach(x => {
  // Door slab
  const door = mk(new THREE.BoxGeometry(0.856, 2.045, 0.040), doorMat.clone());
  door.position.set(x, 1.10, 0.315);
  wardrobeGroup.add(door);

  // Recessed panel (creates depth / shadow illusion)
  const inset = mk(new THREE.BoxGeometry(0.68, 1.78, 0.008), doorMat.clone());
  inset.material = inset.material.clone();
  inset.material.color.multiplyScalar(0.90);
  inset.position.set(x, 1.06, 0.339);
  wardrobeGroup.add(inset);

  // Panel bead moulding (thin raised frame around inset)
  const bead = mk(new THREE.BoxGeometry(0.72, 1.82, 0.008), doorMat.clone());
  bead.material = bead.material.clone();
  bead.material.color.multiplyScalar(1.04);
  bead.position.set(x, 1.06, 0.337);
  wardrobeGroup.add(bead);

  // Bar handle – elegant long vertical brass bar
  const bar = mk(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 12), brassMat);
  bar.position.set(x > 0 ? x - 0.195 : x + 0.195, 1.06, 0.360);
  wardrobeGroup.add(bar);

  // Handle end caps
  [-0.17, 0.17].forEach(dy => {
    const cap = mk(new THREE.SphereGeometry(0.019, 10, 10), brassMat);
    cap.position.set(bar.position.x, 1.06 + dy, 0.360);
    wardrobeGroup.add(cap);
  });
});

// ·· Centre seam ··············································
const seam = mk(new THREE.BoxGeometry(0.007, 2.045, 0.044), edgeMat);
seam.position.set(0, 1.10, 0.316);
wardrobeGroup.add(seam);

// ·· Top crown moulding ·······································
const crown = mk(rbox(1.83, 0.085, 0.635, 2, 0.008), woodMat.clone());
crown.material = crown.material.clone();
crown.material.color.multiplyScalar(0.93);
crown.position.set(0, 2.243, 0);
wardrobeGroup.add(crown);

// Crown shadow line
const crownLine = mk(new THREE.BoxGeometry(1.84, 0.006, 0.64), edgeMat);
crownLine.position.set(0, 2.198, 0);
wardrobeGroup.add(crownLine);

// ·· Plinth ···················································
const plinth = mk(new THREE.BoxGeometry(1.84, 0.065, 0.62), woodMat.clone());
plinth.material = plinth.material.clone();
plinth.material.color.multiplyScalar(0.88);
plinth.position.set(0, 0.033, 0);
wardrobeGroup.add(plinth);

// ·· Legs (short brass feet) ··································
[[-0.82, -0.24], [0.82, -0.24], [-0.82, 0.24], [0.82, 0.24]].forEach(([lx, lz]) => {
  const leg = mk(new THREE.CylinderGeometry(0.032, 0.026, 0.09, 10), brassMat);
  leg.position.set(lx, 0.045, lz);
  wardrobeGroup.add(leg);
});

scene.add(wardrobeGroup);

const wardrobeShadow = makeContactShadow(2.2, 0.72, 0.28);
wardrobeShadow.visible = false;
scene.add(wardrobeShadow);

// ─────────────────────────────────────────────────────────────────
// CAMERA TARGETS
// ─────────────────────────────────────────────────────────────────
let targetPos = new THREE.Vector3(0, 1.45, 5.4);
let targetTgt = new THREE.Vector3(0, 0.75, 0);

// ─────────────────────────────────────────────────────────────────
// AR RETICLE
// ─────────────────────────────────────────────────────────────────
const ring = new THREE.RingGeometry(0.12, 0.17, 32);
ring.rotateX(-Math.PI / 2);
const reticle = new THREE.Mesh(
  ring,
  new THREE.MeshBasicMaterial({ color: 0x9b7d57, side: THREE.DoubleSide })
);
reticle.visible = false;
scene.add(reticle);

let hitSrc = null;
renderer.xr.addEventListener('sessionstart', () => {
  controls.enabled = false;
  const sess = renderer.xr.getSession();
  sess.requestReferenceSpace('viewer').then(ref => {
    sess.requestHitTestSource({ space: ref }).then(s => { hitSrc = s; });
  });
  sess.addEventListener('end', () => {
    hitSrc = null; reticle.visible = false; controls.enabled = true;
  });
});
renderer.domElement.addEventListener('click', () => {
  if (renderer.xr.isPresenting && reticle.visible) {
    const active = sofaGroup.visible ? sofaGroup : wardrobeGroup;
    active.position.setFromMatrixPosition(reticle.matrix);
    reticle.visible = false;
  }
});

// ─────────────────────────────────────────────────────────────────
// RESIZE
// ─────────────────────────────────────────────────────────────────
function resize() {
  const wrap = canvas.parentElement;
  const w    = wrap.clientWidth;
  const h    = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);
resize();

// ─────────────────────────────────────────────────────────────────
// RENDER LOOP
// ─────────────────────────────────────────────────────────────────
renderer.setAnimationLoop((_, frame) => {
  camera.position.lerp(targetPos, 0.07);
  controls.target.lerp(targetTgt, 0.07);
  controls.update();

  if (frame && hitSrc) {
    const ref  = renderer.xr.getReferenceSpace();
    const hits = frame.getHitTestResults(hitSrc);
    reticle.visible = hits.length > 0;
    if (hits.length) reticle.matrix.fromArray(hits[0].getPose(ref).transform.matrix);
  }
  renderer.render(scene, camera);
});

// Dismiss loading overlay after first rendered frame
const loadEl = document.getElementById('cfgLoading');
if (loadEl) requestAnimationFrame(() => requestAnimationFrame(() => loadEl.classList.add('done')));

// ─────────────────────────────────────────────────────────────────
// PANEL WIRING
// ─────────────────────────────────────────────────────────────────

// ── Furniture switcher ────────────────────────────────────────────
document.querySelectorAll('.furn-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    const isSofa = btn.dataset.furn === 'sofa';

    document.querySelectorAll('.furn-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    sofaGroup.visible        = isSofa;
    sofaShadow.visible       = isSofa;
    wardrobeGroup.visible    = !isSofa;
    wardrobeShadow.visible   = !isSofa;

    document.getElementById('sofaControls').style.display      = isSofa ? '' : 'none';
    document.getElementById('wardrobeControls').style.display   = isSofa ? 'none' : '';
    document.getElementById('canvasBadge').textContent          = isSofa
      ? '3-Seater Sofa' : 'Fitted Wardrobe';

    targetPos = isSofa
      ? new THREE.Vector3(0, 1.45, 5.4)
      : new THREE.Vector3(0, 1.65, 4.6);
    targetTgt = isSofa
      ? new THREE.Vector3(0, 0.75, 0)
      : new THREE.Vector3(0, 1.10, 0);
  });
});

// ── Apply upholstery to all cushion/arm meshes ────────────────────
function applyUpholstery(preset) {
  const tex = getUpholTex(preset);
  sofaGroup.children.forEach(child => {
    const m = child.material;
    if (!m || m === frameMat || m === legMat || m === weltMat) return;
    m.color.setHex(preset.hex);
    m.roughness       = preset.r;
    m.sheen           = preset.isLeather ? 0.0 : 1.0;
    m.sheenRoughness  = 0.88;
    m.sheenColor.setHex(preset.sheen);
    m.clearcoat       = preset.isLeather ? 0.30 : 0.0;
    m.clearcoatRoughness = 0.45;
    m.map             = tex;
    m.needsUpdate     = true;
  });
}

document.querySelectorAll('[data-uph]').forEach(el => {
  el.addEventListener('click', () => {
    applyUpholstery(UPHOL_PRESETS[+el.dataset.uph]);
    document.querySelectorAll('[data-uph]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Material finish override (changes roughness / sheen) ──────────
const MAT_PROPS = {
  velvet:  { r: 0.92, sheen: 1.0, cc: 0.00 },
  leather: { r: 0.38, sheen: 0.0, cc: 0.30 },
  linen:   { r: 0.82, sheen: 0.8, cc: 0.00 },
  boucle:  { r: 0.94, sheen: 1.0, cc: 0.00 }
};
document.querySelectorAll('[data-mat]').forEach(el => {
  el.addEventListener('click', () => {
    const p = MAT_PROPS[el.dataset.mat];
    if (!p) return;
    sofaGroup.children.forEach(child => {
      const m = child.material;
      if (!m || m === frameMat || m === legMat || m === weltMat) return;
      m.roughness  = p.r;
      m.sheen      = p.sheen;
      m.clearcoat  = p.cc;
      m.needsUpdate = true;
    });
    document.querySelectorAll('[data-mat]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Wood finish presets ───────────────────────────────────────────
const WOOD_CFGS = [
  { hex: 0xd0b182, door: 0xd4b688, r: 0.68, cfg: { base: '#c8a97e', shadow: '#a07848', grain: 'rgba(0,0,0,1)' } },
  { hex: 0x4a2818, door: 0x3e2010, r: 0.65, cfg: { base: '#3d2010', shadow: '#1e0e06', grain: 'rgba(0,0,0,1)' } },
  { hex: 0xf0eee8, door: 0xf5f3ef, r: 0.08, cfg: null },
  { hex: 0x282828, door: 0x2e2e2e, r: 0.90, cfg: null },
  { hex: 0x7a5c3a, door: 0x8a6848, r: 0.70, cfg: { base: '#7a5c3a', shadow: '#5a3c1a', grain: 'rgba(0,0,0,1)' } }
];

document.querySelectorAll('[data-wood]').forEach(el => {
  el.addEventListener('click', () => {
    const cfg  = WOOD_CFGS[+el.dataset.wood];
    const tex  = cfg.cfg ? makeWoodTex(cfg.cfg) : null;

    wardrobeGroup.children.forEach(child => {
      const m = child.material;
      if (!m || m === brassMat || m === edgeMat) return;
      m.color.setHex(child === w_body ? cfg.hex : cfg.door);
      m.roughness  = cfg.r;
      if (tex) { m.map = tex; } else { m.map = null; }
      m.needsUpdate = true;
    });
    document.querySelectorAll('[data-wood]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Hardware finish ───────────────────────────────────────────────
const HDL_FINISHES = {
  brass:  { hex: 0xd4af50, r: 0.10, m: 0.95 },
  chrome: { hex: 0xdcdcdc, r: 0.05, m: 0.98 },
  matte:  { hex: 0x242424, r: 0.82, m: 0.55 }
};
document.querySelectorAll('[data-hdl]').forEach(el => {
  el.addEventListener('click', () => {
    const f = HDL_FINISHES[el.dataset.hdl];
    brassMat.color.setHex(f.hex);
    brassMat.roughness  = f.r;
    brassMat.metalness  = f.m;
    brassMat.needsUpdate = true;
    document.querySelectorAll('[data-hdl]').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
  });
});

// ── Quote ─────────────────────────────────────────────────────────
document.getElementById('quoteBtn')?.addEventListener('click', () => {
  const item  = sofaGroup.visible ? '3-Seater Sofa' : 'Fitted Wardrobe';
  const upEl  = document.querySelector('[data-uph].active');
  const wdEl  = document.querySelector('[data-wood].active');
  const finish = (upEl?.dataset.name || wdEl?.dataset.name || 'Custom finish');
  alert(`Quote request received.\n\nItem: ${item}\nFinish: ${finish}\n\nA member of our design team will be in touch within 24 hours.`);
});

// ── AR ────────────────────────────────────────────────────────────
const arArea = document.getElementById('arArea');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-ar').then(ok => {
    const btn = ok
      ? ARButton.createButton(renderer, { requiredFeatures: ['hit-test'] })
      : Object.assign(document.createElement('button'), { disabled: true, textContent: 'AR — open on mobile' });
    btn.className = 'ar-trigger';
    arArea.prepend(btn);
  });
} else {
  const btn = Object.assign(document.createElement('button'),
    { className: 'ar-trigger', disabled: true, textContent: 'AR — open on mobile' });
  arArea.prepend(btn);
}

// ── Hide canvas hint after first interaction ──────────────────────
renderer.domElement.addEventListener('pointerdown', () => {
  setTimeout(() => document.getElementById('canvasHint')?.classList.add('gone'), 1800);
}, { once: true });
