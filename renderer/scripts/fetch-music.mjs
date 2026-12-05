#!/usr/bin/env node
// Baixa trilhas livres (CC0 / domínio público) do Openverse para renderer/assets/music/.
// - Sem chave de API. Só licenças que NÃO exigem atribuição: cc0 e pdm.
// - Nunca derruba o render: qualquer falha vira aviso e o vídeo sai sem música (ou com as que já existem).
// - Arquivos que você mesmo colocar na pasta contam como "já existentes" e nunca são apagados.
// Uso: node renderer/scripts/fetch-music.mjs [--per-mood 2] [--dir caminho]
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, createWriteStream } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DIR = arg("--dir", join(HERE, "..", "assets", "music"));
const PER_MOOD = Number(arg("--per-mood", 2));
const API = "https://api.openverse.org/v1/audio/";

// mood → termos de busca. O prefixo do arquivo é o mood; capture.js casa com o tema.
const MOODS = {
  tech: ["electronic ambient", "synth minimal", "technology background"],
  luxury: ["elegant piano", "classical calm", "jazz lounge"],
  data: ["dark electronic", "cyberpunk", "futuristic ambient"],
  impact: ["upbeat energetic", "cinematic drums", "motivational"],
  guru: ["sitar meditation", "indian instrumental", "tabla"],
  dream: ["dreamy ambient", "ethereal", "lofi chill"],
  crypto: ["epic cinematic", "dark synthwave", "trailer orchestral", "epic electronic"],
};

const log = (...a) => console.log("[music]", ...a);
const warn = (...a) => console.warn("[music] aviso:", ...a);

async function getJSON(url) {
  const r = await fetch(url, { headers: { "user-agent": "reels-studio/1.0" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
  return r.json();
}

async function download(url, dest) {
  const r = await fetch(url, { headers: { "user-agent": "reels-studio/1.0" }, redirect: "follow", signal: AbortSignal.timeout(120000) });
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
  await pipeline(Readable.fromWeb(r.body), createWriteStream(dest));
}

async function main() {
  mkdirSync(DIR, { recursive: true });
  const creditsPath = join(DIR, "credits.json");
  const credits = existsSync(creditsPath) ? JSON.parse(readFileSync(creditsPath, "utf8")) : {};
  const have = (mood) => readdirSync(DIR).filter((f) => f.startsWith(mood + "-") && /\.(mp3|ogg|wav|m4a|opus|flac)$/i.test(f)).length;

  for (const [mood, queries] of Object.entries(MOODS)) {
    if (have(mood) >= PER_MOOD) { log(`${mood}: já tem ${have(mood)}, pulando`); continue; }
    for (const q of queries) {
      if (have(mood) >= PER_MOOD) break;
      try {
        const url = `${API}?${new URLSearchParams({
          q, license: "cc0,pdm", category: "music", length: "short,medium", page_size: "20",
        })}`;
        let data = await getJSON(url);
        if (!(data.results || []).length) // segunda tentativa, sem filtros de categoria/duração
          data = await getJSON(`${API}?${new URLSearchParams({ q, license: "cc0,pdm", page_size: "20" })}`);
        log(`${mood} · "${q}": ${(data.results || []).length} resultado(s)`);
        for (const it of data.results || []) {
          if (have(mood) >= PER_MOOD) break;
          if (!it.url || !["cc0", "pdm"].includes(String(it.license).toLowerCase())) continue; // dupla checagem
          if (it.duration && it.duration < 45000) continue; // ms; muito curta = loop perceptível
          const ext = (String(it.filetype || it.url.split("?")[0].split(".").pop() || "mp3").toLowerCase().match(/^(mp3|ogg|wav|m4a|opus|flac)$/) || ["mp3"])[0];
          const name = `${mood}-${String(it.id).slice(0, 8)}.${ext}`;
          if (existsSync(join(DIR, name))) continue;
          try {
            await download(it.url, join(DIR, name));
            credits[name] = {
              title: it.title, creator: it.creator, license: it.license, license_url: it.license_url,
              source: it.foreign_landing_url, provider: it.source, duration_ms: it.duration || null,
            };
            log(`baixou ${name} · ${it.title || "?"} · ${it.creator || "?"} · ${it.license}`);
          } catch (e) { warn(`falha em ${it.url}: ${e.message}`); }
        }
      } catch (e) { warn(`busca "${q}": ${e.message}`); }
    }
  }
  writeFileSync(creditsPath, JSON.stringify(credits, null, 2));
  const all = readdirSync(DIR).filter((f) => /\.(mp3|ogg|wav|m4a|opus|flac)$/i.test(f));
  log(`${all.length} trilha(s) disponível(is) em ${DIR}`);
}

main().catch((e) => { warn(e.message); }).finally(() => process.exit(0));
