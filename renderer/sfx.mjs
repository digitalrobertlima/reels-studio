// Efeitos sonoros épicos/de impacto, SINTETIZADOS pelo FFmpeg (sem baixar nada, sem direitos autorais,
// sem rede). Cada som é gerado uma vez por render e posicionado nas cenas pela timeline.
import { spawnSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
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
  // clique curto (itens de lista)
  tick: {
    inputs: [`aevalsrc=0.8*sin(2*PI*1800*t)*exp(-60*t):d=0.12:s=${SR}`],
    filter: "[0]aformat=channel_layouts=stereo",
    dur: 0.12,
  },
};

// volume por som em cada nível
const LEVELS = {
  epic: { boom: 0.7, whoosh: 0.5, riser: 0.45, tick: 0.35 },
  soft: { boom: 0.35, whoosh: 0.28, riser: 0.0, tick: 0.2 },
};

export function sfxLevel(v) {
  return v === "none" || v === false ? "none" : v === "soft" ? "soft" : "epic";
}

/** Gera os 4 sons em dir. Retorna { nome: caminho }. */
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
export function planSfx(job, timeline, level = "epic") {
  if (level === "none") return [];
  const L = LEVELS[level];
  const ev = [];
  const add = (name, at, mult = 1) => {
    if (!L[name] || at < 0) return;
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
      case "comparison-cards": add("boom", start + 120, 0.6); add("tick", start + 520, 0.9); break;
      case "step-list": {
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
      case "timeline": case "ranking": {
        const n = Math.min((s.items || []).length, 5);
        for (let k = 0; k < n; k++) add("tick", start + 300 + (k * dur * 0.8) / Math.max(n, 1));
        break;
      }
      case "quiz": add("riser", start + dur * 0.72 - 900, 0.6); add("boom", start + dur * 0.72, 0.7); break;
      case "citacao": add("boom", start + 60, 0.45); break;
      case "svg-diagram": {
        const n = Math.min((s.nodes || []).length, 5);
        for (let k = 0; k < n; k++) add("tick", start + 500 + (k * dur * 0.55) / Math.max(n, 1));
        add("boom", start + 120, 0.5);
        break;
      }
    }
  });
  return ev.sort((a, b) => a.at_ms - b.at_ms);
}

/** Mixa os eventos numa única faixa estéreo com a duração total do vídeo. Retorna caminho ou null. */
export function mixSfx(events, lib, totalS, out) {
  if (!events.length) return null;
  const args = ["-y", "-v", "error", "-f", "lavfi", "-t", totalS.toFixed(3), "-i", `anullsrc=r=${SR}:cl=stereo`];
  const parts = [];
  events.forEach((e, i) => {
    args.push("-i", lib[e.name]);
    const a = Math.max(0, e.at_ms);
    parts.push(`[${i + 1}:a]volume=${e.vol},adelay=${a}|${a}[e${i}]`);
  });
  const ins = ["[0:a]", ...events.map((_, i) => `[e${i}]`)].join("");
  const fc = parts.join(";") + `;${ins}amix=inputs=${events.length + 1}:duration=first:normalize=0,alimiter=limit=0.95[sfx]`;
  args.push("-filter_complex", fc, "-map", "[sfx]", "-t", totalS.toFixed(3), "-ar", String(SR), "-c:a", "pcm_s16le", out);
  const p = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (p.status !== 0) throw new Error("falha ao mixar efeitos sonoros");
  return out;
}
