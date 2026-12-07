# Conectar a sua própria IA ao Reels Studio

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
