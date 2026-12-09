// Reels Studio — APRESENTADORAS 3D (100% Three.js, sem modelo baixado).
// Três apresentadoras montadas em código, com "esqueleto" de juntas (pescoço, cabeça, ombros, cotovelos, punhos),
// olhos que piscam, sobrancelhas, boca que abre com a voz, cabelo, roupa e acessórios:
//   social      → Bia: elegante, cabelo longo mel, blazer creme, colar de pérolas
//   jovem       → Lia: cachos volumosos, jaqueta colorida, gestos animados
//   jornalista  → Marina: morena, cabelo castanho na altura do ombro, terninho azul-marinho, postura de âncora
// Mesmo contrato do Guru 3D: window.__presenter3d.mount(stage, { wide, quem }) e .update({ t, amp, speaking, gesture, gw, target, x, walk, phase, yaw, scale }).
// Tudo é função pura do tempo → o render quadro a quadro sai igual sempre.
import * as THREE from "./vendor/three.module.js";

const PORTRAIT = { left: 0, top: 1000, w: 800, h: 920, ppu: 1180, cx: 300, ty: 0.65, pr: 1.5 }; // da cabeça até a coxa (enquadramento de âncora de TV)
const WIDE = { left: 0, top: -32, w: 900, h: 1040, ppu: 800, cx: 450, ty: 0.7, pr: 1.15, wide: true };
let BOX = PORTRAIT;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const D2R = Math.PI / 180;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const PERSONAS = {
  social: { nome: "Bia", pele: 0xF2C6A5, rubor: 0xE89A8A, cabelo: 0xB07A3E, cabelo2: 0xD9A866, tipo: "longo", iris: 0x5E7F3A, labio: 0xC0566B,
    roupa: 0xF1E6D6, roupa2: 0xE2D2BC, blusa: 0xE7A1B0, baixo: 0xF1E6D6, saia: true, sapato: 0xC69C72, perolas: true, brinco: "perola", energia: 0.8, ritmo: 1.0 },
  jovem: { nome: "Lia", pele: 0x8E5A3C, rubor: 0xB0614C, cabelo: 0x2A1810, cabelo2: 0x6A3E22, tipo: "cachos", iris: 0x3A2317, labio: 0x9C4A4E,
    roupa: 0x7B5CFF, roupa2: 0x5B3FE0, blusa: 0xFFFFFF, baixo: 0x4C6E9E, saia: false, sapato: 0xF5F5F5, perolas: false, brinco: "argola", energia: 1.3, ritmo: 1.25 },
  jornalista: { nome: "Marina", pele: 0xC98D64, rubor: 0xC4705C, cabelo: 0x3B2416, cabelo2: 0x5C3A22, tipo: "chanel", iris: 0x4A2E1C, labio: 0xA5465A,
    roupa: 0x1F2B47, roupa2: 0x16203A, blusa: 0xEEF2F7, baixo: 0x1F2B47, saia: false, sapato: 0x1A1A1A, perolas: false, brinco: "ponto", energia: 0.95, ritmo: 0.95 },
};

let R = null, canvas = null, scene = null, cam = null, root = null, ready = false, pending = null, P0 = null;
const J = {}; // juntas

function envMap() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d"), lg = g.createLinearGradient(0, 0, 0, 256);
  [[0, "#fffaf2"], [0.45, "#e9dfd4"], [1, "#5f5650"]].forEach(([o, col]) => lg.addColorStop(o, col));
  g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(R); const env = pm.fromEquirectangular(tex).texture; tex.dispose(); pm.dispose(); return env;
}
// textura de fios (cabelo) e de trama (tecido): dá acabamento de "animação de cinema" sem pesar
function texFios(base, claro) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#" + base.toString(16).padStart(6, "0"); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) { const x = hash(i) * 256, w = 0.6 + hash(i + 9) * 1.6; g.strokeStyle = `rgba(${(claro >> 16) & 255},${(claro >> 8) & 255},${claro & 255},${0.08 + hash(i + 3) * 0.22})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 80, x - 6, 170, x + 3, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = {
  pele: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffd9c4), sheenRoughness: 0.6 }),
  tecido: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, sheen: 0.6, sheenColor: new THREE.Color(0xffffff).lerp(new THREE.Color(c), 0.5), sheenRoughness: 0.5 }),
  cabelo: (c, c2) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: texFios(c, c2), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(c2) }),
  liso: (c, r = 0.35) => new THREE.MeshStandardMaterial({ color: c, roughness: r }),
  brilho: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, metalness: 0.1 }),
  basico: (c) => new THREE.MeshBasicMaterial({ color: c }),
};
function esfera(r, mat, sx = 1, sy = 1, sz = 1, seg = 40) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat); m.scale.set(sx, sy, sz); return m; }
// cápsula que nasce na origem e desce (para braços e pernas)
function membro(r1, r2, len, mat) {
  const g = new THREE.CylinderGeometry(r1, r2, len, 24, 1, true); g.translate(0, -len / 2, 0);
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, mat));
  const a = esfera(r1, mat, 1, 1, 1, 24); grp.add(a);
  const b = esfera(r2, mat, 1, 1, 1, 24); b.position.y = -len; grp.add(b);
  return grp;
}
function torno(pontos, mat, sz = 0.62, seg = 48) {
  const g = new THREE.LatheGeometry(pontos.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const m = new THREE.Mesh(g, mat); m.scale.z = sz; return m;
}
function tubo(pts, r, mat) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return new THREE.Mesh(new THREE.TubeGeometry(c, 24, r, 8, false), mat); }

/* ---------------- montagem ---------------- */
function montar(P) {
  const pele = M.pele(P.pele), roupa = M.tecido(P.roupa), roupa2 = M.tecido(P.roupa2), blusa = M.tecido(P.blusa), baixo = M.tecido(P.baixo), sapato = M.brilho(P.sapato);
  const cab = M.cabelo(P.cabelo, P.cabelo2);
  root = new THREE.Group();
  // ---- pernas e quadril ----
  const quadril = new THREE.Group(); quadril.position.y = -0.06; root.add(quadril); J.quadril = quadril;
  if (P.saia) quadril.add(torno([[0.0, 0.02], [0.088, 0.015], [0.1, -0.06], [0.112, -0.2], [0.0, -0.2]], baixo, 0.7));
  else quadril.add(torno([[0.0, 0.02], [0.09, 0.015], [0.095, -0.05], [0.0, -0.06]], baixo, 0.66));
  for (const s of [-1, 1]) {
    const perna = new THREE.Group(); perna.position.set(0.045 * s, -0.04, 0); quadril.add(perna); J["perna" + s] = perna;
    const coxa = membro(0.04, 0.032, 0.2, P.saia ? pele : baixo); perna.add(coxa);
    const joelho = new THREE.Group(); joelho.position.y = -0.2; perna.add(joelho); J["joelho" + s] = joelho;
    joelho.add(membro(0.031, 0.024, 0.2, P.saia ? pele : baixo));
    const pe = esfera(0.03, sapato, 0.9, 0.55, 1.9); pe.position.set(0, -0.215, 0.03); joelho.add(pe);
  }
  // ---- tronco ----
  const tronco = new THREE.Group(); tronco.position.y = -0.04; root.add(tronco); J.tronco = tronco;
  const peito = torno([[0.0, -0.1], [0.094, -0.098], [0.09, -0.04], [0.078, 0.03], [0.083, 0.1], [0.094, 0.18], [0.1, 0.235], [0.09, 0.27], [0.05, 0.29], [0.0, 0.295]], roupa, 0.6);
  tronco.add(peito);
  // decote em V com a blusa, lapelas e botões
  const v = new THREE.Shape(); v.moveTo(-0.034, 0.282); v.lineTo(0.034, 0.282); v.lineTo(0, 0.17); v.closePath();
  const decote = new THREE.Mesh(new THREE.ShapeGeometry(v), blusa); decote.position.z = 0.059; tronco.add(decote);
  if (P.tipo !== "cachos") for (const s of [-1, 1]) {
    const l = new THREE.Shape(); l.moveTo(0.034 * s, 0.284); l.lineTo(0.052 * s, 0.27); l.lineTo(0.004 * s, 0.165); l.lineTo(0, 0.17); l.closePath();
    const lap = new THREE.Mesh(new THREE.ShapeGeometry(l), roupa2); lap.position.z = 0.0605; tronco.add(lap);
  } else {
    // jaqueta aberta da jovem: faixas da jaqueta por cima da camiseta
    for (const s of [-1, 1]) { const f = esfera(0.03, roupa2, 0.55, 3.0, 0.5); f.position.set(0.05 * s, 0.13, 0.05); tronco.add(f); }
    const col = tubo([[-0.03, 0.235, 0.05], [0, 0.205, 0.062], [0.03, 0.235, 0.05]], 0.0028, M.brilho(0xF2C94C)); tronco.add(col);
  }
  if (P.tipo !== "cachos") for (const y of [0.12, 0.075]) { const b = esfera(0.006, M.brilho(P.roupa2), 1, 1, 0.5, 12); b.position.set(0.0, y, 0.06); tronco.add(b); }
  // pescoço e colar
  const pescoco = new THREE.Group(); pescoco.position.y = 0.282; tronco.add(pescoco); J.pescoco = pescoco;
  const pg = new THREE.CylinderGeometry(0.03, 0.034, 0.05, 24); pg.translate(0, 0.012, 0); pescoco.add(new THREE.Mesh(pg, pele));
  if (P.perolas) for (let i = 0; i < 22; i++) { const a = (i / 21) * Math.PI * 1.1 - Math.PI * 0.55; const p = esfera(0.0052, M.brilho(0xFFF8EC), 1, 1, 1, 12); p.position.set(Math.sin(a) * 0.036, -0.004 - Math.cos(a) * 0.012, Math.cos(a) * 0.03); pescoco.add(p); }
  // ---- cabeça ----
  const cabeca = new THREE.Group(); cabeca.position.y = 0.028; cabeca.scale.setScalar(1.24); pescoco.add(cabeca); J.cabeca = cabeca;
  // cabeça numa peça só (formato de ovo: bochechas cheias, queixo delicado)
  const rosto = torno([[0, -0.012], [0.022, -0.008], [0.044, 0.006], [0.064, 0.03], [0.079, 0.062], [0.086, 0.098], [0.085, 0.13], [0.077, 0.158], [0.058, 0.18], [0.03, 0.192], [0, 0.195]], pele, 1.0, 56);
  rosto.position.y = -0.002; cabeca.add(rosto);

  for (const s of [-1, 1]) { const b = esfera(0.014, M.pele(P.rubor), 1, 0.6, 0.3); b.position.set(0.052 * s, 0.062, 0.068); b.material.transparent = true; b.material.opacity = 0.14; cabeca.add(b); }
  const nariz = esfera(0.011, pele, 0.95, 1.2, 1.1); nariz.position.set(0, 0.07, 0.086); cabeca.add(nariz);
  for (const s of [-1, 1]) { const o = esfera(0.014, pele, 0.6, 1.1, 0.8); o.position.set(0.084 * s, 0.08, 0.0); cabeca.add(o); J["orelha" + s] = o;
    if (P.brinco === "perola") { const b = esfera(0.007, M.brilho(0xFFF8EC), 1, 1, 1, 14); b.position.set(0.087 * s, 0.056, 0.006); cabeca.add(b); }
    if (P.brinco === "argola") { const t = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0022, 8, 28), M.brilho(0xF2C94C)); t.position.set(0.088 * s, 0.045, 0.004); t.rotation.y = Math.PI / 2; cabeca.add(t); }
    if (P.brinco === "ponto") { const b = esfera(0.0045, M.brilho(0xE8E8F0), 1, 1, 1, 12); b.position.set(0.087 * s, 0.06, 0.008); cabeca.add(b); } }
  // olhos (branco, íris, pupila, brilho), pálpebras e cílios
  J.olhos = []; J.palp = [];
  for (const s of [-1, 1]) {
    const olho = new THREE.Group(); olho.position.set(0.034 * s, 0.094, 0.07); cabeca.add(olho);
    olho.add(esfera(0.021, M.liso(0xFBFBFB, 0.2), 1, 1.05, 0.72));
    const iris = new THREE.Group(); iris.position.z = 0.0148; olho.add(iris); J.olhos.push(iris);
    const ir = new THREE.Mesh(new THREE.CircleGeometry(0.0128, 32), M.liso(P.iris, 0.25)); iris.add(ir);
    const pu = new THREE.Mesh(new THREE.CircleGeometry(0.0064, 24), M.basico(0x0B0705)); pu.position.z = 0.0003; iris.add(pu);
    const br = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 16), M.basico(0xFFFFFF)); br.position.set(0.0038, 0.0042, 0.0006); iris.add(br);
    const pv = new THREE.Group(); olho.add(pv); J.palp.push(pv);
    const pal = new THREE.Mesh(new THREE.SphereGeometry(0.0222, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), pele); pal.scale.set(1, 1.05, 0.78); pv.add(pal);
    const cil = new THREE.Mesh(new THREE.TorusGeometry(0.0218, 0.0018, 6, 24, Math.PI), M.basico(0x1A0F0A)); cil.rotation.x = Math.PI / 2; cil.scale.z = 0.8; pv.add(cil);
    const ponta = tubo([[0.017 * s, 0.0, 0.006], [0.022 * s, 0.004, 0.006], [0.025 * s, 0.009, 0.003]], 0.0015, M.basico(0x1A0F0A)); pv.add(ponta);
    // sobrancelha
    const sb = tubo([[-0.017 * s, 0.0, 0.0], [0.0, 0.0055, 0.003], [0.018 * s, 0.001, 0.0]], 0.0026, M.liso(P.cabelo, 0.6)); sb.position.set(0.034 * s, 0.124, 0.08); cabeca.add(sb); J["sobr" + s] = sb;
  }
  // boca: lábios + interior escuro + dentes
  const boca = new THREE.Group(); boca.position.set(0, 0.041, 0.074); cabeca.add(boca); J.boca = boca;
  const interior = esfera(0.016, M.basico(0x3A0F14), 1, 0.4, 0.3, 20); boca.add(interior); J.bocaIn = interior;
  const dentes = esfera(0.012, M.liso(0xFFFFFF, 0.3), 1, 0.22, 0.3, 16); dentes.position.set(0, 0.004, 0.002); boca.add(dentes); J.dentes = dentes;
  const labS = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0042, 10, 28, Math.PI), M.brilho(P.labio)); labS.scale.set(1, 0.42, 0.7); boca.add(labS); J.labS = labS;
  const labI = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.005, 10, 28, Math.PI), M.brilho(P.labio)); labI.rotation.z = Math.PI; labI.scale.set(1, 0.5, 0.7); boca.add(labI); J.labI = labI;
  // ---- cabelo ----
  // casca de cabelo: cobre topo, lados e nuca, aberta na frente (o rosto)
  const capa = new THREE.Mesh(new THREE.SphereGeometry(0.1, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.3), cab); capa.scale.set(1.0, 1.12, 1.02); capa.position.set(0, 0.086, -0.004); capa.rotation.x = 0.12;
  if (P.tipo !== "cachos") cabeca.add(capa);
  const casca = (ab, desce, r = 0.1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 36, Math.PI / 2 + ab / 2, Math.PI * 2 - ab, 0, Math.PI * desce), cab); m.scale.set(1.0, 1.12, 1.02); m.position.set(0, 0.086, -0.004); return m; };
  if (P.tipo === "longo") {
    cabeca.add(casca(1.75, 0.7));
    const costas = esfera(0.09, cab, 1.2, 2.1, 0.5); costas.position.set(0, -0.04, -0.055); cabeca.add(costas);
    for (const s of [-1, 1]) { const m = esfera(0.03, cab, 0.95, 3.6, 0.7); m.position.set(0.078 * s, -0.01, 0.022); m.rotation.z = 0.08 * s; cabeca.add(m); }
    const franja = new THREE.Mesh(new THREE.SphereGeometry(0.103, 40, 16, Math.PI * 0.3, Math.PI * 0.55, Math.PI * 0.12, Math.PI * 0.2), cab); franja.scale.set(1.0, 1.12, 1.04); franja.position.set(0, 0.086, -0.002); franja.rotation.z = 0.18; cabeca.add(franja); // franja de lado, colada na testa
  } else if (P.tipo === "chanel") {
    cabeca.add(casca(1.7, 0.8));
    for (const s of [-1, 1]) { const p = esfera(0.032, cab, 0.72, 1.65, 0.9); p.position.set(0.083 * s, 0.03, 0.018); p.rotation.z = -0.12 * s; cabeca.add(p); }
    const franja = new THREE.Mesh(new THREE.SphereGeometry(0.103, 40, 16, Math.PI * 0.15, Math.PI * 0.55, Math.PI * 0.12, Math.PI * 0.2), cab); franja.scale.set(1.0, 1.12, 1.04); franja.position.set(0, 0.086, -0.002); franja.rotation.z = -0.2; cabeca.add(franja); // franja de lado, colada na testa
  } else {
    // cachos: coque alto volumoso + cachinhos na linha do cabelo
    cabeca.add(casca(1.9, 0.5, 0.095));
    const c1 = M.cabelo(P.cabelo, P.cabelo2), c2 = M.cabelo(P.cabelo2, 0xA06A3E);
    for (let i = 0; i < 46; i++) {
      const u = hash(i * 3.1), w = hash(i * 7.7), th = u * Math.PI * 2, ph = Math.acos(1 - w * 1.4);
      const r = 0.058 + hash(i) * 0.01, b = esfera(0.024 + hash(i + 2) * 0.012, i % 3 ? c1 : c2, 1, 1, 1, 18);
      b.position.set(Math.sin(ph) * Math.cos(th) * r, 0.2 + Math.cos(ph) * r * 0.9, Math.sin(ph) * Math.sin(th) * r - 0.01); cabeca.add(b);
    }
    for (let i = 0; i < 22; i++) { const a = -Math.PI * 0.95 + (i / 21) * Math.PI * 1.9; const b = esfera(0.014 + hash(i + 40) * 0.006, i % 2 ? c1 : c2, 1, 1, 1, 14); b.position.set(Math.sin(a) * 0.088, 0.13 + Math.cos(a * 2) * 0.008, Math.cos(a) * 0.075 - 0.006); if (Math.cos(a) > 0.55) b.position.y += 0.025; cabeca.add(b); }
    const faixa = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 10, 40), M.tecido(0xFF6FB5)); faixa.position.set(0, 0.155, -0.005); faixa.rotation.x = Math.PI / 2 - 0.25; faixa.scale.set(1, 1.05, 1); cabeca.add(faixa);
  }
  // ---- braços ----
  for (const s of [-1, 1]) {
    const ombro = new THREE.Group(); ombro.position.set(0.098 * s, 0.24, 0); tronco.add(ombro); J["ombro" + s] = ombro;
    ombro.add(esfera(0.035, roupa, 1, 0.85, 0.85, 24));
    ombro.add(membro(0.034, 0.029, 0.15, roupa));
    const cotovelo = new THREE.Group(); cotovelo.position.y = -0.15; ombro.add(cotovelo); J["cot" + s] = cotovelo;
    cotovelo.add(membro(0.028, 0.022, 0.13, roupa));
    const punho = new THREE.Group(); punho.position.y = -0.135; cotovelo.add(punho); J["punho" + s] = punho;
    const pm = esfera(0.021, pele, 0.9, 0.6, 1, 16); punho.add(pm);
    const mao = new THREE.Group(); mao.position.y = -0.006; punho.add(mao); J["mao" + s] = mao;
    const palma = esfera(0.024, pele, 0.95, 1.2, 0.55, 20); palma.position.y = -0.025; mao.add(palma);
    const ded = []; // dedos: 0 = indicador (fica esticado ao apontar)
    for (let k = 0; k < 4; k++) { const d = new THREE.Group(); d.position.set((-0.012 + k * 0.008) * s, -0.048, 0.004); mao.add(d); d.add(membro(0.0045, 0.004, 0.024 - Math.abs(k - 1.2) * 0.003, pele)); ded.push(d); }
    const pol = new THREE.Group(); pol.position.set(-0.018 * s, -0.022, 0.012); pol.rotation.z = -0.7 * s; mao.add(pol); pol.add(membro(0.0055, 0.0045, 0.022, pele));
    J["dedos" + s] = ded;
  }
  return root;
}

/* ---------------- pose (função do tempo) ---------------- */
function pose(o) {
  const P = P0, t = o.t, s = (t / 1000) * P.ritmo, amp = clamp(o.amp || 0), sp = clamp(o.speaking || 0), open = sp * amp;
  const g = o.gesture, w = clamp(o.gw || 0), E = P.energia;
  const proj = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(cam); return { x: BOX.left + (o.ox || 0) + (v.x + 1) / 2 * BOX.w, y: BOX.top + (1 - v.y) / 2 * BOX.h }; };
  const head = proj(0, 0.36), shR = proj(0.1, 0.2);
  // cabeça: acompanha a fala, olha para o alvo quando aponta
  const aim = o.target || null, look = aim && g === "point" ? w : 0;
  const lx = aim ? clamp((aim.x - head.x) / 520, -1, 1) * look : 0, ly = aim ? clamp((aim.y - head.y) / 650, -1, 1) * look : 0;
  J.cabeca.rotation.set((-amp * 4 * E + Math.sin(s * 1.4) * 1.4 + ly * 7) * D2R, (lx * 18 + Math.sin(s * 0.7) * 4 * E) * D2R, (Math.sin(s * 1.05) * 3 + amp * Math.sin(s * 7) * 1.6 * E - lx * 3) * D2R);
  J.pescoco.rotation.set(Math.sin(s * 0.9) * 1.2 * D2R, 0, 0);
  // olhos olham para o alvo (ou para a câmera), piscam de 3 a 5 s
  J.olhos.forEach((ir) => ir.position.set(lx * 0.004, -ly * 0.003, 0.0148));
  let pis = 0; { const per = 3400 + hash(Math.floor(t / 3700)) * 1600, k = t % per; pis = k < 130 ? Math.sin((k / 130) * Math.PI) : 0; }
  J.palp.forEach((pv) => { pv.rotation.x = -1.05 + 2.55 * pis - amp * 0.1; });
  // sobrancelhas sobem nas ênfases
  const sob = clamp(amp - 0.55) * 1.6 * E;
  for (const sd of [-1, 1]) { const b = J["sobr" + sd]; b.position.y = 0.122 + sob * 0.006; b.rotation.z = -sd * sob * 0.12; }
  // boca: abre com a energia da voz, com variação de "sílabas"
  const vis = 0.65 + 0.35 * Math.sin(s * 23) * Math.sin(s * 9.3 + 1.1);
  const ab = open * vis;
  J.bocaIn.scale.set(1 - ab * 0.25, 0.25 + ab * 1.35, 0.3); J.bocaIn.position.y = -ab * 0.006;
  J.dentes.visible = ab > 0.18; J.dentes.position.y = 0.003 - ab * 0.001;
  J.labI.position.y = -0.002 - ab * 0.014; J.labS.position.y = 0.001 + ab * 0.002;
  J.labS.scale.x = J.labI.scale.x = 1 - ab * 0.18;
  // tronco: respira e balança de leve
  const resp = Math.sin(s * 2.0);
  J.tronco.rotation.set(Math.sin(s * 0.6) * 0.6 * D2R, Math.sin(s * 0.5) * 3 * D2R * E, Math.sin(s * 0.8) * 1.4 * D2R);
  J.tronco.scale.set(1 + resp * 0.006, 1 + resp * 0.004, 1 + resp * 0.008);
  // braços: repouso, gesticulando enquanto fala, apontando ou acenando
  const fala = sp * (0.45 + amp * 0.55) * E;
  const repouso = (sd) => ({ oz: (8 + Math.sin(s * 2) * 0.6) * sd, ox: -6, cz: 4 * sd, cx: -22, pz: 0, px: 0, dedo: 0.35 });
  const explica = (sd, fase) => ({ oz: (12 + Math.sin(s * 3.1 + fase) * 5 * fala) * sd, ox: -12 - fala * 10 - Math.sin(s * 2.7 + fase) * 6 * fala, cz: (-18 + Math.sin(s * 4.2 + fase) * 12 * fala) * sd, cx: -48 - fala * 14 + Math.sin(s * 3.3 + fase) * 12 * fala, pz: (-10 + Math.sin(s * 5 + fase) * 14 * fala) * sd, px: -10, dedo: 0.12 });
  const mix = (a, b, k) => { const r = {}; for (const key in a) r[key] = a[key] + (b[key] - a[key]) * k; return r; };
  let L = mix(repouso(-1), explica(-1, 0), clamp(fala * 1.4)), Rr = mix(repouso(1), explica(1, 2.1), clamp(fala * 1.1));
  let aponta = 0;
  if (g === "point" && aim) {
    // braço do lado do conteúdo (+x na tela) aponta para o alvo
    const phi = clamp(Math.atan2(-(aim.y - shR.y), aim.x - shR.x) / D2R, -20, 80);
    const alvo = { oz: clamp(phi + 90, 30, 165), ox: -12, cz: 8, cx: -8, pz: 10, px: 0, dedo: 0 };
    Rr = mix(Rr, alvo, w); aponta = w;
  } else if (g === "wave") {
    const alvo = { oz: 145, ox: -6, cz: 20 + Math.sin(s * 9) * 22, cx: -10, pz: Math.sin(s * 9) * 10, px: 0, dedo: 0.05 };
    Rr = mix(Rr, alvo, w);
  }
  // caminhada (vídeo longo)
  const wa = clamp(o.walk || 0), ph = o.phase || 0, leg = Math.sin(ph);
  for (const [sd, A] of [[-1, L], [1, Rr]]) {
    const om = J["ombro" + sd], co = J["cot" + sd], pu = J["punho" + sd];
    om.rotation.set((A.ox + wa * 16 * leg * -sd) * D2R, 0, A.oz * D2R);
    co.rotation.set(A.cx * D2R, 0, A.cz * D2R);
    pu.rotation.set(A.px * D2R, 0, A.pz * D2R);
    J["dedos" + sd].forEach((d, k) => { const cur = sd === 1 && k === 0 ? A.dedo * (1 - aponta) : sd === 1 ? Math.max(A.dedo, aponta * 1.3) : A.dedo; d.rotation.x = cur * 1.3; });
  }
  for (const sd of [-1, 1]) {
    J["perna" + sd].rotation.x = 24 * wa * D2R * leg * sd;
    J["joelho" + sd].rotation.x = Math.max(0, Math.sin(ph + (sd > 0 ? Math.PI : 0) - 0.6)) * 38 * wa * D2R;
  }
  J.quadril.rotation.y = Math.sin(s * 0.5) * 2 * D2R * (1 - wa);
  return { wa, ph, s };
}

async function build(stage, opts = {}) {
  BOX = opts.wide ? WIDE : PORTRAIT;
  P0 = PERSONAS[opts.quem] || PERSONAS.jornalista;
  canvas = document.createElement("canvas");
  canvas.width = Math.round(BOX.w * BOX.pr); canvas.height = Math.round(BOX.h * BOX.pr);
  canvas.style.cssText = `position:absolute;left:${BOX.left}px;top:${BOX.top}px;width:${BOX.w}px;height:${BOX.h}px;z-index:${BOX.wide ? 7 : 5};pointer-events:none;will-change:transform`;
  canvas.className = "guru3d presenter3d";
  stage.appendChild(canvas);
  R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(canvas.width, canvas.height, false);
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  scene = new THREE.Scene(); scene.environment = envMap(); scene.environmentIntensity = 0.6;
  const vh = BOX.h / BOX.ppu, fov = 22, dist = (vh / 2) / Math.tan(fov * D2R / 2);
  cam = new THREE.PerspectiveCamera(fov, BOX.w / BOX.h, 0.05, 20);
  const cy = BOX.ty - vh / 2, cxw = (BOX.w / 2 - BOX.cx) / BOX.ppu;
  cam.position.set(cxw, cy, dist); cam.lookAt(cxw, cy, 0);
  scene.add(new THREE.HemisphereLight(0xfff6ee, 0x5a4b44, 0.9));
  const key = new THREE.DirectionalLight(0xfff0e2, 2.2); key.position.set(-1.4, 2.2, 3.0); scene.add(key);
  const fill = new THREE.DirectionalLight(0xc8dcff, 0.8); fill.position.set(2.4, 0.5, 2.2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd9a0, 2.2); rim.position.set(1.8, 2.2, -2.4); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xa8c8ff, 1.2); rim2.position.set(-2.2, 1.6, -2.0); scene.add(rim2);
  scene.add(montar(P0));
  ready = true; pose({ t: 0 }); R.render(scene, cam);
  return true;
}

window.__presenter3d = {
  PERSONAS,
  mount(stage, opts) {
    if (pending) return pending;
    pending = Promise.race([build(stage, opts), new Promise((r) => setTimeout(() => r(false), 20000))]).catch((e) => { console.warn("Apresentadora 3D indisponível:", e.message); canvas?.remove(); return false; });
    return pending;
  },
  unmount() { canvas?.remove(); },
  box() { return BOX; },
  update(o) {
    if (!ready) return;
    if (BOX.wide) o = { ...o, ox: (o.x ?? BOX.cx) - BOX.cx };
    const p = pose(o);
    if (BOX.wide) {
      canvas.style.transformOrigin = "50% 96%";
      canvas.style.transform = `translateX(${((o.x ?? BOX.cx) - BOX.cx).toFixed(1)}px)${o.scale ? ` scale(${o.scale})` : ""}`;
      root.rotation.y = (o.yaw || 0) * D2R + Math.sin(p.s * 0.9) * 0.04 * (1 - p.wa);
      root.position.y = p.wa * Math.abs(Math.sin(p.ph)) * 0.01;
    } else {
      const ent = clamp(o.t / 650), eo = 1 - Math.pow(1 - ent, 3);
      canvas.style.transform = `translateY(${((1 - eo) * 420).toFixed(1)}px)`;
      root.rotation.y = Math.sin(p.s * 0.6) * 0.06 + 0.08;
    }
    R.render(scene, cam);
  },
};
