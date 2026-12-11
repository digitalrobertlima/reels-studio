# Conexões de IA do Reels Studio

O roteiro automático (botão **✨ Vídeo completo com IA**) funciona com **qualquer uma destas IAs**. Conecte uma ou várias:
se a primeira falhar (limite de uso, fora do ar), o app tenta a próxima sozinho.

| IA | Segredos no GitHub | Observação |
|---|---|---|
| **Seu servidor** (VPS com Ollama, LM Studio, vLLM…) ou serviços compatíveis (OpenRouter, Groq, DeepSeek…) | `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY` | passo a passo do Oracle abaixo |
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
Funciona com o seu servidor (ex.: Oracle Cloud Always Free) ou com qualquer serviço.
Se você também tiver a chave do Gemini, a sua IA é usada primeiro e o Gemini fica de reserva.

## O que conectar no GitHub (Settings → Secrets and variables → Actions → New repository secret)
| Segredo | Exemplo | Obrigatório |
|---|---|---|
| `LLM_BASE_URL` | `https://129-146-10-20.sslip.io/v1` | sim |
| `LLM_MODEL` | `qwen2.5:7b` | sim |
| `LLM_API_KEY` | uma senha longa que só você sabe | recomendado |

Depois: no app, ⚙ → **Recursos avançados** ligado → aba **Pesquisa** → **✨ Vídeo completo com IA**.

## Passo a passo no Oracle Cloud (Ubuntu, ARM com 24 GB) — Ollama + Caddy (HTTPS com senha)
1. **Instale o Ollama** (no terminal do servidor):
   `curl -fsSL https://ollama.com/install.sh | sh`
2. **Baixe um modelo bom em português que cabe no servidor:**
   `ollama pull qwen2.5:7b`  (≈ 5 GB; mais rápido: `qwen2.5:3b`; mais caprichado e mais lento: `qwen2.5:14b`)
3. **Teste:** `ollama run qwen2.5:7b "Diga oi em uma frase"`
4. **Abra as portas 80 e 443:**
   - No painel da Oracle: Networking → Virtual Cloud Networks → a sua VCN → Security List → *Add Ingress Rules*: origem `0.0.0.0/0`, portas `80` e `443` (TCP).
   - No servidor: `sudo iptables -I INPUT 6 -p tcp -m multiport --dports 80,443 -j ACCEPT && sudo netfilter-persistent save`
5. **Instale o Caddy** (cria o HTTPS sozinho): `sudo apt install -y caddy`
6. **Escreva o arquivo** `sudo nano /etc/caddy/Caddyfile` (troque o IP e a senha):
   ```
   129-146-10-20.sslip.io {
     @ok header Authorization "Bearer TROQUE-POR-UMA-SENHA-LONGA"
     handle @ok {
       reverse_proxy localhost:11434
     }
     respond "nao autorizado" 401
   }
   ```
   (o endereço é o IP do servidor com traços no lugar dos pontos + `.sslip.io`)
7. **Ligue:** `sudo systemctl restart caddy`
8. **Teste de fora:**
   `curl https://129-146-10-20.sslip.io/v1/models -H "Authorization: Bearer TROQUE-POR-UMA-SENHA-LONGA"`
9. **Cadastre no GitHub:** `LLM_BASE_URL` = `https://129-146-10-20.sslip.io/v1`, `LLM_MODEL` = `qwen2.5:7b`, `LLM_API_KEY` = a mesma senha.

## O que esperar
- Num processador ARM sem placa de vídeo, um modelo de 7B escreve uns 5 a 10 "pedaços de palavra" por segundo: um Short leva uns 2 a 4 minutos, um vídeo longo uns 8 a 15 minutos. O GitHub espera até 45 minutos.
- A qualidade de um 7B é menor que a do Gemini: confira os roteiros. Os dados continuam vindo da pesquisa (a IA não inventa números: o app usa o briefing e os gráficos buscam a série real).
- Segurança: nunca deixe a porta 11434 do Ollama aberta para a internet; o acesso passa só pelo Caddy, com a senha.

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
