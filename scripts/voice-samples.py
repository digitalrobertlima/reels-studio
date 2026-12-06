#!/usr/bin/env python3
"""Gera amostras curtas das vozes neurais (edge-tts) para o botão "Ouvir" do app.
Nunca falha o deploy: se o edge-tts estiver bloqueado, só avisa."""
import asyncio, sys, pathlib
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != "--gemini" else "_site/samples")
TEXT = "Oi! Essa é a voz que vai narrar o seu vídeo. Sabe por que o pastel estoura na fritura? Eu te explico em trinta segundos."
VOICES = ["pt-BR-AntonioNeural", "pt-BR-FranciscaNeural", "pt-BR-ThalitaMultilingualNeural", "en-US-AndrewMultilingualNeural", "en-US-AvaMultilingualNeural", "en-US-BrianMultilingualNeural", "en-US-EmmaMultilingualNeural", "fr-FR-VivienneMultilingualNeural", "fr-FR-RemyMultilingualNeural", "de-DE-SeraphinaMultilingualNeural", "de-DE-FlorianMultilingualNeural", "it-IT-GiuseppeMultilingualNeural", "en-AU-WilliamMultilingualNeural"]

async def main():
    import edge_tts
    OUT.mkdir(parents=True, exist_ok=True)
    ok = 0
    for v in VOICES:
        try:
            await edge_tts.Communicate(TEXT, v, rate="+6%").save(str(OUT / f"{v}.mp3"))
            ok += 1; print(f"[samples] ok {v}")
        except Exception as e:
            print(f"[samples] aviso: {v}: {e}")
    print(f"[samples] {ok}/{len(VOICES)} amostras")

def gemini(out):
    """Amostras das vozes do Gemini (cacheadas entre deploys para não gastar a cota grátis)."""
    import os, time
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "renderer"))
    import tts_engine as T
    if not os.environ.get("GEMINI_API_KEY"):
        print("[samples] sem GEMINI_API_KEY: pulando vozes do Gemini"); return
    out.mkdir(parents=True, exist_ok=True)
    for v in ["Sadaltager", "Charon", "Algenib", "Achird", "Puck", "Gacrux", "Sulafat", "Kore", "Vindemiatrix"]:
        f = out / f"gemini-{v}.wav"
        if f.exists() and f.stat().st_size > 8000:
            continue
        try:
            T.gemini_scene(TEXT, v, 6, f); print(f"[samples] ok gemini {v}"); time.sleep(7)
        except Exception as e:
            print(f"[samples] aviso gemini {v}: {str(e)[:200]}")

if len(sys.argv) > 2 and sys.argv[1] == "--gemini":
    gemini(pathlib.Path(sys.argv[2]))
    sys.exit(0)

try:
    asyncio.run(main())
except Exception as e:
    print(f"[samples] aviso: {e}")
