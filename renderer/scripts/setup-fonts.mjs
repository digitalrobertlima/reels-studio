// Copia os .woff2 dos pacotes @fontsource para renderer/fonts/ com nomes curtos.
// Roda no GitHub Actions (npm install) — não depende de Google Fonts em tempo de render.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "fonts");

const wanted = [
  ["space-grotesk", 500, "normal"],
  ["space-grotesk", 700, "normal"],
  ["plus-jakarta-sans", 400, "normal"],
  ["plus-jakarta-sans", 600, "normal"],
  ["plus-jakarta-sans", 800, "normal"],
  ["jetbrains-mono", 400, "normal"],
  ["jetbrains-mono", 700, "normal"],
  ["fraunces", 400, "normal"],
  ["fraunces", 400, "italic"],
  ["fraunces", 700, "normal"],
  ["fraunces", 900, "normal"],
  ["fraunces", 900, "italic"],
  ["caveat", 700, "normal"],
  ["dancing-script", 700, "normal"],
  // marca Focinhos Amados (pet shop): títulos arredondados como a faixa do logo
  ["nunito", 700, "normal"],
  ["nunito", 800, "normal"],
  ["nunito", 900, "normal"],
];

let missing = 0;
for (const [pkg, weight, style] of wanted) {
  const dir = join(root, "node_modules", "@fontsource", pkg, "files");
  if (!existsSync(dir)) { console.warn(`! pacote @fontsource/${pkg} não instalado`); missing++; continue; }
  // "latin" cobre todos os acentos do português (U+00C0–U+00FF).
  const file = readdirSync(dir).find((f) => f === `${pkg}-latin-${weight}-${style}.woff2`);
  if (!file) { console.warn(`! ${pkg} ${weight} ${style} não encontrado`); missing++; continue; }
  const dest = `${pkg}-${weight}${style === "italic" ? "-italic" : ""}.woff2`;
  copyFileSync(join(dir, file), join(out, dest));
  console.log(`✓ ${dest}`);
}
if (missing) console.warn(`${missing} fonte(s) ausente(s): o render usará fallback de sistema.`);
