// Reels Studio — camada 3D (Three.js) atrás do conteúdo.
// Regra de ouro: tudo é função pura de t (ms). Nada de relógio, rAF ou aleatório sem semente.
// O motion.js chama window.__gl.render(t) dentro de __seekTo → o quadro capturado é determinístico.
import * as THREE from "./vendor/three.module.js";

let W = 720, H = 1280; // resolução interna (o canvas é exibido em 1080x1920); 💎 qualidade máxima usa 1080x1920
const canvas = document.getElementById("gl");
let R = null, cur = null, starts = [], total = 1;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out3 = (x) => 1 - Math.pow(1 - clamp(x), 3);
const out5 = (x) => 1 - Math.pow(1 - clamp(x), 5);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// impulso a cada troca de cena: 0→1 nos primeiros `dur` ms da cena, acumulado
function kicks(t, dur = 1100) { let k = 0; for (const s of starts) if (t >= s) k += out5((t - s) / dur); return k; }

function renderer() {
  if (R) return R;
  R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  return R;
}

// Ambiente para reflexos: esfera com gradiente + "softboxes" claras → PMREM.
function envFrom(stops, boxes) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  const lg = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([o, col]) => lg.addColorStop(o, col));
  g.fillStyle = lg; g.fillRect(0, 0, 1024, 512);
  for (const [x, y, r, col, a] of boxes) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a; g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer());
  const env = pm.fromEquirectangular(tex).texture;
  tex.dispose(); pm.dispose();
  return env;
}

/* =================== TEMA BITCOIN: moeda de ouro + blockchain =================== */
const B_PATH = "M10 16H64C84 16 95 27 95 43C95 54 89 62 80 66C92 70 100 80 100 95C100 113 87 124 66 124H10ZM32 34V61H61C70 61 74 56 74 48C74 40 70 34 61 34ZM32 78V106H64C74 106 79 100 79 92C79 83 74 78 64 78Z";
function coinFace(kind) { // kind: "color" | "bump"
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  if (kind === "color") {
    const rg = g.createRadialGradient(380, 330, 60, 512, 512, 560);
    rg.addColorStop(0, "#FFE6A0"); rg.addColorStop(.45, "#F7A531"); rg.addColorStop(1, "#B85F00");
    g.fillStyle = rg;
  } else g.fillStyle = "#7a7a7a";
  g.fillRect(0, 0, 1024, 1024);
  g.lineWidth = 26; g.strokeStyle = kind === "color" ? "#FFD27A" : "#bdbdbd";
  g.beginPath(); g.arc(512, 512, 450, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 10; g.beginPath(); g.arc(512, 512, 405, 0, Math.PI * 2); g.stroke();
  g.save(); g.translate(512, 512); g.rotate(14 * Math.PI / 180); g.scale(4.6, 4.6); g.translate(-57, -70);
  g.fillStyle = kind === "color" ? "#FFF4D6" : "#ffffff";
  for (const [x, y] of [[26, 0], [48, 0], [26, 120], [48, 120]]) g.fillRect(x, y, 11, 20);
  g.fill(new Path2D(B_PATH), "evenodd");
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  if (kind === "color") tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function cryptoScene() {
  const scene = new THREE.Scene();
  scene.environment = envFrom(
    [[0, "#2a1606"], [0.45, "#7a3c08"], [0.55, "#ffb347"], [1, "#120800"]],
    [[250, 150, 160, "#ffffff", .9], [800, 210, 120, "#ffd08a", .8], [520, 430, 200, "#ff8a00", .5]],
  );
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  cam.position.set(0, 0, 17);

  const gold = new THREE.MeshStandardMaterial({ color: 0xF2A53A, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
  const faceMap = coinFace("color"), bump = coinFace("bump");
  const face = new THREE.MeshStandardMaterial({ map: faceMap, bumpMap: bump, bumpScale: 3, metalness: 1, roughness: 0.28, envMapIntensity: 1.5 });
  const geo = new THREE.CylinderGeometry(3, 3, 0.38, 128, 1);
  const coin = new THREE.Mesh(geo, [gold, face, face]);
  coin.rotation.x = Math.PI / 2;
  // borda serrilhada
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.07, 12, 160), gold);
  const coinG = new THREE.Group(); coinG.add(coin); coinG.add(rim);
  const pivot = new THREE.Group(); pivot.add(coinG);
  pivot.position.set(0, 2.3, -2);
  scene.add(pivot);

  // blockchain: blocos orbitando num anel inclinado
  const ring = new THREE.Group(); ring.rotation.set(1.15, 0, 0.35); ring.position.copy(pivot.position); ring.scale.setScalar(0.62); scene.add(ring);
  const bGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x1a1008, metalness: 0.6, roughness: 0.35, emissive: 0xF7931A, emissiveIntensity: 0.18 });
  const eMat = new THREE.LineBasicMaterial({ color: 0xFFB347, transparent: true, opacity: 0.9 });
  const N = 12, blocks = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(bGeo, bMat);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(bGeo), eMat));
    ring.add(m); blocks.push(m);
  }
  const linkGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => { const a = i / 128 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0); }));
  ring.add(new THREE.Line(linkGeo, new THREE.LineDashedMaterial({ color: 0xF7931A, dashSize: 0.18, gapSize: 0.14, transparent: true, opacity: 0.55 })).computeLineDistances());

  // poeira dourada
  const r = rng(7), P = 420, pos = new Float32Array(P * 3), base = [];
  for (let i = 0; i < P; i++) base.push([r() * 16 - 8, r() * 26 - 13, r() * 8 - 6, 0.2 + r() * 0.8]);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xFFC24B, size: 0.06, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xFFE0A8, 2.2); key.position.set(-5, 6, 8); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xFF7A00, 3); rimL.position.set(6, -2, -4); scene.add(rimL);

  return {
    scene, cam,
    update(t) {
      const s = t / 1000, k = kicks(t);
      pivot.position.y = 2.3 + Math.sin(s * 0.9) * 0.18;
      coinG.rotation.y = s * 0.55 + k * Math.PI * 2;      // gira a cada troca de cena
      coinG.rotation.x = Math.sin(s * 0.6) * 0.18;
      coinG.rotation.z = Math.sin(s * 0.45) * 0.08;
      const sc = 0.62 * (1 + 0.05 * Math.sin(s * 0.7) + 0.07 * Math.sin(Math.PI * clamp(k % 1)));
      pivot.scale.setScalar(sc);
      blocks.forEach((m, i) => {
        const a = (i / N) * Math.PI * 2 + s * 0.35;
        m.position.set(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0);
        m.rotation.set(s * 0.8 + i, s * 0.6 + i * 0.5, 0);
      });
      ring.rotation.z = 0.35 + s * 0.05; ring.position.y = pivot.position.y;
      for (let i = 0; i < P; i++) {
        const [x, y, z, v] = base[i];
        let yy = y + s * v * 0.9; yy = ((yy + 13) % 26 + 26) % 26 - 13;
        pos[i * 3] = x + Math.sin(s * 0.5 + i) * 0.15; pos[i * 3 + 1] = yy; pos[i * 3 + 2] = z;
      }
      pGeo.attributes.position.needsUpdate = true;
    },
  };
}

/* =================== TEMA PRISMA: diamante iridescente + vidro líquido =================== */
const AURORA_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const AURORA_FS = `
precision highp float; varying vec2 vUv; uniform float uT;
vec3 c1 = vec3(1.00,0.80,0.92); vec3 c2 = vec3(0.78,0.74,1.00); vec3 c3 = vec3(0.70,0.95,1.00); vec3 c4 = vec3(1.00,0.90,0.78); vec3 c5 = vec3(0.86,1.00,0.90);
void main(){
  vec2 p = vUv; float t = uT * 0.12;
  float a = 0.5 + 0.5*sin(p.x*3.1 + t*1.3 + sin(p.y*2.3 - t));
  float b = 0.5 + 0.5*sin(p.y*3.7 - t*1.1 + sin(p.x*2.9 + t*0.7));
  float c = 0.5 + 0.5*sin((p.x+p.y)*2.6 + t*0.9);
  vec3 col = mix(mix(c1, c2, a), mix(c3, c4, b), c);
  col = mix(col, c5, 0.25*sin(p.x*5.0 - t*1.7)*sin(p.y*4.0 + t) + 0.1);
  gl_FragColor = vec4(col, 1.0);
}`;

function prismScene() {
  const scene = new THREE.Scene();
  scene.environment = envFrom(
    [[0, "#d9c8ff"], [0.35, "#ffd1ec"], [0.5, "#ffffff"], [0.65, "#bff3ff"], [1, "#ffe3c4"]],
    [[200, 120, 140, "#ffffff", 1], [720, 160, 120, "#ffffff", 1], [480, 360, 180, "#fff2a8", .6], [900, 330, 120, "#a8ffe1", .6]],
  );
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
  cam.position.set(0, 0, 16);

  // fundo aurora pastel (dentro da cena → o vidro refrata as cores)
  const auroraU = { uT: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(40, 70), new THREE.ShaderMaterial({ uniforms: auroraU, vertexShader: AURORA_VS, fragmentShader: AURORA_FS, depthWrite: false, toneMapped: false }));
  bg.position.z = -12; scene.add(bg);

  const iri = (o = {}) => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 1.4, ior: 1.9,
    iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 900,
    dispersion: 6, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, specularIntensity: 1, ...o,
  });

  // diamante lapidado (LatheGeometry facetado)
  const prof = [[0.001, -2.1], [2.2, 0.25], [1.55, 1.0], [0.001, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const gemGeo = new THREE.LatheGeometry(prof, 12).toNonIndexed(); gemGeo.computeVertexNormals();
  const gem = new THREE.Mesh(gemGeo, iri({ flatShading: true, transmission: 0.82, thickness: 0.8, ior: 2.4, roughness: 0, envMapIntensity: 2.6, dispersion: 8, iridescenceIOR: 1.9, attenuationColor: new THREE.Color(0xf3e8ff), attenuationDistance: 3 }));
  const gemG = new THREE.Group(); gemG.add(gem); gemG.position.set(0, 2.9, -1); scene.add(gemG);

  // anel cromado-iridescente
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.12, 24, 200), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 700, envMapIntensity: 1.4 }));
  gemG.add(ring);

  // bolhas de vidro líquido
  const r = rng(11), bubbles = [];
  const bGeo = new THREE.IcosahedronGeometry(1, 10);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(bGeo, iri({ thickness: 0.6, ior: 1.4, dispersion: 3, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 1200 }));
    const sz = 0.35 + r() * 0.9;
    const home = [(r() * 2 - 1) * 4.2, (r() * 2 - 1) * 8, -1 - r() * 4];
    bubbles.push({ m, sz, home, ph: r() * 6.28, sp: 0.3 + r() * 0.5 });
    scene.add(m);
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-4, 7, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffc6f0, 1.4); fill.position.set(5, -3, 4); scene.add(fill);

  return {
    scene, cam,
    update(t) {
      const s = t / 1000, k = kicks(t, 1300);
      auroraU.uT.value = s;
      gemG.position.y = 2.9 + Math.sin(s * 0.8) * 0.22;
      gem.rotation.y = s * 0.4 + k * Math.PI * 2 / 3;     // giro elegante a cada cena
      gem.rotation.x = 0.25 + Math.sin(s * 0.5) * 0.12;
      ring.rotation.set(1.2 + Math.sin(s * 0.4) * 0.2, s * 0.3, s * 0.15);
      gemG.scale.setScalar(0.68 * (1 + 0.05 * Math.sin(s * 0.9) + 0.08 * Math.sin(Math.PI * clamp(k % 1))));
      for (const b of bubbles) {
        const a = s * b.sp + b.ph;
        b.m.position.set(b.home[0] + Math.sin(a) * 0.6, b.home[1] + Math.cos(a * 0.8) * 0.5 + Math.sin(s * 0.2 + b.ph) * 0.4, b.home[2]);
        const wob = 1 + 0.06 * Math.sin(a * 2.3);
        b.m.scale.set(b.sz * wob, b.sz / wob, b.sz);
      }
    },
  };
}


/* =================== VARIAÇÕES DE CENÁRIO (o mesmo estilo, cenários diferentes) =================== */
const ORANGE = 0xF7931A, GOLD = 0xFFC24B;
let ENV_GOLD = null, COIN_MATS = null;
const goldEnv = () => ENV_GOLD || (ENV_GOLD = envFrom(
  [[0, "#2a1606"], [0.45, "#7a3c08"], [0.55, "#ffb347"], [1, "#120800"]],
  [[250, 150, 160, "#ffffff", .9], [800, 210, 120, "#ffd08a", .8], [520, 430, 200, "#ff8a00", .5]]));
function coinMats() {
  if (!COIN_MATS) COIN_MATS = {
    gold: new THREE.MeshStandardMaterial({ color: 0xF2A53A, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 }),
    face: new THREE.MeshStandardMaterial({ map: coinFace("color"), bumpMap: coinFace("bump"), bumpScale: 3, metalness: 1, roughness: 0.28, envMapIntensity: 1.5 }),
  };
  return COIN_MATS;
}
function makeCoin(r = 3, th = 0.38) {
  const m = coinMats(), g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, 96), [m.gold, m.face, m.face]);
  c.rotation.x = Math.PI / 2; g.add(c); return g;
}
function base(fov = 32, z = 16) {
  const scene = new THREE.Scene(); scene.environment = goldEnv();
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.1, 300); cam.position.set(0, 0, z);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xFFE0A8, 2.2); key.position.set(-5, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xFF7A00, 3); rim.position.set(6, -2, -4); scene.add(rim);
  return { scene, cam };
}
function dust(scene, P = 300, sx = 16, sy = 26, sz = 8, color = GOLD, size = 0.06, seed = 3) {
  const r = rng(seed), pos = new Float32Array(P * 3), b = [];
  for (let i = 0; i < P; i++) b.push([r() * sx - sx / 2, r() * sy - sy / 2, r() * sz - sz + 2, 0.2 + r() * 0.8]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
  return (s) => { for (let i = 0; i < P; i++) { const [x, y, z, v] = b[i]; let yy = y + s * v * 0.9; yy = ((yy + sy / 2) % sy + sy) % sy - sy / 2; pos[i * 3] = x; pos[i * 3 + 1] = yy; pos[i * 3 + 2] = z; } geo.attributes.position.needsUpdate = true; };
}
function glowTex(c0 = "rgba(255,170,50,.38)", c1 = "rgba(247,147,26,0)") {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128); rg.addColorStop(0, c0); rg.addColorStop(1, c1); g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowSprite = (size, tex = glowTex()) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.scale.set(size, size, 1); return sp; };
const D = new THREE.Object3D();

// 2) chuva de moedas
function vRain() {
  const { scene, cam } = base(34, 18); const r = rng(21), N = 90;
  const geo = new THREE.CylinderGeometry(0.55, 0.55, 0.09, 40); geo.rotateX(Math.PI / 2);
  const inst = new THREE.InstancedMesh(geo, coinMats().gold, N); scene.add(inst);
  const b = Array.from({ length: N }, () => [r() * 16 - 8, r() * 34, r() * 14 - 12, 0.6 + r() * 1.2, r() * 6, r() * 3]);
  const big = makeCoin(1.9, 0.26); big.position.set(0, 2.6, -3); scene.add(big);
  const dd = dust(scene, 160);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t);
    b.forEach(([x, y, z, v, ph, rs], i) => { let yy = 17 - ((y + s * v * 2.2) % 34); D.position.set(x + Math.sin(s + ph) * 0.3, yy, z); D.rotation.set(s * rs + ph, s * rs * 0.7, ph); D.updateMatrix(); inst.setMatrixAt(i, D.matrix); });
    inst.instanceMatrix.needsUpdate = true; big.rotation.y = s * 0.6 + k * Math.PI * 2; dd(s); } };
}
// 3) rede blockchain com pulsos
function vNetwork() {
  const { scene, cam } = base(36, 20); const r = rng(5), N = 48, g = new THREE.Group(); scene.add(g);
  const pts = Array.from({ length: N }, () => new THREE.Vector3(r() * 14 - 7, r() * 24 - 10, r() * 8 - 7));
  const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: ORANGE }), N);
  pts.forEach((p, i) => { D.position.copy(p); D.scale.setScalar(0.1 + r() * 0.16); D.updateMatrix(); nodes.setMatrixAt(i, D.matrix); }); g.add(nodes);
  const edges = []; pts.forEach((p, i) => { pts.map((q, j) => [p.distanceTo(q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, j]) => edges.push([i, j])); });
  const lp = new Float32Array(edges.length * 6); edges.forEach(([i, j], k) => { lp.set([pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z], k * 6); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.4 })));
  const PU = 36, pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFF1C9 }), PU); g.add(pulses);
  const pd = Array.from({ length: PU }, () => [Math.floor(r() * edges.length), r(), 0.3 + r() * 0.5]);
  const glow = glowSprite(10); glow.position.set(0, 2, -6); scene.add(glow);
  return { scene, cam, update(t) { const s = t / 1000; g.rotation.y = Math.sin(s * 0.15) * 0.6 + s * 0.05; g.rotation.x = Math.sin(s * 0.1) * 0.1;
    pd.forEach(([e, ph, v], i) => { const [a, b] = edges[e]; const q = (s * v + ph) % 1; D.position.lerpVectors(pts[a], pts[b], q); D.scale.setScalar(1); D.updateMatrix(); pulses.setMatrixAt(i, D.matrix); });
    pulses.instanceMatrix.needsUpdate = true; } };
}
// 4) túnel hexagonal
function vTunnel() {
  const { scene, cam } = base(60, 6); scene.fog = new THREE.Fog(0x070504, 8, 70); const N = 26, L = 78, rings = [];
  for (let i = 0; i < N; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.07, 6, 6), new THREE.MeshBasicMaterial({ color: i % 4 ? ORANGE : GOLD })); scene.add(m); rings.push(m); }
  const end = glowSprite(26); end.position.set(0, 0, -70); scene.add(end);
  const coin = makeCoin(1.4, 0.2); coin.position.set(0, 0, -16); scene.add(coin);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t);
    rings.forEach((m, i) => { const z = -((i * 3 - s * 6) % L + L) % L; m.position.set(Math.sin(z * 0.08 + s * 0.4) * 0.8, Math.cos(z * 0.07) * 0.6, z + 4); m.rotation.z = i * 0.12 + s * 0.25; });
    coin.rotation.y = s * 0.9 + k * Math.PI * 2; coin.position.y = Math.sin(s) * 0.3; cam.rotation.z = Math.sin(s * 0.3) * 0.08; } };
}
// 5) gráfico de velas 3D
function vCandles() {
  const { scene, cam } = base(40, 15); const r = rng(9), N = 34, g = new THREE.Group(); scene.add(g);
  const up = new THREE.MeshStandardMaterial({ color: 0xF2A53A, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.4 });
  const dn = new THREE.MeshStandardMaterial({ color: 0x6E1E14, metalness: 0.6, roughness: 0.4, emissive: 0x2a0500 });
  let v = 0; for (let i = 0; i < N; i++) { const d = (r() - 0.42) * 1.6, h = Math.abs(d) + 0.25, isUp = d > 0; const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.55), isUp ? up : dn); box.position.set(i * 0.9 - 15, v + d / 2, 0); const wick = new THREE.Mesh(new THREE.BoxGeometry(0.07, h + 0.8 + r(), 0.07), isUp ? up : dn); wick.position.copy(box.position); g.add(box, wick); v += d * 0.8; }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({ color: 0x120a04, metalness: 0.8, roughness: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; scene.add(floor);
  const glow = glowSprite(18); glow.position.set(0, 4, -12); scene.add(glow); const dd = dust(scene, 160);
  return { scene, cam, update(t) { const s = t / 1000; g.position.x = -((s * 0.9) % 14) + 4; g.position.y = -2 - g.position.x * 0.12; g.rotation.y = -0.35 + Math.sin(s * 0.2) * 0.08; cam.position.y = 1.5 + Math.sin(s * 0.3) * 0.5; cam.lookAt(0, 0, 0); dd(s); } };
}
// 6) barras de ouro
function vGold() {
  const { scene, cam } = base(34, 17); const g = new THREE.Group(); scene.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: 0xF4B23C, metalness: 1, roughness: 0.18, envMapIntensity: 1.8 });
  const bar = new THREE.BoxGeometry(2, 0.6, 0.95); let n = 0;
  for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 3 - Math.min(l, 2); j++) { const m = new THREE.Mesh(bar, mat); m.position.set((i - (3 - l) / 2) * 2.1, l * 0.62 - 1.6, (j - 1) * 1.05); m.rotation.y = (l % 2) * 0.04; g.add(m); n++; }
  g.position.set(0, 1.2, -2); const glow = glowSprite(16); glow.position.set(0, 2, -8); scene.add(glow); const dd = dust(scene, 220);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t); g.rotation.y = s * 0.25 + k * 0.6; g.rotation.x = 0.35 + Math.sin(s * 0.4) * 0.05; dd(s); } };
}
// 7) globo conectado
function vGlobe() {
  const { scene, cam } = base(34, 17); const g = new THREE.Group(); g.position.set(0, 1.6, -2); scene.add(g);
  g.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(4.2, 3)), new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.28 })));
  const r = rng(13), sp = []; for (let i = 0; i < 360; i++) { const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = Math.sqrt(1 - u * u); sp.push(new THREE.Vector3(rr * Math.cos(th), u, rr * Math.sin(th)).multiplyScalar(4.25)); }
  g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(sp), new THREE.PointsMaterial({ color: GOLD, size: 0.09 })));
  const arcs = []; for (let i = 0; i < 12; i++) { const a = sp[Math.floor(r() * sp.length)], b = sp[Math.floor(r() * sp.length)]; const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(4.25 + a.distanceTo(b) * 0.45); const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(60); const geo = new THREE.BufferGeometry().setFromPoints(pts); const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xFFE2A0 })); g.add(ln); arcs.push([geo, r()]); }
  const glow = glowSprite(16); glow.position.set(0, 1.6, -6); scene.add(glow);
  return { scene, cam, update(t) { const s = t / 1000; g.rotation.y = s * 0.2; g.rotation.x = 0.3; arcs.forEach(([geo, ph]) => { const q = (s * 0.35 + ph) % 1.4; const a = Math.max(0, q - 0.4), b = Math.min(1, q); geo.setDrawRange(Math.floor(a * 61), Math.max(0, Math.floor((b - a) * 61))); }); } };
}
// 8) galáxia de partículas
function vGalaxy() {
  const { scene, cam } = base(40, 16); cam.position.set(0, 7, 13); cam.lookAt(0, 0.5, 0);
  const r = rng(17), P = 3200, pos = new Float32Array(P * 3), col = new Float32Array(P * 3), c = new THREE.Color();
  for (let i = 0; i < P; i++) { const arm = i % 3, rad = Math.pow(r(), 0.7) * 9, a = arm * 2.094 + rad * 0.55 + (r() - 0.5) * 0.5; pos.set([Math.cos(a) * rad + (r() - 0.5) * 0.4, (r() - 0.5) * (0.8 - rad * 0.05), Math.sin(a) * rad + (r() - 0.5) * 0.4], i * 3); c.setHSL(0.09 + rad * 0.004, 1, 0.75 - rad * 0.04); col.set([c.r, c.g, c.b], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const gal = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gal.position.y = 1.5; scene.add(gal);
  const coin = makeCoin(1.1, 0.18); coin.position.set(0, 1.7, 0); scene.add(coin); const glow = glowSprite(6); glow.position.copy(coin.position); scene.add(glow);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t); gal.rotation.y = s * 0.12; coin.rotation.y = s * 0.8 + k * Math.PI * 2; } };
}
// 9) horizonte com sol laranja
function vHorizon() {
  const { scene, cam } = base(50, 10); scene.fog = new THREE.Fog(0x070504, 20, 90); cam.position.set(0, 1.2, 10);
  const grid = new THREE.GridHelper(240, 96, ORANGE, 0x6a3200); grid.position.y = -3; scene.add(grid);
  const c = document.createElement("canvas"); c.width = c.height = 512; const g2 = c.getContext("2d"); const lg = g2.createLinearGradient(0, 0, 0, 512); lg.addColorStop(0, "#FFE7A0"); lg.addColorStop(0.5, "#F7931A"); lg.addColorStop(1, "#B33A00"); g2.fillStyle = lg; g2.beginPath(); g2.arc(256, 256, 250, 0, Math.PI * 2); g2.fill(); g2.globalCompositeOperation = "destination-out"; for (let i = 0; i < 9; i++) g2.fillRect(0, 300 + i * 24, 512, 6 + i * 1.6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false })); sun.position.set(0, 9, -70); scene.add(sun);
  const glow = glowSprite(70); glow.position.set(0, 9, -72); glow.material.fog = false; scene.add(glow);
  const coin = makeCoin(1.3, 0.2); coin.position.set(0, 3.4, -4); scene.add(coin);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t); grid.position.z = (s * 5) % 2.5; coin.rotation.y = s * 0.7 + k * Math.PI * 2; coin.position.y = 3.4 + Math.sin(s * 0.9) * 0.25; } };
}
// 10) campo de blocos em onda
function vVoxel() {
  const { scene, cam } = base(40, 20); cam.position.set(0, 13, 15); cam.lookAt(0, 0, -2);
  const n = 22, N = n * n, mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.35 });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1, 0.92), mat, N); scene.add(inst); const c = new THREE.Color(), dark = new THREE.Color(0x1a0f06), hot = new THREE.Color(ORANGE);
  for (let i = 0; i < N; i++) inst.setColorAt(i, dark);
  return { scene, cam, update(t) { const s = t / 1000;
    for (let i = 0; i < N; i++) { const x = (i % n) - n / 2, z = Math.floor(i / n) - n / 2; const h = (Math.sin(x * 0.45 + s * 1.2) + Math.cos(z * 0.38 + s * 0.9) + 2) / 4; D.position.set(x, h * 2.4 - 3, z - 2); D.scale.set(1, 0.4 + h * 4.8, 1); D.rotation.set(0, 0, 0); D.updateMatrix(); inst.setMatrixAt(i, D.matrix); c.copy(dark).lerp(hot, Math.pow(h, 2.2)); inst.setColorAt(i, c); }
    inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; } };
}
// 11) relâmpagos (Lightning Network)
function vLightning() {
  const { scene, cam } = base(34, 17); const coin = makeCoin(2.2, 0.3); coin.position.set(0, 2.2, -2); scene.add(coin);
  const glow = glowSprite(14, glowTex("rgba(255,230,170,.7)", "rgba(247,147,26,0)")); glow.position.copy(coin.position); scene.add(glow);
  const B = 7, SEG = 14, bolts = [];
  for (let i = 0; i < B; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3)); const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xFFF0C8, transparent: true })); scene.add(ln); bolts.push(ln); }
  const dd = dust(scene, 200);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t), step = Math.floor(t / 90); coin.rotation.y = s * 0.5 + k * Math.PI * 2;
    bolts.forEach((ln, i) => { const r = rng(step * 31 + i * 7), a = i / B * Math.PI * 2 + Math.floor(t / 700) * 0.7 + i, len = 6 + r() * 4, arr = ln.geometry.attributes.position.array;
      for (let j = 0; j <= SEG; j++) { const q = j / SEG, d = 2.4 + q * len, jit = j ? (r() - 0.5) * 0.9 : 0; arr[j * 3] = Math.cos(a) * d - Math.sin(a) * jit; arr[j * 3 + 1] = 2.2 + Math.sin(a) * d + Math.cos(a) * jit; arr[j * 3 + 2] = -2; }
      ln.geometry.attributes.position.needsUpdate = true; ln.material.opacity = r() > 0.35 ? 0.9 : 0.15; });
    glow.material.opacity = 0.7 + 0.3 * Math.sin(t * 0.05); dd(s); } };
}
// 12) cristal de hash (mineração)
function vHash() {
  const { scene, cam } = base(34, 17); const g = new THREE.Group(); g.position.set(0, 1.8, -2); scene.add(g);
  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), new THREE.MeshStandardMaterial({ color: 0xF2A53A, metalness: 1, roughness: 0.2, flatShading: true, envMapIntensity: 1.7 })); g.add(core);
  const shells = [2.6, 3.4, 4.3].map((r0, i) => { const m = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r0, i)), new THREE.LineBasicMaterial({ color: i === 1 ? GOLD : ORANGE, transparent: true, opacity: 0.5 - i * 0.12 })); g.add(m); return m; });
  const r = rng(29), N = 40, inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0xFFE2A0 }), N); g.add(inst);
  const orb = Array.from({ length: N }, () => [5 + r() * 2.5, r() * 6.28, (r() - 0.5) * 2, 0.2 + r() * 0.5]);
  const glow = glowSprite(12); g.add(glow);
  return { scene, cam, update(t) { const s = t / 1000, k = kicks(t); core.rotation.set(s * 0.4, s * 0.6 + k * 1.5, 0); shells.forEach((m, i) => m.rotation.set(s * (i % 2 ? -0.15 : 0.2), s * (0.12 + i * 0.05), 0));
    orb.forEach(([rad, ph, y, v], i) => { const a = ph + s * v; D.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); D.rotation.set(s, s * 0.7, 0); D.scale.setScalar(1); D.updateMatrix(); inst.setMatrixAt(i, D.matrix); }); inst.instanceMatrix.needsUpdate = true; } };
}
// Prisma 2) cristais flutuantes · 3) bolhas · 4) nó iridescente
function prismBase() {
  const scene = new THREE.Scene();
  scene.environment = envFrom([[0, "#d9c8ff"], [0.35, "#ffd1ec"], [0.5, "#ffffff"], [0.65, "#bff3ff"], [1, "#ffe3c4"]], [[200, 120, 140, "#ffffff", 1], [720, 160, 120, "#ffffff", 1], [480, 360, 180, "#fff2a8", .6]]);
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100); cam.position.set(0, 0, 16);
  const U = { uT: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(40, 70), new THREE.ShaderMaterial({ uniforms: U, vertexShader: AURORA_VS, fragmentShader: AURORA_FS, depthWrite: false, toneMapped: false })); bg.position.z = -12; scene.add(bg);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-4, 7, 6); scene.add(key);
  const iri = (o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xF3E9FF, metalness: 0.18, roughness: 0.06, transmission: 0.5, thickness: 0.9, ior: 1.8, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 1000, dispersion: 5, clearcoat: 1, envMapIntensity: 3.2, ...o });
  return { scene, cam, U, iri };
}
function pCrystals() {
  const { scene, cam, U, iri } = prismBase(); const r = rng(41), items = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.9 + r() * 1.1, 0), iri({ flatShading: true, color: [0xFF9CCF, 0xB9A2FF, 0x8FE6FF, 0xFFD39A][i % 4], transmission: 0.3 })); m.scale.y = 1.6; scene.add(m); items.push([m, r() * 6.28, 2.5 + r() * 3, (r() - 0.5) * 9, 0.2 + r() * 0.3]); }
  return { scene, cam, update(t) { const s = t / 1000; U.uT.value = s; items.forEach(([m, ph, rad, y, v]) => { const a = ph + s * v; m.position.set(Math.cos(a) * rad, y * 0.6 + 1.5 + Math.sin(s + ph) * 0.3, Math.sin(a) * rad - 3); m.rotation.set(s * v, s * 0.8 + ph, 0); }); } };
}
function pBubbles() {
  const { scene, cam, U, iri } = prismBase(); const r = rng(43), items = []; const geo = new THREE.IcosahedronGeometry(1, 8);
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(geo, iri({ transmission: 0.45, thickness: 0.4, ior: 1.3, color: [0xFFB3DA, 0xC6B3FF, 0xA6EDFF, 0xFFE0B3][i % 4] })); const sz = 0.4 + r() * 1.4; scene.add(m); items.push([m, sz, r() * 10 - 5, r() * 22 - 11, -1 - r() * 6, 0.3 + r() * 0.6, r() * 6]); }
  return { scene, cam, update(t) { const s = t / 1000; U.uT.value = s; items.forEach(([m, sz, x, y, z, v, ph]) => { const yy = ((y + s * v + 11) % 22 + 22) % 22 - 11; m.position.set(x + Math.sin(s * 0.6 + ph) * 0.6, yy, z); const w = 1 + 0.07 * Math.sin(s * 2 + ph); m.scale.set(sz * w, sz / w, sz); }); } };
}
function pKnot() {
  const { scene, cam, U, iri } = prismBase(); const k = new THREE.Mesh(new THREE.TorusKnotGeometry(2.1, 0.62, 220, 32, 2, 3), iri({ transmission: 0.2, metalness: 0.45, color: 0xCDB8FF })); k.position.set(0, 2.2, 0); scene.add(k);
  return { scene, cam, update(t) { const s = t / 1000, kk = kicks(t); U.uT.value = s; k.rotation.set(s * 0.25, s * 0.35 + kk * 1.2, 0); k.scale.setScalar(0.85 + 0.04 * Math.sin(s)); } };
}
const BUILD = {
  "crypto-epic": [cryptoScene, vRain, vNetwork, vTunnel, vCandles, vGold, vGlobe, vGalaxy, vHorizon, vVoxel, vLightning, vHash],
  "prism-dream": [prismScene, pCrystals, pBubbles, pKnot],
};
let curs = [], plan = [];

window.__gl = {
  /** Quantos cenários 3D o tema tem. */
  count(theme) { return (BUILD[theme] || []).length; },
  /** Prepara os cenários do vídeo. opts.set = índices dos cenários usados; opts.plan = cenário de cada cena. */
  setup(theme, opts = {}) {
    starts = (opts.starts || []).slice(1); total = opts.total || 1;
    curs.forEach((c) => c && c.scene.traverse((o) => { o.geometry?.dispose?.(); })); curs = []; cur = null;
    const list = BUILD[theme];
    if (!list) { canvas.style.display = "none"; return false; }
    try {
      const hi = opts.quality === "max";
      if ((hi ? 1080 : 720) !== W) { W = hi ? 1080 : 720; H = hi ? 1920 : 1280; ENV_GOLD = null; COIN_MATS = null; if (R) { R.dispose(); R = null; } }
      renderer();
      const set = (opts.set && opts.set.length ? opts.set : [0]).map((i) => ((i % list.length) + list.length) % list.length);
      curs = set.map((i) => list[i]());
      plan = (opts.plan || []).map((p) => Math.max(0, Math.min(curs.length - 1, p | 0)));
      cur = curs[0]; canvas.style.display = ""; return true;
    } catch (e) { console.warn("3D indisponível:", e.message); canvas.style.display = "none"; return false; }
  },
  render(t) {
    if (!curs.length) return;
    let idx = 0; for (const s of starts) if (t >= s) idx++;
    cur = curs[plan[idx] ?? 0] || curs[0];
    cur.update(t);
    R.render(cur.scene, cur.cam);
  },
};
window.__glResolve?.();
