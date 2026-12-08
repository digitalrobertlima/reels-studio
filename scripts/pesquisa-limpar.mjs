// Mantém só as pesquisas mais recentes (por data de criação, não pela data do arquivo) e
// reescreve pesquisas/indice.json, que o app usa para mostrar o histórico em qualquer aparelho.
import { readdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
const DIR = "pesquisas", MANTER = +(process.env.MANTER || 40), DIAS = +(process.env.DIAS || 7);   // guarda as 40 mais recentes e só as dos últimos 7 dias
const ids = new Set(readdirSync(DIR).map((f) => /^(?:req|res)_(.+)\.json$/.exec(f)?.[1]).filter(Boolean));
const lista = [...ids].map((id) => {
  let em = 0, tema = "", dias = 0, ok = false;
  try {
    if (existsSync(`${DIR}/res_${id}.json`)) { const r = JSON.parse(readFileSync(`${DIR}/res_${id}.json`, "utf8")); em = Date.parse(r.gerado_em) || 0; tema = r.tema; dias = r.dias; ok = r.ok !== false; }
  } catch {}
  const t = +(/^[a-z]?(\d{13})/.exec(id)?.[1] || 0);   // o id começa com a hora de criação (ms)
  if (t) em = t;
  if (!em) { try { const q = JSON.parse(readFileSync(`${DIR}/req_${id}.json`, "utf8")); tema = tema || q.tema; dias = dias || q.dias; } catch {} }
  return { id, tema, dias, ok, gerado_em: em ? new Date(em).toISOString() : null, _em: em };
}).sort((a, b) => b._em - a._em);
const corte = Date.now() - DIAS * 864e5;
const velhas = lista.filter((x, i) => i >= MANTER || (x._em && x._em < corte));
for (const x of velhas) for (const p of ["req", "res"]) rmSync(`${DIR}/${p}_${x.id}.json`, { force: true });
const idsV = new Set(velhas.map((x) => x.id));
const indice = lista.filter((x) => !idsV.has(x.id)).filter((x) => existsSync(`${DIR}/res_${x.id}.json`)).map(({ _em, ...x }) => x);
writeFileSync(`${DIR}/indice.json`, JSON.stringify(indice));
console.log(`pesquisas: ${indice.length} guardadas, ${velhas.length} apagadas`);
