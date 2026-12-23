// Reels Studio — GURU 3D (modo 💎 máxima qualidade).
// Modelo GLB gerado a partir da folha de referência do mascote (Gemini → TRELLIS), animado por código:
// como o GLB vem sem esqueleto, aplicamos "skinning" por CPU com pesos calculados pela posição dos vértices
// (cabeça, braços, barba). Tudo é função pura do tempo → determinístico no render quadro a quadro.
//
// window.__guru3d.mount(stage) → Promise<boolean>   (false = não deu: o motion.js cai no Guru 2D)
// window.__guru3d.update({ t, amp, speaking, gesture, gw, target })   (mesmo contrato do RS_AVATAR)
import * as THREE from "./vendor/three.module.js";
import { loadGLB } from "./glb-lite.js";

// caixa do canvas no palco · pixels por unidade do modelo · x do personagem no canvas · y (do modelo) no topo do canvas
const PORTRAIT = { left: 0, top: 1000, w: 800, h: 920, ppu: 780, cx: 300, ty: 0.52, pr: 1.5 };          // Shorts 1080x1920
const WIDE = { left: 0, top: -32, w: 900, h: 1040, ppu: 760, cx: 450, ty: 0.8158, pr: 1.15, wide: true }; // estúdio 1920x1080 (o canvas anda junto com o Guru)
let BOX = PORTRAIT;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
const SHOULDER = 0.19, SY = 0.07, HX = 0.284, HY = -0.157; // medidas do modelo (altura total = 1)
const NECK = [0, 0.15, -0.01];
const REST_ANG = Math.atan2(HY - SY, HX - SHOULDER) / D2R; // direção do braço em repouso (≈ −67°)
const MOUTH = [0, 0.208, 0.127];

let R = null, canvas = null, scene = null, cam = null, model = null, geo = null, ready = false, pending = null;
let rest, wH, wA, wF, wB, side, mouth, mouthIn, tongue, wL, wK, wR;
const HIP_Y = -0.27, KNEE_Y = -0.405, HIP_X = 0.06;

function weights() {
  const n = rest.length / 3;
  wH = new Float32Array(n); wA = new Float32Array(n); wF = new Float32Array(n); wB = new Float32Array(n); side = new Int8Array(n);
  wL = new Float32Array(n); wK = new Float32Array(n); wR = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1];
    // cabeça (turbante + rosto; a barba acompanha parcialmente)
    wH[i] = ss(0.10, 0.21, y) * (y > 0.22 ? 1 : 1 - ss(0.13, 0.17, Math.abs(x)));
    // braços: distância ao eixo ombro→mão
    const s = Math.abs(x) < 0.02 ? 0 : Math.sign(x); side[i] = s;
    if (s) {
      const sx = SHOULDER * s, dx = HX * s - sx, dy = HY - SY, l2 = dx * dx + dy * dy;
      const t = ((x - sx) * dx + (y - SY) * dy) / l2, tc = clamp(t);
      const dist = Math.hypot(x - (sx + dx * tc), y - (SY + dy * tc));
      const dw = 1 - ss(0.05, 0.085, dist);
      wA[i] = dw * ss(0.02, 0.34, t);   // ombro: transição longa e suave (evita o 'braço quebrado')
      wF[i] = dw * ss(0.38, 0.62, t);   // antebraço: dobra no cotovelo (t≈0,5)
    }
    // barba da frente: desce um pouco quando a boca abre
    wB[i] = rest[i * 3 + 2] > 0 && Math.abs(x) < 0.17 ? ss(0.205, 0.13, y) * ss(0.0, 0.06, y) : 0;
    // pernas (caminhada): coxa gira no quadril, canela dobra no joelho; a barra da túnica acompanha de leve
    const lat = ss(0.004, 0.05, Math.abs(x));
    wL[i] = ss(HIP_Y + 0.01, HIP_Y - 0.075, y) * lat;
    wK[i] = ss(KNEE_Y + 0.015, KNEE_Y - 0.03, y) * lat;
    wR[i] = y < HIP_Y + 0.02 && y > -0.36 ? 0.35 * ss(HIP_Y + 0.12, HIP_Y - 0.02, y) : 0; // túnica (balanço)
  }
}

function envMap() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"), lg = g.createLinearGradient(0, 0, 0, 256);
  [[0, "#fff3e0"], [0.5, "#d9c9b6"], [1, "#6b5a49"]].forEach(([o, col]) => lg.addColorStop(o, col));
  g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R); const env = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose(); return env;
}

async function build(stage, opts = {}) {
  BOX = opts.wide ? WIDE : PORTRAIT;
  canvas = document.createElement("canvas");
  const PR = BOX.pr;
  canvas.width = Math.round(BOX.w * PR); canvas.height = Math.round(BOX.h * PR);
  canvas.style.cssText = `position:absolute;left:${BOX.left}px;top:${BOX.top}px;width:${BOX.w}px;height:${BOX.h}px;z-index:${BOX.wide ? 7 : 5};pointer-events:none;will-change:transform`;
  canvas.className = "guru3d";
  stage.appendChild(canvas);
  R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(canvas.width, canvas.height, false);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95;
  scene = new THREE.Scene(); scene.environment = envMap(); scene.environmentIntensity = 0.55;
  // câmera: 1 unidade do modelo = BOX.ppu pixels do palco; o personagem fica em BOX.cx
  const vh = BOX.h / BOX.ppu, fov = 22, dist = (vh / 2) / Math.tan(fov * D2R / 2);
  cam = new THREE.PerspectiveCamera(fov, BOX.w / BOX.h, 0.05, 20);
  const cy = BOX.ty - vh / 2, cxw = (BOX.w / 2 - BOX.cx) / BOX.ppu;
  cam.position.set(cxw, cy, dist); cam.lookAt(cxw, cy, 0);
  // luz de estúdio: principal quente, preenchimento frio, contraluz dourado (descola do fundo)
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6a5547, 0.8));
  const key = new THREE.DirectionalLight(0xfff0dd, 2.0); key.position.set(-1.6, 2.4, 3.2); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.7); fill.position.set(2.6, 0.6, 2.0); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffc766, 1.9); rim.position.set(2.2, 2.0, -2.6); scene.add(rim);

  model = await loadGLB(new URL("models/guru.glb", import.meta.url).href);
  const mesh = model.getObjectByProperty("isMesh", true);
  geo = mesh.geometry; rest = Float32Array.from(geo.attributes.position.array);
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  weights();
  // boca: abre pela energia da voz (desenhada sobre a boca pintada, abaixo do bigode)
  const dark = new THREE.MeshBasicMaterial({ color: 0x2b0a0c, depthTest: false, transparent: true });
  const tong = new THREE.MeshBasicMaterial({ color: 0xb4504a, depthTest: false, transparent: true });
  mouth = new THREE.Group(); mouth.renderOrder = 20;
  mouthIn = new THREE.Mesh(new THREE.CircleGeometry(1, 28), dark); mouthIn.renderOrder = 20;
  tongue = new THREE.Mesh(new THREE.CircleGeometry(1, 20), tong); tongue.renderOrder = 21;
  mouth.add(mouthIn); mouth.add(tongue);
  model.add(mouth);
  model.position.y = 0; scene.add(model);
  ready = true; render(0);
  return true;
}

function render(t) { R.render(scene, cam); }

// braços em repouso: valores negativos fecham o braço para perto do quadril (0 = pose original do modelo, mais aberta)
const BRACO_REPOUSO = { o1: -11, o2: -9 };

function pose(o) {
  const t = o.t, s = t / 1000, amp = clamp(o.amp || 0), sp = clamp(o.speaking || 0), open = sp * amp;
  const g = o.gesture, w = clamp(o.gw || 0);
  const breath = Math.sin(s * 2.1);
  // alvo (para onde olha/aponta) em coordenadas do palco → ângulo na tela a partir do ombro
  const proj = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(cam); return { x: BOX.left + (o.ox || 0) + (v.x + 1) / 2 * BOX.w, y: BOX.top + (1 - v.y) / 2 * BOX.h }; };
  const head = proj(0, 0.3);
  // esq: o Guru está do lado direito do palco → gesticula com o outro braço (o que fica voltado para o conteúdo)
  const shR = o.esq ? proj(-SHOULDER, SY) : proj(SHOULDER, SY), dir = o.esq ? -1 : 1;
  let look = 0, aim = null;
  if (o.target) { look = g === "point" ? w : 0; aim = o.target; }
  const lookX = aim ? clamp((aim.x - head.x) / 500, -1, 1) * look : 0, lookY = aim ? clamp((aim.y - head.y) / 600, -1, 1) * look : 0;
  // cabeça: acena com a voz, olha para o alvo, balanço leve
  const nod = (-amp * 3.2 + Math.sin(s * 1.3) * 0.8 + lookY * 5) * D2R;
  const yaw = (lookX * 14 + Math.sin(s * 0.8) * 2.2) * D2R;
  const roll = (-lookX * 4 + Math.sin(s * 1.1) * 1.2 + amp * Math.sin(s * 9) * 1.2) * D2R;
  // braços em 2 ossos: ombro (até ~58°) + cotovelo (o resto). Ângulos em graus acima da posição de repouso.
  // braços em repouso enquanto fala (sem balançar); só apontam e acenam
  const rb = Math.sin(s * 2.1) * 0.6;
  let r1 = BRACO_REPOUSO.o1 + rb, r2 = BRACO_REPOUSO.o2 + rb, l1 = BRACO_REPOUSO.o1 - rb, l2 = BRACO_REPOUSO.o2 - rb;
  const split = (tot) => { const a = Math.min(tot * 0.5, 58); return [a, tot - a]; };
  if (g === "point" && aim) {
    const phi = clamp(Math.atan2(-(aim.y - shR.y), dir * (aim.x - shR.x)) / D2R, -25, 70);
    const [a, b] = split(clamp(phi - REST_ANG, 12, 112));
    r1 += (a - r1) * w; r2 += (b - r2) * w; l1 += (3 - l1) * w; l2 += (6 - l2) * w;
  } else if (g === "wave") {
    const [a, b] = split(108); const sw = Math.sin(s * 9) * 20;
    r1 += (a - r1) * w; r2 += (b + sw - r2) * w;
  }
  if (o.esq) { [r1, l1] = [l1, r1]; [r2, l2] = [l2, r2]; }
  // caminhada: fase pela distância percorrida (o pé não "patina"); amplitude some ao parar
  const wa = clamp(o.walk || 0), ph = o.phase || 0;
  if (wa > 0) { r1 *= 1 - wa * 0.7; r2 *= 1 - wa * 0.6; l1 *= 1 - wa * 0.7; l2 *= 1 - wa * 0.6; }
  const legA = 27 * wa * D2R, leg = Math.sin(ph);
  const legL = legA * leg, legR = -legA * leg;
  const kneeL = Math.max(0, Math.sin(ph - 0.6)) * 42 * wa * D2R, kneeR = Math.max(0, Math.sin(ph + Math.PI - 0.6)) * 42 * wa * D2R;
  const armSw = 16 * wa * D2R * leg; // braços balançam ao contrário das pernas
  return { open, nod, yaw, roll, r1: r1 * D2R, r2: r2 * D2R, l1: l1 * D2R, l2: l2 * D2R, breath, s, amp, wa, legL, legR, kneeL, kneeR, armSw, ph };
}

function skin(P) {
  const pos = geo.attributes.position.array, n = rest.length / 3;
  const cn = Math.cos(P.nod), sn = Math.sin(P.nod), cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), cr = Math.cos(P.roll), sr = Math.sin(P.roll);
  for (let i = 0; i < n; i++) {
    let x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
    const bw = wB[i];
    if (bw) { y -= 0.016 * P.open * bw; x += Math.sin(P.s * 1.7 + y * 14) * 0.0015 * bw * (0.3 + P.amp); }
    const hw = wH[i];
    if (hw > 0) {
      // rotação da cabeça em torno do pescoço, com peso (pitch→yaw→roll), mistura linear pelo peso
      let px = x - NECK[0], py = y - NECK[1], pz = z - NECK[2];
      let y1 = py * cn - pz * sn, z1 = py * sn + pz * cn; py = y1; pz = z1;
      let x2 = px * cy + pz * sy, z2 = -px * sy + pz * cy; px = x2; pz = z2;
      let x3 = px * cr - py * sr, y3 = px * sr + py * cr; px = x3; py = y3;
      x += (px + NECK[0] - x) * hw; y += (py + NECK[1] - y) * hw; z += (pz + NECK[2] - z) * hw;
    }
    if (P.wa > 0) {
      // pernas: rotação no plano y-z (frente = +z) em torno do quadril; joelho dobra levantando o pé
      const lw = wL[i];
      if (lw > 0) {
        const sd = x >= 0 ? 1 : -1, a = (sd > 0 ? P.legR : P.legL) * lw;
        const kw = wK[i], k = (sd > 0 ? P.kneeR : P.kneeL) * kw;
        if (k) { const c = Math.cos(k), n0 = Math.sin(k), dy = y - KNEE_Y, dz = z; y = KNEE_Y + dy * c - dz * n0; z = dy * n0 + dz * c; }
        if (a) { const c = Math.cos(a), n0 = Math.sin(a), dy = y - HIP_Y, dz = z; y = HIP_Y + dy * c - dz * n0; z = dy * n0 + dz * c; }
      }
      const rw = wR[i];
      if (rw > 0) z += Math.sin(P.ph * 2) * 0.006 * rw * P.wa; // túnica balança no ritmo dos passos
      // braços: balanço para frente/trás (plano y-z) em torno do ombro
      const amw = Math.max(wA[i], wF[i]);
      if (amw > 0 && P.armSw) {
        const a = (side[i] > 0 ? P.armSw : -P.armSw) * amw, c = Math.cos(a), n0 = Math.sin(a), dy = y - SY, dz = z;
        y = SY + dy * c - dz * n0; z = dy * n0 + dz * c;
      }
    }
    const aw = wA[i];
    if (aw > 0 || wF[i] > 0) {
      const sd = side[i], sx0 = SHOULDER * sd, a1 = (sd > 0 ? P.r1 : -P.l1) * aw, a2 = (sd > 0 ? P.r2 : -P.l2) * wF[i];
      // cotovelo (posição de repouso, ao longo do eixo ombro→mão)
      const ex = sx0 + (HX * sd - sx0) * 0.5, ey = SY + (HY - SY) * 0.5;
      if (a2) { const c = Math.cos(a2), n2 = Math.sin(a2), dx = x - ex, dy = y - ey; x = ex + dx * c - dy * n2; y = ey + dx * n2 + dy * c; }
      if (a1) { const c = Math.cos(a1), n1 = Math.sin(a1), dx = x - sx0, dy = y - SY; x = sx0 + dx * c - dy * n1; y = SY + dx * n1 + dy * c; }
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
}

window.__guru3d = {
  mount(stage, opts) {
    if (pending) return pending;
    pending = Promise.race([build(stage, opts), new Promise((r) => setTimeout(() => r(false), 25000))]).catch((e) => { console.warn("Guru 3D indisponível:", e.message); canvas?.remove(); return false; });
    return pending;
  },
  unmount() { canvas?.remove(); },
  box() { return BOX; },
  update(o) {
    if (!ready) return;
    if (BOX.wide || o.x != null) o = { ...o, ox: (o.x ?? BOX.cx) - BOX.cx };
    const P = pose(o), t = o.t;
    skin(P);
    if (BOX.wide) {
      // estúdio: o canvas acompanha o Guru pelo palco; ele gira para onde anda/olha; sobe e desce a cada passo
      canvas.style.transformOrigin = "50% 96%";
      canvas.style.transform = `translateX(${((o.x ?? BOX.cx) - BOX.cx).toFixed(1)}px)${o.scale ? ` scale(${o.scale})` : ""}`;
      const bob = P.wa * Math.abs(Math.sin(P.ph)) * 0.012;
      model.scale.set(1, 1 + P.breath * 0.004, 1);
      model.rotation.y = (o.yaw || 0) * D2R + Math.sin(P.s * 0.9) * 0.04 * (1 - P.wa) + P.yaw * 0.25;
      model.rotation.z = Math.sin(P.ph) * 0.025 * P.wa;
      model.position.y = bob - P.wa * 0.006;
    } else {
      // entrada: sobe do rodapé
      const ent = clamp(t / 650), eo = 1 - Math.pow(1 - ent, 3);
      const palco = o.x != null; // Short com "palco": o Guru fica à direita ou atravessa a tela andando
      if (palco) canvas.style.transformOrigin = `${(o.x + (o.x < 540 ? -140 : 140)).toFixed(1)}px 100%`; // recua sempre para o seu canto
      canvas.style.transform = `${palco ? `translateX(${(o.x - BOX.cx).toFixed(1)}px) ` : ""}translateY(${((1 - eo) * 420).toFixed(1)}px)`;
      // respiração: o corpo todo "enche" um fiapo; leve balanço
      model.scale.set(1, 1 + P.breath * 0.004, 1); model.rotation.y = Math.sin(P.s * 0.9) * 0.05 + P.yaw * 0.25; model.position.y = -0.0;
      if (P.wa > 0) {
        model.rotation.y += (o.yaw || 0) * D2R; model.rotation.z = Math.sin(P.ph) * 0.025 * P.wa;
        model.position.y = P.wa * (Math.abs(Math.sin(P.ph)) * 0.012 - 0.006);
      } else model.rotation.z = 0;
    }
    // boca acompanha a cabeça (mesma rotação em torno do pescoço)
    const e = new THREE.Euler(P.nod, P.yaw, P.roll, "YXZ");
    mouth.position.set(MOUTH[0], MOUTH[1] - 0.016 * P.open * 0.5, MOUTH[2]);
    const v = mouth.position.clone().sub(new THREE.Vector3(...NECK)).applyEuler(e).add(new THREE.Vector3(...NECK));
    mouth.position.copy(v); mouth.rotation.copy(e);
    const o2 = P.open;
    mouth.visible = o2 > 0.05;
    mouthIn.scale.set(0.018 - 0.004 * o2, 0.003 + 0.017 * o2, 1);
    tongue.visible = o2 > 0.45; tongue.scale.set(0.011, 0.0055, 1); tongue.position.set(0, -0.008 * o2, 0.0005);
    render(t);
  },
};
