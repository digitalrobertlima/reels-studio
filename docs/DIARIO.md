# Diário do Reels Studio

Registro do que foi feito e decidido, para ninguém precisar lembrar de cabeça.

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
