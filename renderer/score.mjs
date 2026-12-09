/*
 * TRILHA DE CINEMA ADAPTATIVA — composta na hora, para CADA vídeo, seguindo a história (sem direitos autorais).
 * Camadas: cordas (pad em tom menor), baixo pulsante, tambores graves ("taiko"), risers antes das viradas,
 * impactos ("braam" + sub) nas revelações, acorde final com cauda. A intensidade sobe no gancho, nas viradas e no fim,
 * e fica baixa nas explicações (a voz ainda comprime a música por sidechain no FFmpeg).
 * Base: música alta e contínua compete com a fala (detalhe sedutor) — por isso ela "respira" com a narração.
 *   composeScore({ job, timeline, meta, out }) → caminho do .wav (48 kHz, estéreo, 16 bits)
 */
import { writeFileSync } from "node:fs";

const SR = 48000;
const TAU = Math.PI * 2;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
// progressões menores épicas (graus em semitons a partir da tônica) — escolhida pelo id do vídeo
const PROGS = [[[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]], [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -1, 2]]];
const TONICAS = [50, 52, 53, 55, 57]; // ré, mi, fá, sol, lá (oitava 3)

function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }

/** Linha do tempo musical a partir do roteiro: gancho, viradas (capítulos/cenas de foco), revelações e fim. */
function plano(job, timeline, meta) {
  const sc = timeline.scenes || [], js = job.scenes || [], total = timeline.total_ms / 1000;
  const ev = [];
  const FOCO = { grafico: 1, livro: 1, liquidez: 1, aovivo: 1, "mapa-tempo": 1, satelite: 1, previsao: 1, capitais: 1, "big-stat": 1, ranking: 1, processo: 0.6, quiz: 0.6, "comparison-cards": 0.6 };
  sc.forEach((s, i) => {
    const t = s.start_ms / 1000, j = js[i] || {};
    if (j.layout === "intro") { ev.push({ t, tipo: "intro", d: (s.end_ms - s.start_ms) / 1000 }); return; }
    if (i === 0) ev.push({ t, tipo: "abertura" });
    else if (j.capitulo) ev.push({ t, tipo: "capitulo" });
    else if (FOCO[j.layout] === 1) ev.push({ t, tipo: "revelacao" });
    else if (i % 3 === 0) ev.push({ t, tipo: "virada" });
  });
  for (const c of (meta && meta.chapters) || []) if (!ev.some((e) => Math.abs(e.t - c.t / 1000) < 1)) ev.push({ t: c.t / 1000, tipo: "capitulo" });
  ev.push({ t: Math.max(0, total - 3.2), tipo: "final" });
  ev.sort((a, b) => a.t - b.t);
  // curva de intensidade (0..1): alta no gancho, baixa nas explicações, sobe nas viradas e no fim
  const nivel = (t) => {
    let v = 0.32;
    if (t < 6) v = 0.85 - (t / 6) * 0.45;
    for (const e of ev) {
      const d = t - e.t;
      if (e.tipo === "intro") { if (t >= e.t - 0.8 && t < e.t + e.d) v = Math.max(v, t < e.t ? 0.6 : 1); continue; }
      const pico = e.tipo === "capitulo" ? 0.85 : e.tipo === "revelacao" ? 0.7 : e.tipo === "virada" ? 0.5 : e.tipo === "final" ? 1 : 0;
      if (d > -1.4 && d < 0) v = Math.max(v, pico * (1 + d / 1.4) + 0.3 * (-d / 1.4) * 0); // sobe antes
      if (d >= 0 && d < 3) v = Math.max(v, pico * (1 - d / 3) + 0.32 * (d / 3));
    }
    if (t > total - 3.2) v = 1;
    return Math.min(1, v);
  };
  return { ev, nivel, total };
}

export function composeScore({ job, timeline, meta = null, out }) {
  const P = plano(job, timeline, meta), total = P.total + 2.2; // + cauda final
  const N = Math.ceil(total * SR);
  const L = new Float32Array(N), R = new Float32Array(N);
  const r = rng(hash(job.id || job.title || "x"));
  const prog = PROGS[hash(job.id || "") % PROGS.length], ton = TONICAS[hash((job.id || "") + "t") % TONICAS.length];
  const bpm = 84 + Math.floor(r() * 14), beat = 60 / bpm, barra = beat * 4, acordeDur = barra * 2;
  const acordeEm = (t) => prog[Math.floor(t / acordeDur) % prog.length];
  // tabela de seno (rápida)
  const TB = 4096, SIN = new Float32Array(TB + 1); for (let i = 0; i <= TB; i++) SIN[i] = Math.sin((i / TB) * TAU);
  const sn = (ph) => { const x = (ph - Math.floor(ph)) * TB, i = x | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (x - i); };
  const nivelArr = new Float32Array(Math.ceil(total * 100) + 2); for (let k = 0; k < nivelArr.length; k++) nivelArr[k] = P.nivel(k / 100);
  const nv = (t) => nivelArr[Math.min(nivelArr.length - 1, (t * 100) | 0)];

  // 1) CORDAS (ensemble): cada nota = 3 serras desafinadas (chorus) com vibrato lento, passando por um filtro passa-baixa
  //    que ABRE com a intensidade (mais brilho nas viradas). Troca de acorde com crossfade (sem estalo).
  const saw = (x) => 2 * (x - Math.floor(x + 0.5));
  const DET = [-0.0045, 0, 0.0052], PAN = [-0.55, -0.18, 0.2, 0.55];
  const fasesC = [new Float64Array(12), new Float64Array(12)];
  let lpL = 0, lpR = 0, lp2L = 0, lp2R = 0;
  const XF = 1.1;
  for (let i = 0; i < N; i++) {
    const t = i / SR, k = Math.floor(t / acordeDur), tAc = t - k * acordeDur;
    const w = Math.min(1, tAc / XF), wS = w * w * (3 - 2 * w); // smoothstep
    const n = nv(t), cauda = t > P.total ? Math.max(0, 1 - (t - P.total) / 2.2) : 1;
    const vib = 1 + 0.0025 * Math.sin(TAU * 5.2 * t);
    let sl = 0, sr = 0;
    for (const [slot, peso] of [[k % 2, wS], [(k + 1) % 2, 1 - wS]]) {
      if (peso < 0.002 || (slot !== k % 2 && k === 0)) continue;
      const ac = prog[(slot === k % 2 ? k : k - 1) % prog.length];
      const notas = [ac[0], ac[1], ac[2], ac[0] + 12];
      const F = fasesC[slot];
      for (let q = 0; q < 4; q++) {
        const f = midi(ton + notas[q]) * vib;
        let v = 0;
        for (let d = 0; d < 3; d++) { const j = q * 3 + d; F[j] += (f * (1 + DET[d])) / SR; v += saw(F[j]); }
        v *= peso / 3;
        sl += v * (1 - PAN[q]); sr += v * (1 + PAN[q]);
      }
    }
    // filtro: corte de ~700 Hz (calmo) a ~3,2 kHz (épico), 2 polos
    const fc = 700 + 2500 * n, al = 1 - Math.exp((-TAU * fc) / SR);
    lpL += (sl - lpL) * al; lp2L += (lpL - lp2L) * al; lpR += (sr - lpR) * al; lp2R += (lpR - lp2R) * al;
    const amp = 0.11 * (0.4 + 0.8 * n) * cauda;
    L[i] += lp2L * amp; R[i] += lp2R * amp;
  }
  // 1b) CORAL/“ahh” uma oitava acima, só nos momentos fortes (senos suaves, dão a sensação de trilha de filme)
  const fv = new Float64Array(3);
  for (let i = 0; i < N; i++) {
    const t = i / SR, n = nv(t); if (n < 0.55 || t > P.total) continue;
    const ac = acordeEm(t), g = ((n - 0.55) / 0.45) * 0.05;
    for (let q = 0; q < 3; q++) { fv[q] += (midi(ton + 12 + ac[q]) * (1 + 0.004 * Math.sin(TAU * 4.6 * t + q))) / SR; const v = (sn(fv[q]) + 0.25 * sn(fv[q] * 2)) * g; L[i] += v * (q === 0 ? 1.3 : 0.7); R[i] += v * (q === 2 ? 1.3 : 0.7); }
  }
  // 2) BAIXO pulsante (colcheias) que só aparece com intensidade
  let fb = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR; if (t > P.total) break;
    const n = nv(t); if (n < 0.42) continue;
    const ac = acordeEm(t), f = midi(ton - 12 + ac[0]);
    const pos = (t % (beat / 2)) / (beat / 2), env = Math.exp(-pos * 5);
    fb += f / SR; const s = (sn(fb) + 0.3 * sn(fb * 2)) * env * 0.09 * (n - 0.42) / 0.58;
    L[i] += s; R[i] += s;
  }
  // utilitários de eventos pontuais
  const add = (t0, dur, fn, pan = 0) => { const a = Math.max(0, Math.floor(t0 * SR)), b = Math.min(N, Math.floor((t0 + dur) * SR)); for (let i = a; i < b; i++) { const s = fn((i - a) / SR); L[i] += s * (1 - pan); R[i] += s * (1 + pan); } };
  const ruido = () => r() * 2 - 1;
  const taiko = (t0, g = 1) => { let ph = 0; add(t0, 1.2, (u) => { const f = 62 * Math.exp(-u * 3) + 38; ph += f / SR; return (sn(ph) * Math.exp(-u * 4.5) + ruido() * Math.exp(-u * 40) * 0.25) * 0.42 * g; }); };
  const braam = (t0, g = 1, grau = 0) => { const f = midi(ton - 12 + grau); let p1 = 0, p2 = 0, p3 = 0; add(t0, 3.2, (u) => { p1 += f / SR; p2 += (f * 1.005) / SR; p3 += (f * 1.5) / SR; const saw = (x) => 2 * (x - Math.floor(x + 0.5)); const env = Math.min(1, u / 0.04) * Math.exp(-u * 1.1); return (saw(p1) * 0.5 + saw(p2) * 0.45 + sn(p3) * 0.3) * env * 0.16 * g; }); taiko(t0, 1.1 * g); };
  const riser = (tFim, dur = 1.4, g = 1) => { let ph = 0; let lp = 0; add(tFim - dur, dur, (u) => { const k = u / dur; ph += (200 + 1400 * k * k) / SR; lp += (ruido() - lp) * (0.02 + 0.5 * k); return (lp * 0.5 + sn(ph) * 0.12) * k * k * 0.3 * g; }); };
  const sino = (t0, g = 1, grau = 0) => { const f = midi(ton + 24 + grau); let p = 0; add(t0, 2.4, (u) => { p += f / SR; return (sn(p) + 0.4 * sn(p * 2.76)) * Math.exp(-u * 2.2) * 0.07 * g; }, 0.3); };

  // 3) EVENTOS DA HISTÓRIA
  for (const e of P.ev) {
    if (e.tipo === "abertura") { braam(e.t + 0.05, 1, 0); for (let k = 1; k < 4; k++) taiko(e.t + k * beat * 2, 0.6); }
    else if (e.tipo === "capitulo") { riser(e.t, 1.6, 1); braam(e.t, 0.85, acordeEm(e.t)[0]); sino(e.t + 0.1, 1, acordeEm(e.t)[1]); }
    else if (e.tipo === "revelacao") { riser(e.t + 0.3, 1.1, 0.7); taiko(e.t + 0.3, 0.9); sino(e.t + 0.3, 0.8, acordeEm(e.t)[2]); }
    else if (e.tipo === "virada") { taiko(e.t, 0.5); }
    else if (e.tipo === "intro") { // vinheta: riser até o medalhão, impacto, sino no brilho do ouro, tambores e impacto de saída
      const k = Math.min(1, e.d / 4.2), at = (x) => e.t + x * k;
      riser(at(0.65), Math.max(0.6, 0.9 * k + 0.3), 1.1); braam(at(0.65), 1.25, 0); sino(at(0.66), 1.3, 7);
      sino(at(1.85), 1.1, 12); taiko(at(1.05), 0.8); taiko(at(1.35), 0.6);
      if (k > 0.6) for (let q = 0; q < 4; q++) taiko(at(2.6) + q * beat / 2, 0.45 + q * 0.12);
      riser(e.t + e.d, Math.max(0.5, 0.8 * k), 0.9); taiko(e.t + e.d, 1);
    }
    else if (e.tipo === "final") { riser(e.t + 0.6, 1.8, 1); braam(e.t + 0.6, 1.2, 0); sino(e.t + 0.7, 1.2, 7); for (let k = 0; k < 3; k++) taiko(e.t + 0.6 + k * beat, 0.7 - k * 0.15); }
  }
  // 4) tambores de marcha nas partes intensas (a cada 2 tempos)
  for (let t = 0; t < P.total - 3; t += beat * 2) if (nv(t) > 0.62) taiko(t, 0.35 * nv(t));

  // 5) reverberação simples (Schroeder: 4 combs + 2 allpass) para "sala de cinema"
  const rev = (X) => {
    const out = new Float32Array(N), combs = [1557, 1617, 1491, 1422].map((d) => ({ b: new Float32Array(Math.round(d * SR / 44100)), i: 0, f: 0 })), aps = [225, 556].map((d) => ({ b: new Float32Array(Math.round(d * SR / 44100)), i: 0 }));
    for (let n = 0; n < N; n++) {
      let s = 0; const x = X[n] * 0.18;
      for (const c of combs) { const y = c.b[c.i]; c.f = y * 0.75 + c.f * 0.25; c.b[c.i] = x + c.f * 0.8; c.i = (c.i + 1) % c.b.length; s += y; }
      for (const a of aps) { const bi = a.b[a.i]; const y = -s + bi; a.b[a.i] = s + bi * 0.5; a.i = (a.i + 1) % a.b.length; s = y; }
      out[n] = s;
    }
    return out;
  };
  const rL = rev(L), rR = rev(R);
  // mistura + normalização com folga (o FFmpeg ainda aplica volume, ducking e limitador)
  let pk = 1e-6; for (let i = 0; i < N; i++) { L[i] += rL[i] * 0.55; R[i] += rR[i] * 0.55; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  // saturação suave ("cola" de mixagem): achata os picos dos impactos e deixa o colchão mais presente
  const g = 1 / pk, K = 1.8, TK = Math.tanh(K);
  for (let i = 0; i < N; i++) { L[i] = (Math.tanh(L[i] * g * K) / TK) * 0.89; R[i] = (Math.tanh(R[i] * g * K) / TK) * 0.89; }
  const buf = Buffer.alloc(44 + N * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  writeFileSync(out, buf);
  return { out, bpm, eventos: P.ev.length };
}
