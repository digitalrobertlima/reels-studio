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


def normalize(src: Path, dst: Path) -> None:
    """Qualquer formato → WAV 48k mono s16, com silêncio das pontas aparado."""
    trim = (
        "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,"
        "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse"
    )
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", trim, "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", str(dst)])


def parse_rate(rate: str | None) -> int:
    try:
        return int(str(rate or "+0%").replace("%", "").replace("+", ""))
    except ValueError:
        return 0


def strip_marks(text: str) -> str:
    return (text or "").replace("*", "").strip()


# ---------------------------------------------------------------- edge-tts
async def _edge_one(text: str, voice: str, rate: str, out_mp3: Path) -> None:
    import edge_tts  # import tardio: só exige o pacote se for usar

    comm = edge_tts.Communicate(text, voice, rate=rate)
    await comm.save(str(out_mp3))
    if not out_mp3.exists() or out_mp3.stat().st_size < 1000:
        raise RuntimeError("edge-tts não retornou áudio")


def edge_scene(text: str, voice: str, rate: str, out_mp3: Path, attempts: int = 4) -> None:
    delay = 2.0
    last = None
    for i in range(1, attempts + 1):
        try:
            asyncio.run(_edge_one(text, voice, rate, out_mp3))
            return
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


# ---------------------------------------------------------------- pipeline
def synth_all(job: dict, out: Path, engine: str) -> str:
    scenes = job["scenes"]
    voice = job.get("voice") or "pt-BR-AntonioNeural"
    if voice not in EDGE_VOICES:
        voice = "pt-BR-AntonioNeural"
    rate_pct = max(-50, min(50, parse_rate(job.get("rate"))))
    rate = f"{rate_pct:+d}%"

    order = {"auto": ["edge", "piper"], "edge": ["edge"], "piper": ["piper"], "silent": ["silent"]}[engine]
    errors = []
    for eng in order:
        try:
            log(f"motor: {eng} (voz {voice}, rate {rate})")
            piper = PiperEngine(piper_model_path(PIPER_VOICE_FOR.get(voice, PIPER_DEFAULT)), rate_pct) if eng == "piper" else None
            for i, sc in enumerate(scenes):
                text = strip_marks(sc.get("text", ""))
                if not text:
                    raise ValueError(f"cena {i + 1} sem texto de narração")
                raw = out / f"raw_{i:03d}.{'mp3' if eng == 'edge' else 'wav'}"
                if eng == "edge":
                    edge_scene(text, voice, rate, raw)
                    time.sleep(0.4)  # gentileza com o serviço → menos 403
                elif eng == "piper":
                    piper.synth(text, raw)
                else:
                    silent_scene(text, rate_pct, raw)
                if eng == "silent":
                    shutil.copy(raw, out / f"scene_{i:03d}.wav")
                else:
                    normalize(raw, out / f"scene_{i:03d}.wav")
                raw.unlink(missing_ok=True)
                log(f"  cena {i + 1}/{len(scenes)} ok")
            return eng
        except Exception as e:
            errors.append(f"{eng}: {e}")
            log(f"motor {eng} falhou → {e}")
            for f in out.glob("scene_*.wav"):
                f.unlink()
    raise RuntimeError("todos os motores de TTS falharam:\n" + "\n".join(errors))


def build_timeline(job: dict, out: Path, engine: str) -> dict:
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
    ap.add_argument("--engine", default=os.environ.get("TTS_ENGINE", "auto"), choices=["auto", "edge", "piper", "silent"])
    a = ap.parse_args()

    job = json.loads(Path(a.job).read_text(encoding="utf-8"))
    if not job.get("scenes"):
        raise SystemExit("job sem cenas")
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    engine = synth_all(job, out, a.engine)
    tl = build_timeline(job, out, engine)
    (out / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"ok: {len(tl['scenes'])} cenas, {tl['total_ms'] / 1000:.2f}s, motor {engine}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
