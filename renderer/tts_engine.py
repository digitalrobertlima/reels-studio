#!/usr/bin/env python3
"""
Reels Studio — narração por cena com cascata de TTS e timeline determinística.

Uso:
  python renderer/tts_engine.py <job.json> <pasta_saida> [--engine auto|edge|piper|silent]

Saída (na pasta):
  scene_000.wav ...   áudio normalizado de cada cena (48 kHz, mono, 16 bits)
  narration.wav       todas as cenas concatenadas com pausas exatas
  timeline.json       start_ms / end_ms / duration_ms de cada cena

Cascata (decidida para o vídeo INTEIRO, para a voz nunca mudar no meio):
  1. edge-tts (vozes neurais pt-BR) com retry exponencial
  2. Piper TTS (offline, modelo pt_BR baixado/cacheado pelo workflow)
  3. 'silent' só existe para testes locais (gera silêncio com duração estimada)

A sincronia é matemática: cada clipe é convertido para PCM 48 kHz e a timeline
é calculada em AMOSTRAS (não em segundos arredondados). ffprobe confere o resultado.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import random
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path

SR = 48_000
LEAD_IN_MS = 350     # respiro antes da primeira fala (entrada do título)
TAIL_MS = 900        # respiro no final (última animação termina)

EDGE_VOICES = {
    "pt-BR-AntonioNeural",
    "pt-BR-FranciscaNeural",
    "pt-BR-ThalitaMultilingualNeural",
    "en-US-AndrewMultilingualNeural",
    "en-US-AvaMultilingualNeural",
    "en-US-BrianMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "fr-FR-VivienneMultilingualNeural",
    "fr-FR-RemyMultilingualNeural",
    "de-DE-SeraphinaMultilingualNeural",
    "de-DE-FlorianMultilingualNeural",
    "it-IT-GiuseppeMultilingualNeural",
    "en-AU-WilliamMultilingualNeural",
}  # multilíngues: falam português a partir do texto (sotaque pode variar)
# Piper não tem voz feminina pt_BR oficial; todas mapeiam para modelos masculinos.
PIPER_VOICE_FOR = {
    "pt-BR-AntonioNeural": "pt_BR-faber-medium",
    "pt-BR-FranciscaNeural": "pt_BR-faber-medium",
}
PIPER_DEFAULT = "pt_BR-faber-medium"


def log(*a):
    print("[tts]", *a, flush=True)


def run(cmd: list[str]) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"falhou: {' '.join(cmd)}\n{r.stderr[-2000:]}")
    return r.stdout


def ffprobe_ms(path: Path) -> float:
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)])
    return float(out.strip()) * 1000.0


THR = int(32768 * 10 ** (-50 / 20))  # -50 dBFS


def normalize(src: Path, dst: Path) -> float:
    """Qualquer formato → WAV 48k mono s16, com silêncio das pontas aparado.
    Devolve quantos ms foram cortados do início (para alinhar os tempos das palavras)."""
    import array
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-f", "s16le", "-ar", str(SR), "-ac", "1", "-"], capture_output=True)
    if raw.returncode != 0 or not raw.stdout:
        raise RuntimeError(f"ffmpeg não decodificou {src.name}: {raw.stderr[-500:]!r}")
    a = array.array("h"); a.frombytes(raw.stdout[: len(raw.stdout) // 2 * 2])
    n = len(a)
    i = 0
    while i < n and abs(a[i]) <= THR:
        i += 1
    j = n - 1
    while j > i and abs(a[j]) <= THR:
        j -= 1
    if i >= n:  # tudo silêncio
        i, j = 0, n - 1
    start = max(0, i - int(SR * 0.02))
    end = min(n, j + 1 + int(SR * 0.05))
    with wave.open(str(dst), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(a[start:end].tobytes())
    return start * 1000.0 / SR


def parse_rate(rate: str | None) -> int:
    try:
        return int(str(rate or "+0%").replace("%", "").replace("+", ""))
    except ValueError:
        return 0


def strip_marks(text: str) -> str:
    return (text or "").replace("*", "").strip()


# ---------------------------------------------------------------- edge-tts
async def _edge_one(text: str, voice: str, rate: str, out_mp3: Path) -> list:
    import edge_tts  # import tardio: só exige o pacote se for usar

    try:
        comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    except TypeError:  # versões antigas: já mandavam WordBoundary por padrão
        comm = edge_tts.Communicate(text, voice, rate=rate)
    words, audio = [], bytearray()
    async for ch in comm.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            s0 = ch["offset"] / 10_000
            words.append({"w": ch["text"], "s": round(s0, 1), "e": round(s0 + ch["duration"] / 10_000, 1)})
    out_mp3.write_bytes(bytes(audio))
    if len(audio) < 1000:
        raise RuntimeError("edge-tts não retornou áudio")
    return words


def edge_scene(text: str, voice: str, rate: str, out_mp3: Path, attempts: int = 4) -> list:
    delay = 2.0
    last = None
    for i in range(1, attempts + 1):
        try:
            return asyncio.run(_edge_one(text, voice, rate, out_mp3))
        except Exception as e:  # 403 do WebSocket, NoAudioReceived, timeout...
            last = e
            msg = f"{type(e).__name__}: {e}"
            log(f"edge-tts tentativa {i}/{attempts} falhou → {msg[:200]}")
            if "403" in msg and i >= 2:
                break  # 403 repetido = bloqueio por IP/limite; não adianta insistir
            time.sleep(delay + random.uniform(0, 1))
            delay *= 2
    raise RuntimeError(f"edge-tts indisponível: {last}")


# ---------------------------------------------------------------- Piper
def piper_model_path(name: str) -> Path:
    base = Path(os.environ.get("PIPER_VOICES_DIR", Path.home() / ".cache" / "piper-voices"))
    p = base / f"{name}.onnx"
    if not p.exists():
        raise FileNotFoundError(f"modelo Piper ausente: {p} (o workflow baixa em PIPER_VOICES_DIR)")
    return p


class PiperEngine:
    def __init__(self, model: Path, rate_pct: int):
        self.model = model
        # length_scale > 1 = mais lento. +10% de velocidade ≈ 1/1.10
        self.length_scale = 1.0 / (1.0 + rate_pct / 100.0) if rate_pct > -90 else 1.0
        self.voice = None
        try:
            from piper import PiperVoice  # piper-tts >= 1.3 (OHF-Voice/piper1-gpl)

            self.voice = PiperVoice.load(str(model))
        except Exception as e:
            log(f"API Python do Piper indisponível ({e}); usando a CLI")

    def synth(self, text: str, out_wav: Path) -> None:
        if self.voice is not None:
            try:
                from piper import SynthesisConfig

                cfg = SynthesisConfig(length_scale=self.length_scale)
                with wave.open(str(out_wav), "wb") as wf:
                    self.voice.synthesize_wav(text, wf, syn_config=cfg)
                return
            except Exception as e:
                log(f"Piper API falhou ({e}); tentando CLI")
        exe = shutil.which("piper") or None
        cmd = [exe] if exe else [sys.executable, "-m", "piper"]
        cmd += ["-m", str(self.model), "-f", str(out_wav), "--length-scale", f"{self.length_scale:.3f}", "--", text]
        run(cmd)


# ---------------------------------------------------------------- silent (teste)
def silent_scene(text: str, rate_pct: int, out_wav: Path) -> None:
    words = max(1, len(text.split()))
    ms = max(1200, int(words / 2.6 * 1000 / (1 + rate_pct / 100)) + 250)
    n = int(SR * ms / 1000)
    with wave.open(str(out_wav), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"\x00\x00" * n)


# ---------------------------------------------------------------- Google Gemini TTS (precisa de GEMINI_API_KEY)
# Vozes prontas do Gemini (falam português a partir do texto). Gênero só para escolher a reserva do edge-tts.
GEMINI_VOICES = {
    "Sadaltager": "m", "Charon": "m", "Algenib": "m", "Puck": "m", "Achird": "m", "Rasalgethi": "m", "Iapetus": "m",
    "Orus": "m", "Fenrir": "m", "Enceladus": "m", "Umbriel": "m", "Algieba": "m", "Alnilam": "m", "Schedar": "m",
    "Zubenelgenubi": "m", "Sadachbia": "m",
    "Gacrux": "f", "Sulafat": "f", "Kore": "f", "Vindemiatrix": "f", "Aoede": "f", "Leda": "f", "Zephyr": "f",
    "Callirrhoe": "f", "Autonoe": "f", "Despina": "f", "Erinome": "f", "Laomedeia": "f", "Achernar": "f", "Pulcherrima": "f",
}
GEMINI_MODELS = [m for m in os.environ.get("GEMINI_TTS_MODELS", "gemini-2.5-flash-preview-tts,gemini-3.1-flash-tts-preview").split(",") if m]
GEMINI_STYLE = ("Read the following text aloud in Brazilian Portuguese, exactly as written, as the narrator of a short educational video: "
                "warm, wise, confident and didactic, natural conversational rhythm{pace}. Text:")


def gemini_voice(voice: str) -> str | None:
    if voice.startswith("gemini:"):
        v = voice.split(":", 1)[1]
        return v if v in GEMINI_VOICES else None
    return None


def gemini_scene(text: str, voice: str, rate_pct: int, out_wav: Path, style: str = "") -> None:
    import base64, re, urllib.request, urllib.error
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("GEMINI_API_KEY ausente")
    pace = ", slightly fast pace" if rate_pct >= 5 else (", calm pace" if rate_pct <= -5 else "")
    prompt = (style.strip() + "\n" if style.strip() else "") + GEMINI_STYLE.format(pace=pace) + "\n" + text
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    last = None
    for model in GEMINI_MODELS:
        for attempt in range(1, 5):
            req = urllib.request.Request(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key}, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    j = json.loads(r.read())
                part = next(p for c in j.get("candidates", []) for p in c.get("content", {}).get("parts", []) if "inlineData" in p)
                data = base64.b64decode(part["inlineData"]["data"])
                mime = part["inlineData"].get("mimeType", "")
                if data[:4] == b"RIFF":
                    out_wav.write_bytes(data)
                else:  # PCM 16 bits cru (audio/L16;rate=24000)
                    m = re.search(r"rate=(\d+)", mime)
                    with wave.open(str(out_wav), "wb") as w:
                        w.setnchannels(1); w.setsampwidth(2); w.setframerate(int(m.group(1)) if m else 24000)
                        w.writeframes(data)
                if out_wav.stat().st_size < 4000:
                    raise RuntimeError("áudio vazio")
                return
            except urllib.error.HTTPError as e:
                msg = e.read().decode("utf-8", "ignore")[:600]
                last = f"{model} HTTP {e.code}: {msg}"
                if e.code == 429:
                    m = re.search(r'"retryDelay":\s*"(\d+)', msg)
                    wait = min(65, int(m.group(1)) + 2) if m else 20 * attempt
                    if "PerDay" in msg or "per day" in msg.lower():
                        log(f"gemini: cota diária esgotada em {model}")
                        break
                    log(f"gemini: limite por minuto, esperando {wait}s")
                    time.sleep(wait)
                    continue
                if e.code in (500, 502, 503, 504):
                    time.sleep(4 * attempt)
                    continue
                break  # 400/403/404: modelo indisponível → próximo modelo
            except Exception as e:
                last = f"{model}: {type(e).__name__}: {e}"
                time.sleep(3 * attempt)
    raise RuntimeError(f"gemini TTS falhou: {last}")


# ---------------------------------------------------------------- tempos das palavras (quando o motor não informa)
def estimate_words(text: str, wav_path: Path) -> list:
    """Distribui as palavras só pelos trechos com voz (pausas de vírgula/ponto ficam de fora)."""
    import array
    with wave.open(str(wav_path), "rb") as w:
        a = array.array("h"); a.frombytes(w.readframes(w.getnframes()))
    hop = SR // 100  # quadros de 10 ms
    env = [max((abs(x) for x in a[k:k + hop:8]), default=0) for k in range(0, len(a), hop)]
    if not env:
        return []
    ref = sorted(env)[int(len(env) * 0.9)] or 1
    voiced = [i for i, e in enumerate(env) if e > ref * 0.12] or list(range(len(env)))
    toks = [t for t in text.split() if t.strip()]
    wts = [max(1, len(re_word(t))) + 1 for t in toks]
    tot = sum(wts) or 1
    out, acc = [], 0
    for t, wt in zip(toks, wts):
        a0, acc = acc / tot, acc + wt
        a1 = acc / tot
        i0 = voiced[min(len(voiced) - 1, int(a0 * len(voiced)))]
        i1 = voiced[min(len(voiced) - 1, max(0, int(a1 * len(voiced)) - 1))]
        out.append({"w": re_word(t) or t, "s": i0 * 10.0, "e": max(i0 + 1, i1 + 1) * 10.0})
    return out


def re_word(t: str) -> str:
    import re
    return re.sub(r"^[^\w]+|[^\w]+$", "", t)


# ---------------------------------------------------------------- pipeline
def synth_all(job: dict, out: Path, engine: str) -> tuple:
    scenes = job["scenes"]
    voice = job.get("voice") or "pt-BR-AntonioNeural"
    gvoice = gemini_voice(voice)
    if gvoice:  # reserva do Gemini: voz neural do edge-tts do mesmo gênero
        edge_voice = "pt-BR-FranciscaNeural" if GEMINI_VOICES[gvoice] == "f" else "pt-BR-AntonioNeural"
    else:
        edge_voice = voice if voice in EDGE_VOICES else "pt-BR-AntonioNeural"
    rate_pct = max(-50, min(50, parse_rate(job.get("rate"))))
    rate = f"{rate_pct:+d}%"

    order = {"auto": ["edge", "piper"], "edge": ["edge"], "piper": ["piper"], "silent": ["silent"], "gemini": ["gemini", "edge", "piper"]}[engine]
    if gvoice and engine == "auto" and os.environ.get("GEMINI_API_KEY"):
        order = ["gemini"] + order
    elif gvoice and engine == "auto":
        log("voz do Gemini escolhida, mas o segredo GEMINI_API_KEY não existe → usando a voz neural de reserva")
    errors = []
    for eng in order:
        try:
            log(f"motor: {eng} (voz {gvoice if eng == 'gemini' else edge_voice}, rate {rate})")
            piper = PiperEngine(piper_model_path(PIPER_VOICE_FOR.get(edge_voice, PIPER_DEFAULT)), rate_pct) if eng == "piper" else None
            all_words = []
            for i, sc in enumerate(scenes):
                if sc.get("layout") == "intro":  # vinheta do canal: silêncio (a trilha de cinema faz o som)
                    n = round(SR * max(800, min(8000, int(sc.get("hold_ms", 4200)))) / 1000)
                    with wave.open(str(out / f"scene_{i:03d}.wav"), "wb") as w:
                        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(b"\x00\x00" * n)
                    all_words.append([])
                    log(f"  cena {i + 1}/{len(scenes)} = intro ({n * 1000 // SR} ms)")
                    continue
                text = strip_marks(sc.get("text", ""))
                if not text:
                    raise ValueError(f"cena {i + 1} sem texto de narração")
                raw = out / f"raw_{i:03d}.{'mp3' if eng == 'edge' else 'wav'}"
                words = None
                if eng == "edge":
                    words = edge_scene(text, edge_voice, rate, raw)
                    time.sleep(0.4)  # gentileza com o serviço → menos 403
                elif eng == "gemini":
                    gemini_scene(text, gvoice, rate_pct, raw, job.get("voice_style", ""))
                elif eng == "piper":
                    piper.synth(text, raw)
                else:
                    silent_scene(text, rate_pct, raw)
                dst = out / f"scene_{i:03d}.wav"
                if eng == "silent":
                    shutil.copy(raw, dst); cut = 0.0
                else:
                    cut = normalize(raw, dst)
                raw.unlink(missing_ok=True)
                with wave.open(str(dst), "rb") as w:
                    dur = w.getnframes() * 1000.0 / SR
                if words:  # tempos do próprio motor, alinhados ao corte do silêncio inicial
                    words = [{"w": x["w"], "s": round(max(0.0, x["s"] - cut), 1), "e": round(min(dur, max(0.0, x["e"] - cut)), 1)} for x in words]
                else:
                    words = estimate_words(text, dst)
                all_words.append(words)
                log(f"  cena {i + 1}/{len(scenes)} ok ({len(words)} palavras marcadas)")
            return eng, all_words
        except Exception as e:
            errors.append(f"{eng}: {e}")
            log(f"motor {eng} falhou → {e}")
            for f in out.glob("scene_*.wav"):
                f.unlink()
    raise RuntimeError("todos os motores de TTS falharam:\n" + "\n".join(errors))


def build_timeline(job: dict, out: Path, engine: str, words: list | None = None) -> dict:
    pause_ms = int(job.get("pause_ms", 250))
    pause_n = round(SR * pause_ms / 1000)
    lead_n = round(SR * LEAD_IN_MS / 1000)
    tail_n = round(SR * TAIL_MS / 1000)

    pcm = bytearray(b"\x00\x00" * lead_n)
    cursor = lead_n
    scenes = []
    for i, _ in enumerate(job["scenes"]):
        f = out / f"scene_{i:03d}.wav"
        with wave.open(str(f), "rb") as w:
            assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, f"formato inesperado em {f}"
            n = w.getnframes()
            data = w.readframes(n)
        probe = ffprobe_ms(f)
        start = cursor
        pcm += data
        cursor += n
        scenes.append({
            "index": i,
            "start_ms": round(start * 1000 / SR, 3),
            "end_ms": round(cursor * 1000 / SR, 3),
            "duration_ms": round(n * 1000 / SR, 3),
            "audio_ms": round(n * 1000 / SR, 3),
            "ffprobe_ms": round(probe, 1),
            "words": (words[i] if words and i < len(words) else []),
        })
        if i < len(job["scenes"]) - 1:
            pcm += b"\x00\x00" * pause_n
            cursor += pause_n
    pcm += b"\x00\x00" * tail_n
    cursor += tail_n

    with wave.open(str(out / "narration.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(bytes(pcm))

    total_ms = round(cursor * 1000 / SR, 3)

    # energia da voz a 30 fps (0..99) → boca do apresentador sincronizada com a fala
    import array, math
    smp = array.array("h"); smp.frombytes(bytes(pcm))
    hop = SR // 30
    env = []
    for k in range(0, len(smp), hop):
        win = smp[k:k + hop]
        env.append(math.sqrt(sum(x * x for x in win[::4]) / max(1, len(win[::4]))) if len(win) else 0.0)
    ref = sorted(env)[int(len(env) * 0.95)] if env else 1.0
    mouth = [min(99, int(99 * min(1.0, (e / ref) ** 0.8))) if ref > 0 else 0 for e in env]
    tl = {
        "fps": 30, "sample_rate": SR, "engine": engine,
        "pause_ms": pause_ms, "lead_in_ms": LEAD_IN_MS, "tail_ms": TAIL_MS,
        "total_ms": total_ms, "scenes": scenes, "mouth": mouth,
    }
    check = ffprobe_ms(out / "narration.wav")
    if abs(check - total_ms) > 5:
        raise RuntimeError(f"divergência de duração: ffprobe {check:.1f}ms vs timeline {total_ms:.1f}ms")
    if total_ms > 60_500:
        log(f"⚠ vídeo com {total_ms / 1000:.1f}s (> 60s). Reels/Shorts aceitam, mas considere encurtar.")
    return tl


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("job")
    ap.add_argument("out")
    ap.add_argument("--engine", default=os.environ.get("TTS_ENGINE", "auto"), choices=["auto", "edge", "piper", "silent", "gemini"])
    a = ap.parse_args()

    job = json.loads(Path(a.job).read_text(encoding="utf-8"))
    if not job.get("scenes"):
        raise SystemExit("job sem cenas")
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    engine, words = synth_all(job, out, a.engine)
    tl = build_timeline(job, out, engine, words)
    (out / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"ok: {len(tl['scenes'])} cenas, {tl['total_ms'] / 1000:.2f}s, motor {engine}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
