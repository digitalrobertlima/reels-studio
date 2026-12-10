# Como adicionar um personagem novo (apresentador)

O **Guru 3D** é o apresentador padrão. As apresentadoras humanas (Marina, Bia, Lia) foram descartadas e saíram do menu.
O app já está pronto para receber outros personagens, como o Guru, que você criar com o tempo.

## Passo a passo (personagem em formato VRM)
1. Crie o personagem (VRoid Studio, grátis, ou outro programa) e exporte em **.vrm**.
2. Dê um nome curto, só com letras minúsculas, números e hífen. Exemplo: `dona-flor.vrm`.
3. Coloque o arquivo na pasta `renderer/templates/models/` do repositório.
4. Em um pedido (job), use `"avatar": "dona-flor"` (o nome do arquivo sem `.vrm`).
5. Se o arquivo não existir, o vídeo usa o Guru 3D sozinho. Nada quebra.

## Personagem no estilo do Guru (arquivo .glb próprio)
O Guru usa um modelo `guru.glb` com regiões de braço, perna e túnica marcadas, e a animação é feita no código (`guru3d.js`).
Para um segundo personagem desse tipo, é preciso adaptar `guru3d.js` para ler outro arquivo e outras regiões. Faça isso junto comigo quando o modelo estiver pronto.

## Ajustes do Guru
- Braços em repouso: `BRACO_REPOUSO` em `renderer/templates/guru3d.js`. Números mais negativos fecham mais o braço junto ao corpo.
