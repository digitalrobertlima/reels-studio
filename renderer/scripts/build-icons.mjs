// Gera renderer/templates/icons-data.js a partir de:
//  - Phosphor Icons (duotone, MIT)  → https://github.com/phosphor-icons/core  (assets/duotone)
//  - cryptocurrency-icons (CC0)     → https://github.com/spothq/cryptocurrency-icons (svg/color)
// Uso: node build-icons.mjs <pasta phosphor/assets/duotone> <pasta cci/svg/color>
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const [PH, CC] = process.argv.slice(2);
const MAP = `carteira:wallet:red caixa-forte:vault:gray moeda:coin:gold dolar:currency-dollar:green dinheiro:money:green cartao:credit-card:blue
cadeado-aberto:lock-open:gold chave:key:gold digital:fingerprint:purple chip:cpu:teal servidor:hard-drives:dark nuvem:cloud:blue mundo:globe:teal
rede:network:purple corrente:link:gray alta:chart-line-up:green queda:chart-line-down:red barras:chart-bar:blue tendencia-alta:trend-up:green
tendencia-baixa:trend-down:red fogo:fire:orange raio:lightning:yellow ampulheta:hourglass:gold calendario:calendar:red sino:bell:yellow
email:envelope:blue conversa:chat-circle:teal pessoas:users:purple pessoa:user:teal aperto-de-mao:handshake:orange balanca:scales:gold
martelo-juiz:gavel:brown loja:storefront:red carrinho:shopping-cart:blue recibo:receipt:paper fatura:invoice:paper qr-code:qr-code:dark
notebook:laptop:gray martelo:hammer:gray bloco:cube:orange banco-de-dados:database:blue arquivo:file-text:paper selo:seal-check:green
alerta:warning:yellow caveira:skull:paper bug:bug:green olho:eye:blue detetive:detective:dark alvo:target:red coroa:crown:gold trofeu:trophy:gold
diamante:diamond:teal presente:gift:pink carro:car:red aviao:airplane:blue local:map-pin:red porcentagem:percent:purple calculadora:calculator:gray
planta:plant:green arvore:tree:green sol:sun:yellow lua:moon:purple guarda-chuva:umbrella:red ancora:anchor:blue bussola:compass:teal
bandeira:flag:red megafone:megaphone:orange jornal:newspaper:paper livro:book:blue formatura:graduation-cap:dark cerebro:brain:pink
coracao:heart:red joinha:thumbs-up:teal deslike:thumbs-down:red mao-moedas:hand-coins:gold senha:password:purple troca:swap:teal
transferencia:arrows-left-right:blue reciclar:recycle:green robo:robot:gray atomo:atom:purple infinito:infinity:purple tomada:plug:gray
energia:power:red cronometro:timer:orange pizza:chart-pie:orange tristeza:mask-sad:blue mao:hand-palm:skin fantasma:ghost:paper
dinheiro-voando:money-wavy:green peixe:fish:blue punho:hand-fist:skin medalha:medal:gold escudo-alerta:shield-warning:orange
moeda-vertical:coin-vertical:gold espiral:spiral:purple cubo:cube-transparent:teal documento-id:identification-card:blue estudante:student:teal
maleta:briefcase:brown predios:buildings:gray fabrica:factory:gray caminhao:truck:orange gasolina:gas-pump:red rosca:chart-donut:teal
dispersao:chart-scatter:purple mira:crosshair:red sirene:siren:red policia:police-car:blue banco-icone:bank:paper cofrinho-icone:piggy-bank:pink
moedas-icone:coins:gold escudo-ok:shield-check:green ethereum-icone:currency-eth:purple bitcoin-icone:currency-btc:orange`.trim().split(/\s+/);
const COINS = "btc eth sol usdt usdc bnb xrp ada doge matic dot ltc trx avax link xmr dai bch atom uni xlm fil etc algo".split(" ");
const icons = {};
for (const m of MAP) {
  const [pt, src, color] = m.split(":");
  const svg = readFileSync(join(PH, `${src}-duotone.svg`), "utf8");
  const paths = [...svg.matchAll(/<path d="([^"]+)"( opacity="0\.2")?\/>/g)];
  const bg = paths.filter((p) => p[2]).map((p) => p[1]).join(" ");
  const fg = paths.filter((p) => !p[2]).map((p) => p[1]).join(" ");
  icons[pt] = [color, bg, fg];
}
const coins = {};
for (const c of COINS) coins[c] = readFileSync(join(CC, `${c}.svg`), "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "").trim();
const out = `// GERADO por renderer/scripts/build-icons.mjs — não edite à mão.
// Ícones: Phosphor Icons (MIT, https://phosphoricons.com). Moedas: cryptocurrency-icons (CC0).
window.RS_ICONS = ${JSON.stringify(icons)};
window.RS_COINS = ${JSON.stringify(coins)};
`;
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "templates", "icons-data.js"), out);
console.log(Object.keys(icons).length, "ícones,", Object.keys(coins).length, "moedas,", (out.length / 1024).toFixed(0), "KB");
