// Trilha ORIGINAL composta por código (FFmpeg aevalsrc): sem direitos autorais, sem rede.
// Estilo "épico cinematográfico": pad de acordes, baixo pulsante, ostinato de cordas e tambores tipo taiko.
// A duração é múltipla exata do compasso → o loop (-stream_loop) é imperceptível.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

// Cada clima: tom, progressão (graus em semitons a partir da tônica, tríades), andamento e bateria.
export const STYLES = {
  crypto: { root: 57, bpm: 88, prog: [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]], drums: 1, arp: 1, bright: 1.0 }, // Lá menor épico: Am F C G
  tech:   { root: 50, bpm: 100, prog: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]], drums: 0.6, arp: 1, bright: 0.9 },
  data:   { root: 52, bpm: 110, prog: [[0, 3, 7], [1, 5, 8], [-4, 0, 3], [-2, 2, 5]], drums: 0.8, arp: 1, bright: 0.8 },
  impact: { root: 55, bpm: 120, prog: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]], drums: 1, arp: 1, bright: 1.1 },
  guru:   { root: 50, bpm: 92, prog: [[0, 3, 7], [0, 3, 7], [-2, 2, 5], [1, 5, 8]], drums: 0.7, arp: 1.1, bright: 1.05 }, // Ré frígio: clima oriental
  dream:  { root: 60, bpm: 76, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], drums: 0.25, arp: 1.2, bright: 1.25 }, // Cmaj7 Am7 Fmaj7 G
  luxury: { root: 53, bpm: 72, prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], drums: 0, arp: 0.6, bright: 0.7 },
};

const f = (x) => x.toFixed(4);

function expression(st) {
  const beat = 60 / st.bpm, bar = beat * 4, L = bar * st.prog.length;
  const x = `mod(t,${f(bar)})`;                         // tempo dentro do compasso
  const env = `min(1,${x}/0.12)*min(1,(${f(bar)}-${x})/0.25)`; // fade por acorde (sem clique)
  const pad = [], bass = [], arp = [];
  st.prog.forEach((ch, i) => {
    const gate = `between(mod(t,${f(L)}),${f(i * bar)},${f((i + 1) * bar - 1e-4)})`;
    // pad: notas do acorde em duas oitavas, levemente desafinadas (coro)
    const tones = ch.flatMap((s) => [NOTE(st.root + s), NOTE(st.root + s) * 1.003, NOTE(st.root + s + 12) * 0.997]);
    pad.push(`${gate}*(${tones.map((hz) => `sin(${f(2 * Math.PI * hz)}*t)`).join("+")})`);
    // baixo: tônica do acorde 2 oitavas abaixo, pulsando em colcheias
    const bhz = NOTE(st.root + ch[0] - 24);
    bass.push(`${gate}*(sin(${f(2 * Math.PI * bhz)}*t)+0.35*sin(${f(4 * Math.PI * bhz)}*t))`);
    // ostinato: arpejo em semicolcheias uma oitava acima
    const seq = [0, 1, 2, 1].map((k) => NOTE(st.root + ch[k % ch.length] + 12));
    const s16 = beat / 4;
    const idx = `mod(floor(t/${f(s16)}),4)`;
    arp.push(`${gate}*(${seq.map((hz, k) => `eq(${idx},${k})*sin(${f(2 * Math.PI * hz)}*t)`).join("+")})`);
  });
  const s8 = beat / 2, s16 = beat / 4;
  const bassEnv = `pow(1-mod(t,${f(s8)})/${f(s8)},1.6)`;
  const arpEnv = `exp(-14*mod(t,${f(s16)}))`;
  // taiko: tempos 1 e 3 fortes + "pickup" no fim do compasso
  const kick = (tt) => `sin(2*PI*(46*${tt}+70*(1-exp(-18*${tt}))))*exp(-7*${tt})`;
  const tb = `mod(t,${f(bar / 2)})`;
  const pick = `mod(t-${f(bar - s8)},${f(bar)})`;
  const drums = st.drums
    ? `${st.drums}*(0.9*${kick(tb)}+0.45*lt(${pick},${f(s8)})*${kick(pick)})`
    : "0";
  const swell = `(0.75+0.25*sin(2*PI*t/${f(L)}))`; // respiração ao longo da progressão
  return {
    L,
    expr: `0.055*${swell}*(${pad.join("+")})*${env}` +
      `+0.30*(${bass.join("+")})*${bassEnv}` +
      `+${f(0.09 * st.arp)}*(${arp.join("+")})*${arpEnv}` +
      `+0.55*${drums}`,
  };
}

/** Gera a trilha do clima em `out` (wav). Retorna o caminho ou null se falhar. */
export function synthMusic(mood, out, loops = 4) {
  const st = STYLES[mood] || STYLES.crypto;
  if (existsSync(out)) return out;
  mkdirSync(dirname(out), { recursive: true });
  const { L, expr } = expression(st);
  const d = (L * loops).toFixed(4);
  const lp = Math.round(3200 * st.bright);
  const args = [
    "-y", "-v", "error",
    "-f", "lavfi", "-i", `aevalsrc=exprs='${expr}':s=48000:d=${d}`,
    "-af", [
      `lowpass=f=${lp}`, "highpass=f=32",
      "aecho=0.8:0.55:90|180|330:0.32|0.22|0.14", // sala grande
      "aformat=channel_layouts=stereo", "stereotools=slev=1.4",
      "loudnorm=I=-18:TP=-2:LRA=11", "aresample=48000",
    ].join(","),
    "-t", d, "-c:a", "pcm_s16le", out,
  ];
  const p = spawnSync("ffmpeg", args, { stdio: "inherit" });
  return p.status === 0 && existsSync(out) ? out : null;
}

// CLI: node renderer/music-synth.mjs crypto saida.wav
if (process.argv[1] && process.argv[1].endsWith("music-synth.mjs")) {
  const [mood = "crypto", out = `${mood}-synth.wav`] = process.argv.slice(2);
  console.log(synthMusic(mood, out) ? `ok ${out}` : "falhou");
}
