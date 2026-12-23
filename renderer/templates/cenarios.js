/*
 * Reels Studio — CENÁRIOS DO ESTÚDIO 16:9 ("cenario" no roteiro).
 *
 * Desenham a parede (e às vezes o piso) atrás do Guru e do telão, para um vídeo longo não ter sempre o mesmo fundo.
 * O telão tapa metade da tela e troca de lado, então cada metade do cenário precisa contar a história sozinha.
 * Regras: tudo escuro e discreto (o telão e o Guru têm que ganhar), sem texto, sem animação e sempre igual a cada render.
 *
 *   RS_CENARIO.has(nome)   RS_CENARIO.nomes   RS_CENARIO.svg(nome) → SVG da parede, do piso e do rodapé
 */
(function () {
  "use strict";
  const W = 1920, H = 1080, CHAO = 872;
  const sorte = (i, k = 1) => (((i * 9301 + 49297 * k) % 233280) / 233280); // "acaso" fixo: o mesmo em todo render
  const vezes = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const r = (x, y, w, h, cor, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cor}" ${extra}/>`;
  const luz = (id, cor, op) => `<radialGradient id="${id}"><stop offset="0" stop-color="${cor}" stop-opacity="${op}"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`;
  const piso = (a, b, linha) => `<defs><linearGradient id="cn-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    ${r(0, CHAO, W, H - CHAO, "url(#cn-piso)")}
    ${vezes(25, (i) => `<path d="M${960 + (i - 12) * 76} ${CHAO} L${960 + (i - 12) * 260} ${H}" stroke="${linha}" stroke-width="2"/>`)}`;

  const CENARIOS = {
    /* sala de casa à noite: janela com lua e sofá à esquerda; porta de saída, chaves e planta à direita */
    casa: () => `<defs>${luz("cn-abajur", "#FFC765", .5)}</defs>
      ${r(0, 0, W, CHAO, "#3A2417")}
      ${vezes(24, (i) => r(i * 80, 0, 40, CHAO, "#402919"))}
      ${r(0, 640, W, 232, "#2A190F")}${r(0, 632, W, 10, "#57391F")}
      ${vezes(12, (i) => `<rect x="${i * 160 + 18}" y="668" width="124" height="172" rx="6" fill="none" stroke="#3B2415" stroke-width="5"/>`)}
      <g><rect x="90" y="120" width="330" height="380" rx="8" fill="#6A4526"/>${r(110, 140, 290, 340, "#12203A")}
        <circle cx="318" cy="222" r="40" fill="#F4E3B0"/><circle cx="302" cy="212" r="36" fill="#12203A"/>
        ${vezes(12, (i) => `<circle cx="${124 + sorte(i) * 260}" cy="${160 + sorte(i, 3) * 200}" r="2.6" fill="#DCE6FF" opacity=".8"/>`)}
        ${vezes(6, (i) => r(112 + i * 48, 400 - (i % 3) * 26, 42, 80 + (i % 3) * 26, "#0B1528"))}
        ${vezes(9, (i) => r(122 + i * 31, 424 + (i % 2) * 22, 8, 10, "#FFCB5C", 'opacity=".75"'))}
        ${r(250, 140, 10, 340, "#6A4526")}${r(110, 304, 290, 10, "#6A4526")}${r(70, 492, 370, 20, "#7C5430")}
        <path d="M60 104 H138 Q132 330 84 520 H52 Z" fill="#8A3F1C"/><path d="M450 104 H372 Q378 330 426 520 H458 Z" fill="#8A3F1C"/>${r(44, 94, 422, 14, "#B27A3C")}</g>
      <g><circle cx="700" cy="330" r="300" fill="url(#cn-abajur)"/><path d="M646 356 L672 270 H738 L764 356 Z" fill="#F2B544"/>${r(700, 356, 10, 390, "#8B5E34")}<ellipse cx="705" cy="850" rx="58" ry="14" fill="#1C100A"/>${r(700, 740, 10, 110, "#8B5E34")}</g>
      <g><rect x="60" y="640" width="520" height="150" rx="34" fill="#B5561F"/><rect x="30" y="700" width="86" height="156" rx="30" fill="#9A4718"/><rect x="524" y="700" width="86" height="156" rx="30" fill="#9A4718"/><rect x="100" y="752" width="440" height="86" rx="20" fill="#C9682A"/>${r(318, 756, 4, 78, "#9A4718")}<rect x="140" y="668" width="110" height="96" rx="18" fill="#F0B63F" transform="rotate(-8 195 716)"/></g>
      <g>${r(1500, 190, 300, 682, "#7A4E29")}${r(1520, 210, 260, 662, "#96612F")}
        ${[[1548, 244], [1660, 244]].map(([x, y]) => `<rect x="${x}" y="${y}" width="92" height="220" rx="6" fill="#7F5127"/><rect x="${x}" y="${y + 262}" width="92" height="290" rx="6" fill="#7F5127"/>`).join("")}
        <circle cx="1752" cy="560" r="15" fill="#F2C14E"/>${r(1470, 862, 360, 12, "#5B3515")}</g>
      <g>${r(1290, 330, 150, 22, "#6A4526")}${[1315, 1365, 1415].map((x, i) => `<path d="M${x} 352 v14" stroke="#D9A441" stroke-width="5"/><circle cx="${x}" cy="378" r="12" fill="none" stroke="#D9A441" stroke-width="6"/><path d="M${x} 390 v${34 + i * 6} m0 -10 h10 m-10 10 h10" stroke="#D9A441" stroke-width="6" fill="none"/>`).join("")}</g>
      <g><rect x="1090" y="150" width="150" height="190" rx="6" fill="#B27A3C"/>${r(1104, 164, 122, 162, "#26384A")}<path d="M1104 326 L1150 250 L1180 290 L1200 262 L1226 326 Z" fill="#3E6B57"/><circle cx="1196" cy="204" r="16" fill="#F4C95D"/></g>
      <g><path d="M1846 730 q-60 -120 -20 -230 q34 90 30 230 M1856 730 q70 -90 60 -190 q-60 50 -70 190 M1840 730 q-80 -40 -92 -130 q70 20 102 130" fill="#3F7A4C"/><path d="M1796 728 H1910 L1894 866 H1812 Z" fill="#C4622B"/></g>
      ${piso("#4A2E1B", "#1B0F08", "rgba(0,0,0,.28)")}<ellipse cx="960" cy="985" rx="800" ry="66" fill="#7A2F17" opacity=".45"/>`,

    /* cozinha: geladeira com ímãs e contas à esquerda; fogão, janela e prateleira à direita */
    cozinha: () => `<defs>${luz("cn-lustre", "#FFD27A", .42)}</defs>
      ${r(0, 0, W, CHAO, "#24383A")}
      ${vezes(17 * 6, (i) => `<rect x="${(i % 17) * 116 + 4}" y="${336 + Math.floor(i / 17) * 56}" width="108" height="48" rx="4" fill="${sorte(i) > .82 ? "#3C5A58" : "#2E4748"}"/>`)}
      <g><rect x="70" y="190" width="330" height="682" rx="26" fill="#C9CFC4"/><rect x="70" y="190" width="330" height="230" rx="26" fill="#DAE0D4"/>${r(70, 416, 330, 9, "#8F9A90")}${r(360, 300, 14, 90, "#7B867D", 'rx="7"')}${r(360, 460, 14, 150, "#7B867D", 'rx="7"')}
        <g transform="rotate(-5 180 520)">${r(130, 460, 112, 144, "#FBF4DE")}${vezes(5, (i) => r(144, 486 + i * 20, i === 4 ? 46 : 84, 7, i === 4 ? "#D4472B" : "#B9B09A"))}<circle cx="186" cy="460" r="12" fill="#E8821E"/></g>
        <g transform="rotate(6 270 300)">${r(226, 244, 92, 104, "#FFE28A")}<path d="M242 316 l20 -34 l16 20 l14 -14 l12 28 z" fill="#5FA083"/><circle cx="272" cy="244" r="11" fill="#D4472B"/></g>
        <circle cx="128" cy="276" r="16" fill="#3E8E7E"/><path d="M140 350 l10 -20 l10 20 z" fill="#E8B23A"/></g>
      <g>${r(440, 600, 520, 26, "#D9B98A")}${r(450, 626, 510, 246, "#7A4A28")}${[462, 632, 802].map((x) => `<rect x="${x}" y="646" width="156" height="206" rx="8" fill="#8E5931"/><circle cx="${x + 134}" cy="742" r="8" fill="#F2C14E"/>`).join("")}
        ${r(440, 100, 520, 190, "#7A4A28")}${[452, 624, 796].map((x) => `<rect x="${x}" y="112" width="156" height="166" rx="8" fill="#8E5931"/><circle cx="${x + 134}" cy="250" r="8" fill="#F2C14E"/>`).join("")}
        <path d="M500 600 q-10 -78 44 -84 q56 6 46 84 z" fill="#D9772B"/>${r(536, 500, 18, 18, "#D9772B")}${r(650, 532, 46, 68, "#E9E1CB", 'rx="6"')}${r(712, 512, 46, 88, "#E9E1CB", 'rx="6"')}${r(650, 526, 46, 12, "#B5561F")}${r(712, 506, 46, 12, "#B5561F")}</g>
      <g>${r(960, 600, 960, 26, "#D9B98A")}${r(960, 626, 960, 246, "#7A4A28")}${[972, 1142, 1652].map((x) => `<rect x="${x}" y="646" width="156" height="206" rx="8" fill="#8E5931"/><circle cx="${x + 22}" cy="742" r="8" fill="#F2C14E"/>`).join("")}
        ${r(1320, 590, 310, 282, "#B9BFB6")}${r(1346, 690, 258, 140, "#1E2624", 'rx="10"')}${r(1346, 666, 258, 10, "#6F7A72")}${[1366, 1420, 1474, 1528, 1582].map((x) => `<circle cx="${x}" cy="630" r="13" fill="#39443F"/>`).join("")}
        <path d="M1376 590 v-70 h150 v70 z" fill="#C5502A"/>${r(1362, 510, 178, 14, "#8E3216", 'rx="7"')}<circle cx="1451" cy="502" r="10" fill="#8E3216"/>
        ${r(1690, 120, 190, 220, "#D9B98A")}${r(1706, 136, 158, 188, "#152743")}<circle cx="1816" cy="182" r="22" fill="#F4E3B0"/>${r(1780, 136, 8, 188, "#D9B98A")}
        ${r(1080, 250, 300, 16, "#8E5931")}${[1100, 1160, 1220, 1290].map((x, i) => r(x, 250 - 60 - (i % 2) * 22, 44, 60 + (i % 2) * 22, ["#D9772B", "#5FA083", "#E8B23A", "#B9BFB6"][i], 'rx="8"')).join("")}</g>
      ${[600, 1240].map((x) => `<circle cx="${x + 200}" cy="120" r="340" fill="url(#cn-lustre)"/>`).join("")}
      ${piso("#38484A", "#10181A", "rgba(0,0,0,.30)")}`,

    /* estádio à noite: arquibancada, refletores e gramado */
    estadio: () => `<defs>${luz("cn-refletor", "#FFF3CF", .55)}<linearGradient id="cn-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070B18"/><stop offset="1" stop-color="#1D2440"/></linearGradient></defs>
      ${r(0, 0, W, CHAO, "url(#cn-ceu)")}
      ${[[210, 150], [1710, 150]].map(([x, y]) => `${r(x - 9, y, 18, 420, "#2C3350")}<rect x="${x - 110}" y="${y - 74}" width="220" height="104" rx="10" fill="#2C3350"/>${vezes(10, (i) => `<circle cx="${x - 84 + (i % 5) * 42}" cy="${y - 48 + Math.floor(i / 5) * 50}" r="16" fill="#FFF3CF"/>`)}<circle cx="${x}" cy="${y - 20}" r="330" fill="url(#cn-refletor)"/>`).join("")}
      <path d="M0 330 Q960 470 1920 330 V${CHAO} H0 Z" fill="#141A30"/><path d="M0 330 Q960 470 1920 330 V348 Q960 488 0 348 Z" fill="#39436B"/>
      ${vezes(8 * 74, (i) => { const l = Math.floor(i / 74), x = (i % 74) * 26 + (l % 2) * 13, y = 388 + l * 48 + (1 - Math.pow((x - 960) / 960, 2)) * 70; if (y > 760) return ""; const s = sorte(i, 5); return `<circle cx="${x}" cy="${y.toFixed(0)}" r="9" fill="${s > .86 ? "#F2B021" : s > .7 ? "#D9661F" : s > .4 ? "#3A4468" : "#2A3253"}"/>`; })}
      ${vezes(9, (i) => { const x = 110 + i * 214, y = 470 + sorte(i, 7) * 130; return `<path d="M${x} ${y} v-86" stroke="#8D95B5" stroke-width="5"/><path d="M${x} ${y - 86} q26 -14 52 0 t44 -2 v44 q-22 12 -44 2 t-52 0 z" fill="${i % 2 ? "#F2B021" : "#D9661F"}"/>`; })}
      ${r(0, 752, W, 120, "#0E1325")}${vezes(12, (i) => `<rect x="${i * 162 + 8}" y="764" width="146" height="96" rx="6" fill="${["#C9561B", "#E0A21C", "#232B4C"][i % 3]}" opacity=".8"/>${i % 3 === 2 ? "" : `<circle cx="${i * 162 + 81}" cy="812" r="25" fill="#0E1325" opacity=".5"/>`}`)}
      ${r(0, CHAO, W, H - CHAO, "#1C4A2A")}${vezes(8, (i) => `<path d="M${960 + (i * 2 - 8) * 130} ${CHAO} L${960 + (i * 2 - 8) * 330} ${H} H${960 + (i * 2 - 7) * 330} L${960 + (i * 2 - 7) * 130} ${CHAO} Z" fill="#23592F"/>`)}
      <path d="M0 900 H${W}" stroke="#DDE8D8" stroke-width="6" opacity=".5"/><path d="M620 ${H} Q960 940 1300 ${H}" fill="none" stroke="#DDE8D8" stroke-width="6" opacity=".4"/>`,

    /* sala do detetive: quadro de pistas com fios, luminária, persiana e arquivo */
    investigacao: () => { const foto = (x, y, g, d) => `<g transform="translate(${x} ${y}) rotate(${g})">${r(-58, -66, 116, 138, "#E9DFC6")}${r(-46, -54, 92, 88, "#3A3F46")}${d}<circle cy="-66" r="9" fill="#D4362B"/></g>`;
      const rosto = `<circle cy="-20" r="19" fill="#9AA0A6"/><path d="M-32 34 q32 -48 64 0 z" fill="#9AA0A6"/>`, moeda = `<circle cy="-10" r="28" fill="#E0A21C"/><circle cy="-10" r="18" fill="none" stroke="#8B5E10" stroke-width="5"/>`, piram = `<path d="M0 -44 L38 26 H-38 Z" fill="#D9661F"/><path d="M-13 -20 H13 M-26 4 H26" stroke="#3A3F46" stroke-width="6"/>`, graf = `<path d="M-36 22 L-12 -4 L8 8 L36 -36" fill="none" stroke="#E0A21C" stroke-width="7"/>`;
      const quadro = (x, itens, fio) => `<rect x="${x}" y="110" width="760" height="500" rx="10" fill="#6B4323"/>${r(x + 20, 130, 720, 460, "#A87443")}${vezes(70, (i) => `<circle cx="${(x + 34 + sorte(i, 3) * 690).toFixed(0)}" cy="${(144 + sorte(i, 9) * 430).toFixed(0)}" r="3" fill="#8A5C32"/>`)}<path d="${fio}" transform="translate(${x} 0)" fill="none" stroke="#C5281C" stroke-width="5"/>${itens.map(([a, b, g, d]) => foto(x + a, b, g, d)).join("")}`;
      return `<defs>${luz("cn-mesa", "#FFC765", .5)}</defs>
      ${r(0, 0, W, CHAO, "#26211C")}${vezes(13, (i) => r(i * 160, 0, 3, CHAO, "#1D1915"))}
      ${quadro(90, [[130, 240, -7, rosto], [380, 210, 4, piram], [620, 260, 7, rosto], [250, 470, 5, moeda], [520, 478, -5, graf]], "M130 176 L380 146 L620 196 L520 414 L250 406 L130 176 M380 146 L520 414")}
      ${quadro(1070, [[140, 250, 6, moeda], [390, 220, -4, rosto], [620, 240, -8, graf], [270, 478, -6, rosto], [530, 480, 6, piram]], "M140 186 L390 156 L620 176 L530 416 L270 414 L140 186 M390 156 L270 414")}
      <g><circle cx="330" cy="700" r="300" fill="url(#cn-mesa)"/>${r(40, 760, 560, 26, "#5B3A20")}${r(70, 786, 22, 86, "#432A16")}${r(548, 786, 22, 86, "#432A16")}<path d="M250 760 v-10 h90 v10 z M292 750 L262 676 L326 640" fill="none" stroke="#E0A21C" stroke-width="10"/><path d="M306 612 L366 640 L336 696 L284 662 Z" fill="#E0A21C"/>${r(420, 742, 130, 18, "#D8CCB0")}${r(432, 726, 110, 16, "#C5502A")}</g>
      <g>${r(1500, 640, 200, 232, "#4C5A52")}${[652, 726, 800].map((y) => `<rect x="1512" y="${y}" width="176" height="62" rx="5" fill="#5D6E64"/><rect x="1572" y="${y + 24}" width="56" height="12" rx="6" fill="#C9CFC4"/>`).join("")}${r(1740, 640, 150, 232, "#4C5A52")}${[652, 726, 800].map((y) => `<rect x="1752" y="${y}" width="126" height="62" rx="5" fill="#5D6E64"/><rect x="1788" y="${y + 24}" width="56" height="12" rx="6" fill="#C9CFC4"/>`).join("")}</g>
      ${piso("#3B2A1C", "#120C07", "rgba(0,0,0,.30)")}`; },
  };

  window.RS_CENARIO = { nomes: Object.keys(CENARIOS), has: (n) => Object.prototype.hasOwnProperty.call(CENARIOS, n), svg: (n) => `<g class="cenario" data-cenario="${n}">${CENARIOS[n]()}<rect width="${W}" height="${H}" fill="#0B0705" opacity=".34"/></g>` };
})();
