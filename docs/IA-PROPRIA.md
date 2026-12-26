# Conexões de IA do Reels Studio

O roteiro automático (botão **✨ Vídeo completo com IA**) funciona com **qualquer uma destas IAs**. Conecte uma ou várias:
se a primeira falhar (limite de uso, fora do ar), o app tenta a próxima sozinho.

| IA | Segredos no GitHub | Observação |
|---|---|---|
| **Seu servidor** (VPS com Ollama, LM Studio, vLLM…) ou serviços compatíveis (OpenRouter, Groq, DeepSeek…) | `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY` | VPS pela VPN WireGuard: veja abaixo |
| **Ollama Cloud** (servidores do Ollama, com limite de uso) | `OLLAMA_API_KEY` e, se quiser, `OLLAMA_MODEL` (padrão `gpt-oss:120b`) | chave em ollama.com → Settings → Keys |
| **Claude** (Anthropic) | `ANTHROPIC_API_KEY` e, se quiser, `ANTHROPIC_MODEL` (padrão `claude-sonnet-5-5`) | chave em console.anthropic.com |
| **ChatGPT** (OpenAI) | `OPENAI_API_KEY` e, se quiser, `OPENAI_MODEL` (padrão `gpt-5.5`) | chave em platform.openai.com |
| **Gemini** (Google, grátis) | `GEMINI_API_KEY` | chave em aistudio.google.com/apikey |

**Ordem de uso** (padrão): seu servidor → Ollama Cloud → Claude → ChatGPT → Gemini. Para mudar, crie o segredo `AI_ORDER`, por exemplo `claude,ollama,gemini`.

**Como cadastrar um segredo (passo a passo):**
1. Abra github.com/digitalrobertlima/reels-studio.
2. Toque em **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
3. Em *Name* escreva o nome exato (ex.: `OLLAMA_API_KEY`); em *Secret* cole a chave; toque em **Add secret**.
4. No app: ⚙ → **Recursos avançados** ligado → aba **Pesquisa** → **✨ Vídeo completo com IA**.

As chaves ficam só no GitHub (nunca no celular nem no código).

---

# Seu próprio servidor (VPS)

O app fala com **qualquer IA compatível com a API da OpenAI** (Ollama, llama.cpp, vLLM, LM Studio, OpenRouter, Groq…).
Se você também tiver a chave do Gemini, a sua IA é usada primeiro e o Gemini fica de reserva.

## Serviço pronto na internet (OpenRouter, Groq, DeepSeek…)
Cadastre `LLM_BASE_URL` (ex.: `https://openrouter.ai/api/v1`), `LLM_MODEL` e `LLM_API_KEY`. Nada mais.

## VPS própria: pela VPN WireGuard (recomendado, não abre porta de IA para a internet)
O GitHub Actions entra numa VPN com a sua VPS, fala com um "portão de API" que só existe dentro da VPN e sai.
**Não abra as portas 80/443 nem a 11434 para o mundo**: a IA ficaria acessível a qualquer robô da internet.

A VPS e o portão são montados pelo projeto [fortaleza-digital](https://github.com/digitalrobertlima/fortaleza-digital)
(plano `planos/2026-12-20-portao-de-api.md`, com o passo a passo completo). Do lado do Reels Studio você só cadastra:

| Tipo | Nome | Valor |
|---|---|---|
| Secret | `WG_PRIVATE_KEY` | chave privada WireGuard do Actions (gerada no seu aparelho) |
| Variable | `WG_SERVER_PUBLIC_KEY` | chave pública da VPS (não é segredo) |
| Variable | `WG_ENDPOINT` | `IP_DA_VPS:443` (UDP) |
| Variable | `WG_ADDRESS` | `10.8.0.10/32` |
| Secret | `LLM_BASE_URL` | `http://10.8.0.1:11435/v1` |
| Secret | `LLM_MODEL` | `fortaleza-e2b:latest` |
| Secret | `LLM_API_KEY` | token do portão (um por app) |

(Variables ficam em *Settings → Secrets and variables → Actions → aba Variables*.)

O que acontece em cada roteiro: o passo **Conectar à VPS** sobe o túnel e testa o portão. Se a VPS estiver desligada
ou a chave estiver errada, ele avisa e o app **passa sozinho para a próxima IA** (Ollama Cloud, Claude, ChatGPT, Gemini).
No fim o túnel é encerrado. Sem `WG_PRIVATE_KEY`, nada disso roda e o comportamento antigo continua.

## O que esperar
- Num processador ARM sem placa de vídeo, um modelo pequeno escreve poucos "pedaços de palavra" por segundo:
  um Short leva alguns minutos e um vídeo longo bem mais. O app espera até 40 minutos por resposta (`LLM_TIMEOUT_S`)
  e o fluxo todo até 2 horas. O limite antigo de 5 minutos do `fetch` do Node não vale para a IA própria.
- O prompt do roteirista tem uns 12 mil tokens. Use um modelo com contexto de 32 mil ou mais (o `fortaleza-agil` de 16 mil **não serve**).
- Modelos pequenos erram mais o formato JSON do roteiro. Rode antes o teste de fumaça (`scripts/teste_fumaca_llm.py`,
  no repositório da Fortaleza) e confira os roteiros. Os números continuam vindo da pesquisa, não da cabeça da IA.
- Segurança: nunca deixe a porta 11434 do Ollama aberta para a internet.

---

# IA no próprio celular (Gemma 4 E2B ou E4B)

Aba **Pesquisa** → cartão **📱 IA do celular**. A IA roda dentro do navegador do celular (WebGPU), sem servidor e sem chave.

| Modelo | Download (uma vez) | Para quê |
|---|---|---|
| **E2B** ⚡ | ~2,4 GB | mais rápido e leve; celulares com 6 GB de memória ou mais |
| **E4B** 🧠 | ~3,4 GB | mais esperto, porém mais lento e pesado; celulares com 8 GB ou mais |

**Passo a passo**
1. Use o **Chrome atualizado** (Android 12 ou mais novo) e conecte no **Wi-Fi**.
2. Ao abrir o app ele pergunta "Abrir a IA do celular?". Toque em **Ver e baixar** (ou abra a aba Pesquisa → 📱 IA do celular).
3. Escolha **E2B** ou **E4B** e toque em **Baixar**. Deixe o app aberto e a tela ligada. Se cair, toque em **Continuar**.
4. Quando terminar, toque em **Ligar a IA**.
5. Escreva o tema na pesquisa (de preferência rode a 🔎 pesquisa antes, para a IA usar números reais) e toque em **📱 Escrever roteiro com a IA do celular**.
6. O roteiro cai na aba **Roteiro**. Revise e gere o vídeo normalmente.

**Limites:** a IA do celular não pesquisa na internet, então os números vêm só do briefing da pesquisa. Ela é mais fraca que a IA do servidor ou do Gemini; sempre confira o roteiro. O download é feito uma vez e o modelo fica guardado no celular; dá para apagar pelo mesmo cartão.
Se o celular pedir, o app reabre em "modo protegido" sozinho (é normal). A IA do celular só ajuda a escrever o roteiro; o vídeo continua sendo renderizado no GitHub.

## 💬 Aba Conversar (a IA usa o app por você)
Com a IA do celular ligada, abra a aba **Conversar** e escreva do seu jeito, por exemplo: "faz um Short sobre inflação", "pesquisa o dólar de hoje", "gera os vídeos do dia para postar à noite".
- A IA entende o pedido e escolhe a ferramenta do app (pesquisar, escrever roteiro, mudar estilo/qualidade, guardar na fila, gerar vídeo, vídeos do dia, livro de ordens).
- **Antes de fazer qualquer coisa ela mostra "Vou fazer isto" e espera você tocar em Fazer.** Cancelar não muda nada.
- Ela só consulta o app (estado, estilos) sem pedir confirmação. Números e fatos vêm sempre da pesquisa do app, nunca da cabeça da IA.
- É uma opção a mais: tudo continua podendo ser feito manualmente nas outras abas.
