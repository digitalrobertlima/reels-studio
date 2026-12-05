# Trilha sonora

**Automático:** a cada render, o workflow roda `renderer/scripts/fetch-music.mjs`, que baixa do
[Openverse](https://openverse.org) até 2 trilhas por "clima" (`tech-`, `luxury-`, `data-`, `impact-`),
**somente licenças CC0 e domínio público** (não exigem atribuição, uso comercial liberado).
Os dados de cada faixa (título, autor, licença, link) ficam em `credits.json`. As faixas ficam em cache entre execuções.

**Trilha composta (garantida):** se não houver nenhuma faixa para o clima do tema, o render **compõe uma trilha original**
(`renderer/music-synth.mjs`: pad de acordes, baixo pulsante, ostinato e tambores tipo taiko), sem direitos autorais.

**Manual (opcional):** coloque aqui `.mp3`, `.m4a`, `.wav`, `.ogg` ou `.flac` que você tem direito de usar.
Seus arquivos nunca são apagados e valem como trilhas normais.

No job:
- `music: "auto"` → escolhe uma trilha do clima do tema (brutalist-tech→tech, editorial-luxury→luxury, cyber-data→data, kinetic-impact→impact), de forma estável pelo id do job.
- `music: "nome.mp3"` → usa aquele arquivo.
- `music: "none"` → sem trilha.

A música entra a 32% do volume e abaixa sozinha enquanto a narração fala (sidechaincompress).
