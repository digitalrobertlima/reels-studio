// Reels Studio — APRESENTADORAS em VRM (o formato dos VTubers): modelo bonito, com rosto de verdade
// (piscar, boca com vogais A-E-I-O-U, sorriso), cabelo e roupa com física, e esqueleto humano padrão.
// Mesmo contrato do Guru 3D: window.__vrm3d.mount(stage, { wide, quem }) / .update({ t, amp, speaking, gesture, gw, target, ... }).
// Gestos CALMOS: braços parados e relaxados; a mão só sobe nas ênfases fortes; aponta quando o roteiro pede.
// Modelo padrão: models/apresentadora.vrm (amostra da pixiv, uso comercial liberado). Cada apresentadora pode ter o seu
// arquivo (models/marina.vrm, models/bia.vrm, models/lia.vrm): se existir, é usado no lugar da amostra.
import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "./vendor/three-vrm.module.min.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const D2R = Math.PI / 180;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const PORTRAIT = { left: 0, top: 1000, w: 820, h: 920, cx: 320, pr: 1.5 };
const WIDE = { left: 0, top: -32, w: 900, h: 1040, cx: 450, pr: 1.15, wide: true };
let BOX = PORTRAIT;

// cada apresentadora: arquivo próprio (se houver) e tons de cabelo/pele/roupa
const PERSONAS = {
  jornalista: { nome: "Marina", arquivo: "marina.vrm", cabelo: 0x6b4630, pele: 0xe8b796, roupa: 0x3a4f7a, baixo: 0x2b3550 },
  social: { nome: "Bia", arquivo: "bia.vrm", cabelo: 0xf0c98c, pele: 0xffe6d6, roupa: 0xf3e3cf, baixo: 0xe9d6bf },
  jovem: { nome: "Lia", arquivo: "lia.vrm", cabelo: 0x3a2418, pele: 0xb97e5c, roupa: 0x8a6cff, baixo: 0x5b77a8 },
};

let R, canvas, scene, cam, vrm, ready = false, pending = null, P0, lastT = -1, H = {};

async function carregar(url) {
  const loader = new GLTFLoader();
  loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(url);
  return gltf.userData.vrm;
}
async function existe(url) { try { const r = await fetch(url, { method: "HEAD" }); return r.ok; } catch { return false; } }

function tingir(v, P) {
  // o arquivo próprio já vem com as cores certas: só tinge a amostra
  if (P.proprio) return;
  v.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.color) continue;
      const n = m.name || "";
      const c = /HAIR/.test(n) ? P.cabelo : /SKIN|FaceMouth/.test(n) ? P.pele : /Tops/.test(n) ? P.roupa : /Bottoms/.test(n) ? P.baixo : null;
      if (c == null) continue;
      m.color.set(c);
      if (m.shadeColorFactor) m.shadeColorFactor.set(c).multiplyScalar(0.78);
    }
  });
}

async function build(stage, opts = {}) {
  BOX = { ...(opts.wide ? WIDE : PORTRAIT) };
  P0 = { ...(PERSONAS[opts.quem] || PERSONAS.jornalista) };
  const base = new URL("models/", import.meta.url).href;
  let url = base + "apresentadora.vrm";
  if (await existe(base + P0.arquivo)) { url = base + P0.arquivo; P0.proprio = true; }
  vrm = await carregar(url);
  VRMUtils.removeUnnecessaryVertices(vrm.scene);
  VRMUtils.combineSkeletons?.(vrm.scene);
  vrm.scene.traverse((o) => { o.frustumCulled = false; });
  tingir(vrm, P0);

  canvas = document.createElement("canvas");
  canvas.width = Math.round(BOX.w * BOX.pr); canvas.height = Math.round(BOX.h * BOX.pr);
  canvas.style.cssText = `position:absolute;left:${BOX.left}px;top:${BOX.top}px;width:${BOX.w}px;height:${BOX.h}px;z-index:${BOX.wide ? 7 : 5};pointer-events:none;will-change:transform`;
  canvas.className = "guru3d presenter3d vrm3d";
  stage.appendChild(canvas);
  R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(canvas.width, canvas.height, false); R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(vrm.scene);
  const luz = new THREE.DirectionalLight(0xffffff, 2.6); luz.position.set(-0.6, 1.6, 2.2); scene.add(luz);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));

  // juntas (esqueleto padrão "normalizado" do VRM)
  for (const k of ["hips", "spine", "chest", "upperChest", "neck", "head", "leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm", "rightLowerArm", "rightHand",
    "leftShoulder", "rightShoulder", "rightIndexProximal", "rightIndexIntermediate", "rightMiddleProximal", "rightRingProximal", "rightLittleProximal", "rightThumbProximal",
    "leftIndexProximal", "leftMiddleProximal", "leftRingProximal", "leftLittleProximal", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg"]) H[k] = vrm.humanoid.getNormalizedBoneNode(k);
  vrm.update(0);
  // enquadramento: de um pouco acima da cabeça até a cintura (âncora de TV) ou corpo inteiro (estúdio 16:9)
  const cab = new THREE.Vector3(); H.head.getWorldPosition(cab);
  const topo = cab.y + (BOX.wide ? 0.17 : 0.13);
  const altura = BOX.wide ? topo + 0.03 : 0.66; // metros visíveis (no Short: da cabeça à cintura, rosto grande)
  BOX.ppu = BOX.h / altura; BOX.ty = topo;
  const vh = BOX.h / BOX.ppu, fov = 20, dist = (vh / 2) / Math.tan((fov * D2R) / 2);
  cam = new THREE.PerspectiveCamera(fov, BOX.w / BOX.h, 0.05, 30);
  const cy = BOX.ty - vh / 2, cxw = (BOX.w / 2 - BOX.cx) / BOX.ppu;
  cam.position.set(cxw, cy, dist); cam.lookAt(cxw, cy, 0);
  vrm.scene.rotation.y = 0;
  ready = true;
  return true;
}

/* -------- pose: tudo função do tempo (o render quadro a quadro sai igual) -------- */
function pose(o) {
  const t = o.t, s = t / 1000, amp = clamp(o.amp || 0), sp = clamp(o.speaking || 0), g = o.gesture, w = clamp(o.gw || 0);
  const E = vrm.expressionManager;
  // boca: vogais variando com a fala (A, O, E, I, U), sorriso leve sempre
  const fala = sp * amp;
  const vog = ["aa", "oh", "ee", "ih", "ou"], k = Math.floor(s * 7.3) % 5, k2 = (k + 2) % 5, mix = (s * 7.3) % 1;
  for (const v of vog) E.setValue(v, 0);
  E.setValue(vog[k], fala * (1 - mix) * 0.9); E.setValue(vog[k2], fala * mix * 0.6);
  E.setValue("happy", 0.28 + 0.12 * Math.sin(s * 0.7));
  // piscar a cada 3 a 5 s
  const per = 3200 + hash(Math.floor(t / 3600)) * 1800, kk = t % per; E.setValue("blink", kk < 140 ? Math.sin((kk / 140) * Math.PI) : 0);
  // cabeça e corpo: vivos, mas calmos
  const proj = (v3) => { const v = v3.clone().project(cam); return { x: BOX.left + (o.ox || 0) + ((v.x + 1) / 2) * BOX.w, y: BOX.top + ((1 - v.y) / 2) * BOX.h }; };
  const aim = o.target && g === "point" ? o.target : null;
  const hp = new THREE.Vector3(); H.head.getWorldPosition(hp); const hs = proj(hp);
  const lx = aim ? clamp((aim.x - hs.x) / 700, -1, 1) * w : 0, ly = aim ? clamp((aim.y - hs.y) / 900, -1, 1) * w : 0;
  H.head.rotation.set((-amp * 3 + Math.sin(s * 1.1) * 1.5 + ly * 8) * D2R, (lx * 22 + Math.sin(s * 0.55) * 3) * D2R, (Math.sin(s * 0.8) * 2.5 + lx * -3) * D2R);
  H.neck.rotation.set(Math.sin(s * 0.9) * 1 * D2R, lx * 6 * D2R, 0);
  const resp = Math.sin(s * 1.9);
  H.chest.rotation.set(resp * 0.8 * D2R, Math.sin(s * 0.45) * 2.5 * D2R, Math.sin(s * 0.6) * 1.2 * D2R);
  H.spine.rotation.set(0, Math.sin(s * 0.4) * 1.5 * D2R, Math.sin(s * 0.5) * 1 * D2R);
  if (vrm.lookAt) { vrm.lookAt.autoUpdate = true; vrm.lookAt.target = cam; }
  // braços: em repouso (soltos ao lado do corpo, mãos levemente para frente)
  const rest = (sd) => ({ uz: -78 * sd, ux: 0, uy: -10 * sd, lz: 0, ly: -22 * sd, lx: 0, hz: -6 * sd });
  let L = rest(1), Rr = rest(-1); // VRM: "left" fica no +x (à direita de quem assiste)
  // ênfase forte: a mão esquerda (lado do conteúdo) sobe um pouco e volta (uma vez, não o tempo todo)
  const enf = sp * clamp((amp - 0.72) / 0.2);
  const lerp = (a, b, k) => { const r = {}; for (const key in a) r[key] = a[key] + (b[key] - a[key]) * k; return r; };
  L = lerp(L, { uz: -62, ux: 10, uy: 8, lz: 0, ly: -70, lx: 0, hz: -10 }, enf * 0.8);
  let aponta = 0;
  if (aim) {
    // braço do lado do conteúdo aponta para o alvo
    const sh = new THREE.Vector3(); H.leftUpperArm.getWorldPosition(sh); const ss = proj(sh);
    const phi = clamp(Math.atan2(-(aim.y - ss.y), aim.x - ss.x) / D2R, -30, 75); // 0 = para a direita, 90 = para cima
    L = lerp(L, { uz: phi, ux: 6, uy: 24, lz: 0, ly: -8, lx: 0, hz: 0 }, w); aponta = w;
  } else if (g === "wave") {
    L = lerp(L, { uz: 55, ux: 0, uy: 10, lz: 0, ly: -10 - 18 * Math.sin(s * 9), lx: 0, hz: -10 }, w);
    L.lz = 0; L.ly = -95 * w + L.ly * (1 - w);
  }
  for (const [lado, A] of [["left", L], ["right", Rr]]) {
    H[lado + "UpperArm"].rotation.set(A.ux * D2R, A.uy * D2R, A.uz * D2R);
    H[lado + "LowerArm"].rotation.set(A.lx * D2R, A.ly * D2R, A.lz * D2R);
    H[lado + "Hand"].rotation.set(0, 0, A.hz * D2R);
  }
  // dedos: relaxados; o indicador estica quando aponta
  const dobra = (b, ang) => { if (b) b.rotation.set(0, 0, ang * D2R); };
  for (const [lado, sd] of [["left", 1], ["right", -1]]) for (const f of ["Middle", "Ring", "Little"]) dobra(H[lado + f + "Proximal"], (lado === "left" ? 45 * aponta + 20 : 20) * sd);
  dobra(H.leftIndexProximal, 18 * (1 - aponta)); dobra(H.rightIndexProximal, -18);
  // pernas (caminhada no 16:9)
  const wa = clamp(o.walk || 0), ph = o.phase || 0;
  if (H.leftUpperLeg) { H.leftUpperLeg.rotation.x = Math.sin(ph) * 22 * wa * D2R; H.rightUpperLeg.rotation.x = -Math.sin(ph) * 22 * wa * D2R; }
  if (H.leftLowerLeg) { H.leftLowerLeg.rotation.x = Math.max(0, Math.sin(ph - 0.6)) * 30 * wa * D2R; H.rightLowerLeg.rotation.x = Math.max(0, Math.sin(ph + Math.PI - 0.6)) * 30 * wa * D2R; }
}

window.__vrm3d = {
  PERSONAS,
  mount(stage, opts) {
    if (pending) return pending;
    pending = Promise.race([build(stage, opts), new Promise((r) => setTimeout(() => r(false), 30000))]).catch((e) => { console.warn("Apresentadora VRM indisponível:", e.message); canvas?.remove(); return false; });
    return pending;
  },
  unmount() { canvas?.remove(); },
  box() { return BOX; },
  update(o) {
    if (!ready) return;
    if (BOX.wide) o = { ...o, ox: (o.x ?? BOX.cx) - BOX.cx };
    pose(o);
    // física do cabelo e da roupa: passo fixo pelo tempo do vídeo (volta ao início se o tempo voltar)
    let dt = lastT < 0 ? 0 : (o.t - lastT) / 1000;
    if (dt < 0 || dt > 0.5) { vrm.springBoneManager?.reset(); dt = 0; }
    lastT = o.t;
    const passos = Math.max(1, Math.ceil(dt / (1 / 30)));
    for (let i = 0; i < passos; i++) vrm.update(dt / passos);
    if (BOX.wide) {
      canvas.style.transformOrigin = "50% 96%";
      canvas.style.transform = `translateX(${((o.x ?? BOX.cx) - BOX.cx).toFixed(1)}px)${o.scale ? ` scale(${o.scale})` : ""}`;
      vrm.scene.rotation.y = (o.yaw || 0) * D2R;
    } else {
      const ent = clamp(o.t / 650), eo = 1 - Math.pow(1 - ent, 3);
      canvas.style.transform = `translateY(${((1 - eo) * 420).toFixed(1)}px)`;
      vrm.scene.rotation.y = 0.12 + Math.sin(o.t / 1000 * 0.4) * 0.03;
    }
    R.render(scene, cam);
  },
};
