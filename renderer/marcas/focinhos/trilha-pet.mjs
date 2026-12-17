/*
 * TRILHA DO PET SHOP (marca Focinhos Amados) — alegre e leve, composta na hora para cada vídeo (sem direitos autorais).
 * Nada de "épico": marimba em tom maior (I–vi–IV–V), baixo de pizzicato, palminhas e chocalho bem baixinhos,
 * e um "sininho" no fim (cartão final). A voz ainda abaixa a música sozinha (sidechain no FFmpeg).
 *   compoePet({ job, timeline, out }) → caminho do .wav (48 kHz, estéreo, 16 bits)
 * Mesmo job = mesma trilha (semente = id do job).
 */
import { writeFileSync } from "node:fs";

const SR = 48000;
const TAU = Math.PI * 2;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }

// progressões alegres (graus a partir da tônica): I–vi–IV–V, I–IV–vi–V, I–V–vi–IV
const PROGS = [[[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]]];
const TONICAS = [60, 62, 65, 67]; // dó, ré, fá, sol

export function compoePet({ job, timeline, out }) {
  const total = timeline.total_ms / 1000 + 1.8;
  const N = Math.ceil(total * SR);
  const L = new Float32Array(N), R = new Float32Array(N);
  const r = rng(hash(job.id || job.title || "pet"));
  const prog = PROGS[hash((job.id || "") + "p") % PROGS.length], ton = TONICAS[hash((job.id || "") + "t") % TONICAS.length];
  const bpm = 100 + Math.floor(r() * 12), beat = 60 / bpm, bar = beat * 4;
  const fim = timeline.total_ms / 1000;

  // nota de marimba: seno com 4º harmônico que some rápido (som de madeira), ataque curtinho
  const marimba = (t0, hz, vol, pan = 0) => {
    const n0 = Math.floor(t0 * SR), dur = Math.floor(0.9 * SR);
    for (let i = 0; i < dur && n0 + i < N; i++) {
      const t = i / SR, a = Math.min(1, t / 0.003);
      const v = vol * a * (Math.sin(TAU * hz * t) * Math.exp(-5.5 * t) + 0.35 * Math.sin(TAU * hz * 4 * t) * Math.exp(-22 * t));
      L[n0 + i] += v * (1 - pan * 0.5); R[n0 + i] += v * (1 + pan * 0.5);
    }
  };
  const pizz = (t0, hz, vol) => {
    const n0 = Math.floor(t0 * SR), dur = Math.floor(0.5 * SR);
    for (let i = 0; i < dur && n0 + i < N; i++) {
      const t = i / SR, v = vol * Math.min(1, t / 0.004) * (Math.sin(TAU * hz * t) + 0.3 * Math.sin(TAU * 2 * hz * t)) * Math.exp(-7 * t);
      L[n0 + i] += v; R[n0 + i] += v;
    }
  };
  const noise = rng(hash((job.id || "") + "n"));
  const shaker = (t0, vol) => {
    const n0 = Math.floor(t0 * SR), dur = Math.floor(0.06 * SR);
    let prev = 0;
    for (let i = 0; i < dur && n0 + i < N; i++) {
      const w = noise() * 2 - 1, hp = w - prev; prev = w; // passa-alta simples: chiado fininho
      const v = vol * hp * Math.exp(-60 * (i / SR));
      L[n0 + i] += v * 0.8; R[n0 + i] += v;
    }
  };
  const clap = (t0, vol) => { for (const d of [0, 0.011, 0.022]) shaker(t0 + d, vol * (d ? 0.6 : 1)); };
  const sino = (t0, hz, vol) => {
    const n0 = Math.floor(t0 * SR), dur = Math.floor(2.2 * SR);
    for (let i = 0; i < dur && n0 + i < N; i++) {
      const t = i / SR, v = vol * Math.min(1, t / 0.002) * (Math.sin(TAU * hz * t) + 0.5 * Math.sin(TAU * hz * 2.76 * t) * Math.exp(-3 * t)) * Math.exp(-2.2 * t);
      L[n0 + i] += v; R[n0 + i] += v;
    }
  };

  // padrão do arpejo (colcheias) e uma melodia simples que muda a cada 2 compassos
  const ARP = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 1, 0, 2, 1, 0], [0, 2, 1, 0, 2, 1, 2, 1]][hash(job.id || "a") % 3];
  for (let b = 0; b * bar < total - 0.5; b++) {
    const ch = prog[b % prog.length], t0 = b * bar;
    const perto = t0 > fim - 0.2; // depois do fim, só a cauda
    if (perto) break;
    ARP.forEach((k, j) => marimba(t0 + j * beat / 2, midi(ton + ch[k % ch.length]), 0.085 + (j === 0 ? 0.03 : 0), j % 2 ? 0.4 : -0.4));
    // baixo: tônica no 1 e quinta no 3
    pizz(t0, midi(ton + ch[0] - 24), 0.22);
    pizz(t0 + 2 * beat, midi(ton + ch[2 % ch.length] - 24), 0.16);
    // palminhas no 2 e 4, chocalho nas semicolcheias fracas
    clap(t0 + beat, 0.05); clap(t0 + 3 * beat, 0.05);
    for (let j = 0; j < 8; j++) shaker(t0 + j * beat / 2 + beat / 4, 0.02 + 0.01 * (j % 2));
    // melodia: 3 notas por compasso, oitava acima, só em compassos pares (respira)
    if (b % 2 === 0) [0, 1.5, 3].forEach((q, j) => marimba(t0 + q * beat, midi(ton + 12 + ch[(j + b) % ch.length]), 0.06, 0.1));
  }
  // final: acorde da tônica + sininho (o cartão final "brilha")
  sino(fim - 2.6, midi(ton + 24), 0.09); sino(fim - 2.45, midi(ton + 28), 0.07); sino(fim - 2.3, midi(ton + 31), 0.07);
  [0, 4, 7, 12].forEach((s, j) => marimba(fim - 0.05 + j * 0.06, midi(ton + s), 0.09));

  // fade de entrada/saída e normalização suave
  const fi = Math.floor(0.25 * SR), fo = Math.floor(1.4 * SR);
  let pk = 0;
  for (let i = 0; i < N; i++) {
    const g = Math.min(1, i / fi, (N - i) / fo);
    L[i] *= g; R[i] *= g; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  }
  const k = pk > 0 ? 0.8 / pk : 1;
  const buf = Buffer.alloc(44 + N * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * k * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * k * 32767))), 46 + i * 4);
  }
  writeFileSync(out, buf);
  return { out, bpm };
}
