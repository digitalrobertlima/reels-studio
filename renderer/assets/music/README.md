# Trilha sonora (opcional)

Coloque aqui arquivos `.mp3`, `.m4a`, `.wav`, `.ogg` ou `.flac` **que você tem direito de usar**
(ex.: músicas sem direitos autorais da Biblioteca de Áudio do YouTube ou Pixabay Music).

- `music: "auto"` no job → usa o primeiro arquivo em ordem alfabética.
- `music: "nome-do-arquivo.mp3"` → usa aquele arquivo.
- `music: "none"` → sem trilha.

A música entra a 32% do volume e abaixa sozinha enquanto a narração fala (auto-ducking via
`sidechaincompress` do FFmpeg), voltando nas pausas. Ela é repetida em loop se for mais curta que o vídeo.
