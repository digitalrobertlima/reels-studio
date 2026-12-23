# Diário do Reels Studio

Registro do que foi feito e decidido, para ninguém precisar lembrar de cabeça.

## 2026-12-23 — O plano completo da dupla: vídeo de 15 minutos

**Pedido do Robert:** "um vídeo de 15 minutos bem explicadinho com cada detalhe e cada nova ilustração perfeitamente explicando visualmente o que nós dois estamos construindo juntos".

**O vídeo** (`jobs/job_historia_dupla_longo.json`): 55 cenas em 9 capítulos, do pedido da pasta vazia até o que falta para a primeira venda. É o primeiro vídeo longo do estúdio com 15 minutos (os outros têm de 6 a 8). Os fatos e as fontes estão no campo `checar`. Diz a verdade em toda parte: zero vendas até 23/12/2026. Fica fora do vídeo tudo que é pessoal do Robert.

**51 ilustrações animadas novas**, com os mesmos personagens do Short (o brasileiro de camisa amarela e a IA laranja):
- `renderer/templates/cenas-plano.js` (29): a dupla, a máquina com quatro portas, a peneira de ideias, a medição da loja de robôs, a estratégia, os riscos, a mochila com as quatro lições.
- `renderer/templates/cenas-produtos.js` (22): o robô por dentro, a fábrica automática, o balcão da lanchonete.
- `renderer/templates/cenas-pecas.js`: peças prontas para montar cenas novas (celular, janela, cupom, impressora, moeda, lupa, loja).
- Funcionam também no vertical.

**Cada ação na palavra da voz (`passos`).** Antes, uma cena animada só tinha o começo preso à fala; o resto corria por tempo. Agora o roteiro diz a palavra de cada passo e a ação começa 0,12 s antes dela, com o som certo. Também vale em `step-list`, `timeline`, `svg-diagram`, `comparison-cards` e `quiz`. Sem o campo, tudo continua como era.

**Correção achada na primeira versão: número na fala.** A voz do canal entrega o número grudado na palavra seguinte ("39 reais" chega como uma palavra só). O estúdio não achava "39" na fala, chutava pelo tempo, e 21 das 242 ações saíam até 6 segundos fora da palavra. Agora esse pedaço é repartido entre as palavras (`sceneWords`, em `motion.js`). Conferido com os tempos de verdade da voz: nenhuma das 244 ações fica a mais de 0,4 s da palavra dela. Vale também para o `quando` dos outros vídeos.

**Trocar um vídeo publicado pelo corrigido (`versao`).** Antes, corrigir um vídeo criava outro na galeria. Agora: devolva o roteiro de `jobs/done/` para `jobs/` com `"versao": 2`. Ele volta para a fila e o vídeo novo toma o lugar do antigo, no mesmo endereço. Se a correção falhar, o antigo continua no ar.

**Cenário novo `oficina`:** ferramentas na parede, robô na bancada, planta da loja e a noite na janela. O relógio marca 1h31, a hora em que o primeiro robô foi publicado.

**Correção nas capas:** o recorte da lupa e dos crachás vazava na miniatura, porque a cena escondida na página tinha os mesmos nomes internos. Agora a capa usa nomes próprios.

**Conferido:** auditoria do telão com 0 cortes nas 56 cenas; regressão com as 254 marcas idênticas às da `main`; nas 94 cenas animadas do estúdio, todo recorte usado na capa está dentro do próprio desenho.

## 2026-12-23 — Fevereiro: 4 vídeos de quinta, 12 Shorts e cenários no vídeo longo

- **Vídeos de quinta:** Pix seguro (caminho em etapas), rotativo do cartão (história da Carla, personagem fictícia), poupança x CDB x Tesouro Selic (campeonato) e pirâmide (investigação). Fontes no campo `checar` de cada roteiro.
- **12 Shorts:** terça, sexta e sábado. O teste de variedade comparou os 12 entre si e com os de janeiro.
- **Cenários (`cenario`):** `casa`, `cozinha`, `estadio` e `investigacao`, em `templates/cenarios.js`. Só no 16:9. Sem o campo, o palco continua o mesmo.
- **Comparação `lado-a-lado`:** duas opções sem ✗ e ✓. Antes, comparar "Bitcoin" com "golpe" punha um ✓ no golpe.
- **Diagrama:** dois "numero" na mesma cena apareciam um em cima do outro. Agora o novo toma o lugar do anterior.
- **Galeria:** limite de Shorts passou de 40 para 60 (hoje são 30, somando 324 MB com o pet shop; o teto de 700 MB continua).

## 2026-12-23 — A história da dupla (um brasileiro e uma IA)

**Pedido do Robert:** contar com o Guru a história dele com a IA, tentando ganhar dinheiro do zero.

**O Short** (`jobs/job_historia_dupla.json`): 43 segundos, do repositório vazio até o primeiro robô publicado. Só fatos conferidos, com data e hora em `checar`. O fim diz a verdade: nenhuma venda até 23/12/2026.

**4 cenas animadas novas** (`renderer/templates/cenas-dupla.js`), com dois personagens originais, o brasileiro de camisa amarela e a IA laranja:
- `dupla-bora`: ele pede ajuda, ela responde "Bora!" e os dois batem as mãos.
- `dupla-papeis`: ele confere e aprova o documento, ela digita o código.
- `dupla-refaz`: o primeiro robô sai torto, ele acha amador, e a segunda versão sai caprichada.
- `dupla-zero`: o pote das vendas ainda em zero, com a primeira moeda só na imaginação.

## 2026-12-23 — 12 Shorts de janeiro e a regra "nunca dois iguais"

**Pedido do Robert:** "nunca produzir algo duro ou igual demais, sempre inovando".

**Os 12 Shorts** (`jobs/job_short_jan01` a `jan12`), na ordem de publicação do calendário. Cada um tem estilo, formato de história, abertura, ordem de cenas, ritmo e capa próprios. O Guru 3D, a voz e o @ não mudam. São atemporais e levam ao vídeo longo do mesmo assunto (`relacionado`).

**O que faltava no app e entrou agora:**
- **Capa do Short em 5 composições** (`thumb.estilo`: topo, base, close, numero, objeto), com a cor e o assunto do roteiro. Antes toda capa era o mesmo fundo laranja com o Guru no meio. Quem não usa o campo continua com a capa antiga.
- **Lado do Guru** (`palco`: direita ou caminha). Em "caminha" ele atravessa a tela andando na virada de cena; a legenda espera ele passar e troca de lado. Sem o campo, nada muda.
- **Verificador de variedade** (`renderer/scripts/variedade.mjs`): compara os Shorts dois a dois e reprova os parecidos demais. Neste lote, o par mais parecido ficou em 35%.
- **Galeria:** de 25 para 40 Shorts e de 400 para 700 MB, para os 12 novos não apagarem os antigos.
- **Consertos de imagem:** o anzol da cena "golpe" ficava parado e cortado no topo da tela; o degradê do estilo "prism-dream" cortava a perna do "g" e do "p"; o estilo "jornal" dizia "CRIPTO" em qualquer assunto.

**Dado corrigido:** "10 vídeos pesam mais que mil fotos" só vale para vídeos longos em 4K. O Short 07 diz isso com a conta: 10 vídeos de 3 minutos em 4K (5,1 GB) contra mil fotos de 3 MB (3 GB).

## 2026-12-20 — Cenas dos agentes de IA e miniatura 2.0

**Vídeo do caso dos agentes (OpenAI × Hugging Face).** Roteiro longo (~18 min) com linha do tempo dia a dia, baseada no relatório técnico da OpenAI (26/08/2026), na investigação independente de METR e Redwood Research (resumida pela Axios em 29/08) e na linha do tempo da Hugging Face. Fatos sem fonte primária ficaram fora ou foram marcados em `checar`.

**7 cenas animadas novas** (`renderer/templates/cenas-ia.js`): `ia-isolados`, `ia-mural`, `ia-chefe`, `ia-veto`, `ia-ataque`, `ia-disfarce`, `ia-wiki`. Personagem original (o "agentinho"), sem personagens de terceiros. Ficam num arquivo separado; `cenas.js` só junta as histórias extras (`window.RS_CENA_EXTRA`). Regressão do Guru conferida: 202 quadros idênticos.

**Miniatura 2.0** (`motion.js` → `thumb`, `capture.js` → `thumbnail`).
- Problema: toda miniatura era igual (fundo laranja, Guru de corpo inteiro pequeno, texto). Não mostrava o assunto e não se destacava no feed.
- Pesquisa usada:
  - Estudo da vidIQ com 500 miniaturas que estouraram (jul/2026): 69% com rosto humano, 72% com texto, mediana de 5 palavras. O vencedor mais comum tem o assunto ocupando ~1/3 do quadro e um gancho curto.
  - Testes da CollabPals com criadores (2026): palavras grandes + rosto grande venceram 85 em 100. Número grande ou dinheiro, 75 em 100.
  - O "Testar e comparar" do YouTube aceita até 3 miniaturas e escolhe pelo tempo assistido, não pelo clique.
- O que mudou:
  - Agora saem **3 variantes** por vídeo longo:
    - A = Guru de busto (rosto grande) + assunto desenhado + texto + selo com número.
    - B = número gigante + assunto, sem o Guru.
    - C = sem texto.
  - Paleta por vídeo: roxo, azul, vermelho, verde ou teal, sorteada pelo id. Laranja só se pedir.
  - Campo novo no roteiro: `thumb` = `{cenas, qs, numero, rotulo, cor}` (documentado em `docs/prompt-video-longo.md`).
  - Arquivos: `<id>_yt.jpg`, `<id>_yt_b.jpg`, `<id>_yt_c.jpg` vão para a Release. A galeria mostra os 3 botões e a dica do teste A/B.

## 2026-12-20 — Calendário editorial de janeiro (série "Recomeço financeiro")

Promessa do canal: vídeo novo toda quinta, às 18h. Quatro vídeos atemporais, sem "hoje", sem preço ao vivo e sem data de edição, para deixar programados como Estreia:

| Quinta | Vídeo | Job |
|---|---|---|
| 07/01/2027 18h | Janeiro no vermelho? O plano para as contas do começo do ano | job_guru_jan1_contas_janeiro |
| 14/01/2027 18h | Reserva de emergência do zero | job_guru_jan2_reserva |
| 21/01/2027 18h | Juros compostos: afunda a dívida ou constrói patrimônio | job_guru_jan3_juros_compostos |
| 28/01/2027 18h | Bitcoin do zero: o dinheiro que ninguém consegue imprimir | job_guru_jan4_bitcoin_zero |

**Decisões:**
- A ordem forma uma escada:
  1. contas em dia;
  2. reserva;
  3. juros a favor;
  4. ativo de risco.
- Cada vídeo termina chamando o próximo e repete "toda quinta, às 18 horas".
- Duração de cerca de 8 minutos, o mínimo para o YouTube liberar anúncios no meio do vídeo.
- Exemplos numéricos são hipotéticos e estão marcados como tal na fala e em `checar`.
- Cada vídeo traz a miniatura 2.0, com as 3 variantes para o teste A/B.

## 2026-12-20 (noite) — Vinheta sem data e a série "Tecnologia do Zero"

- **Problema notado pelo Robert:** os 4 vídeos de quinta saíram com "Edição de <data de dezembro>" na vinheta. Ele preferiu manter, porque já estavam programados.
- **Correção para os próximos vídeos:**
  - Campo `atemporal: true`: some a data da vinheta e o selo "dados de" das cenas ao vivo.
  - Campo `selo`: troca a data por um texto fixo, como "Tecnologia do Zero · Aula 1".
  - Quem não usa esses campos continua igual. Regressão: 202 quadros idênticos.
- **Série nova:** toda segunda, às 18h, aulas de tecnologia básica, do zero. Roadmap de 12 módulos (48 aulas) em `docs/TECNOLOGIA-DO-ZERO.md`, baseado no DigComp 2.2 e nos dados da TIC Domicílios 2025.
- **Janeiro (módulo 1):** celular por dentro, internet, bits e bytes, nuvem e backup. Quatro cenas animadas novas em `cenas-tz.js`.
- O carregamento de cenas extras agora aceita vários arquivos (`window.RS_CENA_EXTRAS`).

## 2026-12-20 (madrugada) — Falha passageira na montagem

- A montagem da aula 1 do Tecnologia do Zero falhou porque o `apt-get update` do servidor do GitHub levou um 403 do repositório da Microsoft, que não tem nada a ver com o ffmpeg. Os pedaços já estavam prontos, então só a montagem foi refeita (re-run dos jobs que falharam).
- Prevenção: o `apt-get update` agora tenta duas vezes e não derruba o job se só um repositório de terceiros falhar. O `install` do ffmpeg continua obrigatório.

## 2026-12-20 (noite) — Tecnologia do Zero: fevereiro e março

- **Pedido do Robert:** montar as segundas de fevereiro e março.
- **Calendário fechado** (detalhes em `docs/TECNOLOGIA-DO-ZERO.md`):
  - Fevereiro, módulo 2, segurança digital: #5 senhas (01/02), #6 celular roubado ou perdido (08/02), #7 duas etapas (15/02), #8 golpes (22/02).
  - Março, módulo 3, celular no dia a dia: #9 celular novo (01/03), #10 permissões (08/03), #11 bateria (15/03), #12 atualizações e antivírus (22/03), #13 acessibilidade (29/03).
- **Decisões:**
  - A aula de celular roubado foi para 08/02, a segunda de Carnaval, quando o tema está na cabeça de todo mundo.
  - "Atualizações e antivírus" passou de fevereiro para março.
  - Março tem 5 segundas, então o módulo 3 ganhou uma aula a mais (acessibilidade).
  - Cada aula cita as anteriores ("lembra do maestro da aula 1"), para a playlist funcionar como curso.
- **Embasamento:** NIST SP 800-63B-4 (senhas), estudo da Microsoft de 2023 (99,22% menos invasões com duas etapas), Anuário Brasileiro de Segurança Pública 2026 (258 golpes por hora), Celular Seguro, Censo 2022 do IBGE. As fontes de cada aula estão no campo `checar` do job.
- **Seis cenas novas** em `cenas-tz.js`:
  - `tz-senha`
  - `tz-2fa`
  - `tz-permissoes`
  - `tz-bateria`
  - `tz-golpe`
  - `tz-acess`
- **Teste de regressão:** 202 quadros idênticos.
- **Validação:** as 9 aulas passaram na validação.
  - 25 a 26 cenas e cerca de 7 minutos cada.
  - Nenhum tipo de cena repete mais de 2 vezes seguidas.
  - Um quiz por aula.
  - Títulos com até 70 caracteres e 5 hashtags.
  - Miniaturas teal, com número explícito em cada uma.
- **Arrumação:** `job_tz01` tinha ficado na fila depois da montagem refeita; foi para `jobs/done`. Ele não seria renderizado de novo, porque já está no índice.

## 2026-12-20 (fim da noite) — A galeria apagou vídeos longos: causa e correção

- **O que aconteceu:**
  - As 9 aulas de fevereiro e março renderizaram, mas só 8 apareceram na galeria; a #13 (acessibilidade) sumiu.
  - Saíram da galeria e das Releases também os vídeos longos anteriores:
    - as 4 aulas de janeiro do Tecnologia do Zero;
    - as 4 quintas de janeiro;
    - o vídeo dos agentes de IA;
    - o vídeo das palavras-semente.
- **Causa:**
  - A galeria guardava no máximo 8 vídeos longos (`KEEP_LONG = 8`). Com 9 de uma vez, o mais antigo do lote e todos os anteriores foram podados.
  - A limpeza das Releases apaga tudo o que sai da galeria, então o mp4 completo foi junto.
- **Bug antigo encontrado junto:** a limpeza das Releases não reconhecia as miniaturas `_yt_b` e `_yt_c` e as apagava como "fora da galeria". Por isso as variantes B e C nunca ficavam nas Releases.
- **Correção:**
  - `KEEP_LONG` passou a 40 (cerca de 2 GB nas Releases, abaixo do teto de 3 GB). O limite `KEEP` agora vale só para os curtos.
  - Quando a branch `renders` passa de 400 MB, a poda apaga primeiro só a prévia leve (`_web.mp4`) dos longos mais antigos. O vídeo continua na galeria, tocando direto das Releases.
  - Um longo nunca mais é apagado por falta de espaço na branch.
  - `limpar-releases.mjs` agora reconhece `_yt_b` e `_yt_c`.
  - Simulação com 45 longos e 30 curtos: ficaram 40 longos e 25 curtos, com a branch em 98 MB num teto de teste de 100 MB.
  - Regressão do Guru: 202 quadros idênticos.
- **Recuperação:** voltaram para a fila e renderizam de novo:
  - a aula 13;
  - as aulas 1 a 4.

  As quintas de janeiro não voltaram, porque o Robert já tinha programado todas no YouTube. O vídeo dos agentes e o das palavras-semente só voltam se ele pedir.

## 2026-12-22 — Corte nos vídeos horizontais (telão 16:9)

- **O problema:** o Robert mandou prints do vídeo "Três trabalhos, um time". Nos diagramas de 4 passos ("O caminho do cachorro", "Como chega um cliente"), o 4º passo saía cortado na borda de baixo do telão.
- **Causa:** vários layouts foram desenhados para a área do vídeo vertical, que tem 1190 px de altura. No 16:9 a cena cabe num telão de 952 px. O `svg-diagram` calculava o espaço com 1160 px fixos, então com 4 ou 5 nós passava da borda.
- **Auditoria:** criei `renderer/scripts/auditoria-telao.mjs`. Ele abre cada cena perto do fim e mede o que sai do telão.
  - Rodei nos 73 vídeos 16:9 já feitos.
  - Achei corte em 13 cenas de 11 vídeos:
    - `svg-diagram` com 4 nós em 8 vídeos, incluindo o "Três trabalhos, um time";
    - `timeline` com itens compridos nas aulas 10 e 11;
    - `ranking` com "1.000.000.000.000 bytes" na aula 3.
- **Correção (só no 16:9; o vertical não muda nem um pixel, a regressão confirmou 202 quadros idênticos):**
  - `svg-diagram`: área calculada para o telão de 952 px. Os nós ficam mais baixos (150 px, ou 130 px com 5 nós) e a fonte se ajusta a eles.
  - Rede de segurança geral (`fitTelao`): depois de montar cada cena, o renderizador mede a altura real do conteúdo, sem as animações, e a largura que transborda. Se não couber, reduz o conteúdo com zoom, recentraliza e nada corta.
  - `ranking`: mede com o número final, que é o maior; antes media com "0", porque a contagem começa do zero.
- **Resultado:** auditoria de novo nos 73 vídeos: 0 cortes. O zoom só entrou em 5 cenas, entre 0,78 e 0,97.
- **Renderizar de novo (como `_v2`):** "Três trabalhos, um time" e as aulas 3, 10 e 11 do Tecnologia do Zero. Os vídeos antigos com o mesmo defeito já foram publicados e ficam como estão, salvo se o Robert pedir.

## 22/12 (noite) — barras da "escada dos bytes"

Robert viu que só a primeira barra enchia. Não era falha de animação: a barra era proporcional ao número e o gigabyte é mil vezes menor que o terabyte (0,1% de barra). Correção no `ranking`: quando a diferença entre o maior e o menor é de mil vezes ou mais, as barras viram degraus (25%, 50%, 75%, 100%). Aula 3 renderizada de novo como `_v3`. Regressão do Guru: 202 quadros idênticos.
