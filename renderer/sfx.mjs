// Efeitos sonoros épicos/de impacto, SINTETIZADOS pelo FFmpeg (sem baixar nada, sem direitos autorais,
// sem rede). Cada som é gerado uma vez por render e posicionado nas cenas pela timeline.
import { spawnSync } from "node:child_process";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SR = 48000;

// nome → [entradas lavfi..., filtro]. Todos saem estéreo 48 kHz.
const RECIPES = {
  // impacto grave com cauda (título, números, viradas)
  boom: {
    inputs: [
      `aevalsrc=0.9*sin(2*PI*(38*t+14*(1-exp(-9*t))))*exp(-2.6*t)+0.5*sin(2*PI*(90*t+30*(1-exp(-12*t))))*exp(-6*t):d=1.8:s=${SR}`,
      `anoisesrc=d=1.8:c=pink:r=${SR}:a=0.9`,
    ],
    filter: "[1]lowpass=f=2500,volume='exp(-22*t)':eval=frame[n];[0][n]amix=inputs=2:normalize=0,aecho=0.7:0.5:70|140:0.35|0.2,alimiter=limit=0.95,aformat=channel_layouts=stereo",
    dur: 1.8,
  },
  // varrida de transição entre cenas
  whoosh: {
    inputs: [`anoisesrc=d=0.9:c=white:r=${SR}:a=0.8`],
    filter: "[0]highpass=f=400,lowpass=f=7000,volume='sin(PI*min(t/0.9,1))^2':eval=frame,aformat=channel_layouts=stereo,stereotools=mlev=1:slev=1.6",
    dur: 0.9,
  },
  // subida de tensão (antes de revelar algo)
  riser: {
    inputs: [`anoisesrc=d=1.4:c=white:r=${SR}:a=0.7`, `aevalsrc=0.3*sin(2*PI*(200*t+250*t*t)):d=1.4:s=${SR}`],
    filter: "[0]highpass=f=1200,volume='(t/1.4)^2.2':eval=frame[a];[1]volume='(t/1.4)^1.5':eval=frame[b];[a][b]amix=inputs=2:normalize=0,afade=t=out:st=1.3:d=0.1,aformat=channel_layouts=stereo",
    dur: 1.4,
  },
  // passo (pé no chão do estúdio): baque grave curto + raspado leve
  step: {
    inputs: [`aevalsrc=0.9*sin(2*PI*(62*t+18*(1-exp(-40*t))))*exp(-34*t):d=0.22:s=${SR}`, `anoisesrc=d=0.22:c=brown:r=${SR}:a=0.8`],
    filter: "[1]lowpass=f=1100,volume='exp(-28*t)':eval=frame[n];[0][n]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo",
    dur: 0.22,
  },
  // "pop" de elemento aparecendo
  pop: {
    inputs: [`aevalsrc=0.7*sin(2*PI*(520*t-900*t*t))*exp(-26*t):d=0.16:s=${SR}`],
    filter: "[0]aformat=channel_layouts=stereo",
    dur: 0.16,
  },
  // sino suave de capítulo
  chime: {
    inputs: [`aevalsrc=0.42*sin(2*PI*880*t)*exp(-2.6*t)+0.26*sin(2*PI*1320*t)*exp(-3.4*t)+0.14*sin(2*PI*1760*t)*exp(-5*t)+0.12*sin(2*PI*660*t)*exp(-2*t):d=1.6:s=${SR}`],
    filter: "[0]aecho=0.6:0.4:90|160:0.25|0.15,aformat=channel_layouts=stereo",
    dur: 1.6,
  },
  // acerto / "certo"
  ding: {
    inputs: [`aevalsrc=0.5*sin(2*PI*1046.5*t)*exp(-5*t)+0.35*sin(2*PI*1568*t)*exp(-6*t)*gt(t\\,0.07):d=0.8:s=${SR}`],
    filter: "[0]aformat=channel_layouts=stereo",
    dur: 0.8,
  },
  // baque seco (riscar, rachar, cair)
  thud: {
    inputs: [`aevalsrc=0.9*sin(2*PI*(55*t+20*(1-exp(-20*t))))*exp(-9*t):d=0.5:s=${SR}`, `anoisesrc=d=0.5:c=pink:r=${SR}:a=0.7`],
    filter: "[1]lowpass=f=900,volume='exp(-18*t)':eval=frame[n];[0][n]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo",
    dur: 0.5,
  },
  // moedas (tilintar metálico)
  coins: {
    inputs: [`aevalsrc=0.35*sin(2*PI*3100*t)*exp(-14*t)+0.3*sin(2*PI*4200*(t-0.06))*exp(-16*(t-0.06))*gt(t\\,0.06)+0.25*sin(2*PI*3600*(t-0.13))*exp(-15*(t-0.13))*gt(t\\,0.13):d=0.6:s=${SR}`],
    filter: "[0]aformat=channel_layouts=stereo",
    dur: 0.6,
  },
  // varrida suave (telão deslizando)
  slide: {
    inputs: [`anoisesrc=d=1.2:c=pink:r=${SR}:a=0.8`],
    filter: "[0]highpass=f=200,lowpass=f=2600,volume='sin(PI*min(t/1.2,1))^2':eval=frame,aformat=channel_layouts=stereo,stereotools=mlev=1:slev=1.4",
    dur: 1.2,
  },
  // clique curto (itens de lista)
  tick: {
    inputs: [`aevalsrc=0.8*sin(2*PI*1800*t)*exp(-60*t):d=0.12:s=${SR}`],
    filter: "[0]aformat=channel_layouts=stereo",
    dur: 0.12,
  },
};

// volume por som em cada nível
const LEVELS = {
  epic: { boom: 0.7, whoosh: 0.5, riser: 0.45, tick: 0.35, step: 0.26, pop: 0.32, chime: 0.42, ding: 0.4, thud: 0.5, coins: 0.32, slide: 0.32 },
  pet: { boom: 0, whoosh: 0.14, riser: 0, tick: 0.16, step: 0, pop: 0.26, chime: 0.34, ding: 0.28, thud: 0, coins: 0, slide: 0.14 }, // marca Focinhos Amados
  soft: { boom: 0.35, whoosh: 0.28, riser: 0.0, tick: 0.2, step: 0.18, pop: 0.2, chime: 0.3, ding: 0.26, thud: 0.3, coins: 0.2, slide: 0.2 },
};

export function sfxLevel(v) {
  return v === "none" || v === false ? "none" : v === "soft" ? "soft" : "epic";
}

/** Gera a biblioteca de sons em dir (uma vez). Retorna { nome: caminho }. */
export function buildLibrary(dir) {
  mkdirSync(dir, { recursive: true });
  const lib = {};
  for (const [name, r] of Object.entries(RECIPES)) {
    const out = join(dir, `${name}.wav`);
    if (!existsSync(out)) {
      const args = ["-y", "-v", "error"];
      for (const i of r.inputs) args.push("-f", "lavfi", "-i", i);
      args.push("-filter_complex", r.filter, "-ar", String(SR), out);
      const p = spawnSync("ffmpeg", args, { stdio: "inherit" });
      if (p.status !== 0) throw new Error(`falha ao sintetizar o efeito ${name}`);
    }
    lib[name] = out;
  }
  return lib;
}

/**
 * Decide ONDE cada efeito entra, a partir do layout de cada cena e da timeline.
 * Retorna [{ name, at_ms, vol }] (at_ms = instante em que o som COMEÇA).
 */
export function planSfx(job, timeline, level = "epic", meta = null, { trilha = false } = {}) {
  if (level === "none") return [];
  const L = LEVELS[level];
  const ev = [];
  // com a trilha de cinema, ela mesma faz os risers, impactos e sinos de capítulo: os efeitos não dobram
  const COM_TRILHA = { riser: 0, chime: 0, boom: 0.5 };
  const add = (name, at, mult = 1) => {
    if (trilha && name in COM_TRILHA) mult *= COM_TRILHA[name];
    if (!L[name] || at < 0 || mult <= 0) return;
    ev.push({ name, at_ms: Math.round(at), vol: +(L[name] * mult).toFixed(3) });
  };
  job.scenes.forEach((s, i) => {
    const t = timeline.scenes[i];
    if (!t) return;
    const start = t.start_ms, dur = t.duration_ms;
    if (s.sfx === "none") return; // por cena
    // transição: varrida um pouco antes da entrada (não na 1ª cena, que não tem "antes")
    if (i > 0) add("whoosh", start - 160);
    switch (s.layout) {
      case "hook-title": add("boom", start + 40, i === 0 ? 1 : 0.8); break;
      case "big-stat": add("riser", start - 200, 0.9); add("boom", start + 1150); break;
      case "comparison-cards": add("boom", start + 120, 0.6); if (!Array.isArray(s.passos)) add("tick", start + 520, 0.9); break;
      case "step-list": {
        if (Array.isArray(s.passos)) break; // itens presos à palavra: o som vem com cada um (meta.cues)
        const n = Math.min((s.steps || []).length, 6);
        for (let k = 0; k < n; k++) add("tick", start + 450 + (k * dur * 0.6) / Math.max(n, 1));
        break;
      }
      case "ilustracao": {
        const at = start + Math.max(700, dur * (s.action_at ?? 0.25));
        const heavy = ["rachar", "cair", "quebrar", "decolar", "carimbar", "trancar", "abrir", "imprimir"].includes(s.action);
        add(heavy ? "boom" : "tick", at, heavy ? 0.65 : 1);
        if (s.prop2) add("whoosh", at + 450, 0.7);
        break;
      }
      case "cena": { // mini-história: voo, impacto e fecho (os momentos-chave das histórias ficam por volta destes pontos)
        if (Array.isArray(s.passos)) break; // história em passos: o som de cada ação vem no instante da palavra (meta.cues)
        add("whoosh", start + dur * 0.32, 0.6);
        add("boom", start + dur * 0.58, 0.45);
        add("ding", start + dur * 0.86, 0.8);
        break;
      }
      case "timeline": case "ranking": {
        if (Array.isArray(s.passos)) break;
        const n = Math.min((s.items || []).length, 5);
        for (let k = 0; k < n; k++) add("tick", start + 300 + (k * dur * 0.8) / Math.max(n, 1));
        break;
      }
      case "quiz": if (Array.isArray(s.passos)) break; add("riser", start + dur * 0.72 - 900, 0.6); add("boom", start + dur * 0.72, 0.7); break;
      case "citacao": add("boom", start + 60, 0.45); break;
      case "svg-diagram": {
        const n = Array.isArray(s.passos) ? 0 : Math.min((s.nodes || []).length, 5);
        for (let k = 0; k < n; k++) add("tick", start + 500 + (k * dur * 0.55) / Math.max(n, 1));
        add("boom", start + 120, 0.5);
        break;
      }
    }
  });
  // estúdio 16:9: passos do Guru, sino de capítulo, telão deslizando, ações do diagrama
  if (meta) {
    (meta.steps || []).forEach((t, k) => add("step", t - 20, 0.8 + 0.25 * ((k * 7) % 3) / 2));
    (meta.chapters || []).forEach((c) => { if (c.idx > 0) add("chime", c.t + 260); });
    (meta.screenMoves || []).forEach((t) => add("slide", t, 0.9));
    const FX = { certo: "ding", riscar: "thud", rachar: "thud", explodir: "boom", moedas: "coins", adicionar: "pop", mostrar: "pop", rotulo: "pop", titulo: "pop", numero: "pop", trocar: "whoosh", encher: "pop", esvaziar: "pop", calor: "riser" };
    (meta.cues || []).forEach((c) => { const n = FX[c.faz]; if (n) add(n, c.t - 30, n === "boom" ? 0.6 : n === "whoosh" ? 0.6 : 1); });
  }
  return ev.sort((a, b) => a.at_ms - b.at_ms);
}

/* WAV PCM 16 bits estéreo (gerados pelo próprio FFmpeg acima) → Float32 intercalado */
function readWav(path) {
  const b = readFileSync(path);
  let o = 12, data = null;
  while (o + 8 <= b.length) {
    const id = b.toString("ascii", o, o + 4), sz = b.readUInt32LE(o + 4);
    if (id === "data") { data = b.subarray(o + 8, o + 8 + sz); break; }
    o += 8 + sz + (sz & 1);
  }
  if (!data) throw new Error("wav sem dados: " + path);
  const n = data.length >> 1, f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = data.readInt16LE(i * 2) / 32768;
  return f;
}

/** Mixa os eventos numa única faixa estéreo (em memória, aguenta centenas de eventos). Retorna caminho ou null. */
export function mixSfx(events, lib, totalS, out) {
  if (!events.length) return null;
  const total = Math.ceil(totalS * SR) * 2, bus = new Float32Array(total), cache = {};
  for (const e of events) {
    const src = (cache[e.name] ||= readWav(lib[e.name]));
    const start = Math.max(0, Math.round((e.at_ms / 1000) * SR)) * 2;
    for (let i = 0; i < src.length && start + i < total; i++) bus[start + i] += src[i] * e.vol;
  }
  // limitador suave
  const pcm = Buffer.alloc(total * 2);
  for (let i = 0; i < total; i++) { const v = Math.tanh(bus[i] * 1.05) * 0.95; pcm.writeInt16LE(Math.round(v * 32767), i * 2); }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(out, Buffer.concat([h, pcm]));
  return out;
}
