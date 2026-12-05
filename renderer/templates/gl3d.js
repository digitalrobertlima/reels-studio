// Reels Studio — camada 3D (Three.js) atrás do conteúdo.
// Regra de ouro: tudo é função pura de t (ms). Nada de relógio, rAF ou aleatório sem semente.
// O motion.js chama window.__gl.render(t) dentro de __seekTo → o quadro capturado é determinístico.
import * as THREE from "./vendor/three.module.js";

const W = 720, H = 1280; // resolução interna (o canvas é exibido em 1080x1920)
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

const BUILD = { "crypto-epic": cryptoScene, "prism-dream": prismScene };

window.__gl = {
  /** Prepara a cena do tema. Retorna true se este tema tem camada 3D ativa. */
  setup(theme, opts = {}) {
    starts = (opts.starts || []).slice(1); total = opts.total || 1;
    if (cur) { cur.scene.traverse((o) => { o.geometry?.dispose?.(); }); cur = null; }
    const build = BUILD[theme];
    if (!build) { canvas.style.display = "none"; return false; }
    try { renderer(); cur = build(); canvas.style.display = ""; return true; }
    catch (e) { console.warn("3D indisponível:", e.message); canvas.style.display = "none"; return false; }
  },
  render(t) {
    if (!cur) return;
    cur.update(t);
    R.render(cur.scene, cur.cam);
  },
};
window.__glResolve?.();
