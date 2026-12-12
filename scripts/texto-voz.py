#!/usr/bin/env python3
"""Texto → voz: lê os pedidos voz/req_<id>.json que ainda não têm resposta e gera voz/out_<id>.mp3.

Usa as mesmas vozes neurais do estúdio (edge-tts). Textos longos são quebrados em pedaços (por parágrafo e frase),
narrados um a um e juntados num mp3 só, com volume nivelado. Escreve voz/res_<id>.json com o resultado
(o app fica olhando esse arquivo).
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "renderer"))
import tts_engine as T  # noqa: E402

VOZ = Path("voz")
MAX_CHARS = 30000
KEEP = 20


def pedacos(texto: str, lim: int = 1600) -> list[str]:
    """Quebra em pedaços de até `lim` caracteres, sempre no fim de parágrafo ou de frase."""
    out: list[str] = []
    for par in re.split(r"\n\s*\n|\n", texto):
        par = par.strip()
        if not par:
            continue
        atual = ""
        for frase in re.split(r"(?<=[.!?…])\s+", par):
            while len(frase) > lim:  # frase gigante sem pontuação: corta no espaço
                c = frase.rfind(" ", 0, lim)
                corte = c if c > 0 else lim
                if len(atual) + corte > lim and atual:
                    out.append(atual.strip()); atual = ""
                out.append(frase[:corte].strip()); frase = frase[corte:].strip()
            if len(atual) + len(frase) + 1 > lim and atual:
                out.append(atual.strip()); atual = ""
            atual = f"{atual} {frase}".strip()
        if atual:
            out.append(atual.strip())
    return [p for p in out if re.search(r"\w", p)]


def processa(req_path: Path) -> dict:
    req = json.loads(req_path.read_text(encoding="utf-8"))
    rid = re.sub(r"[^a-zA-Z0-9_-]", "", str(req.get("id") or req_path.stem.removeprefix("req_")))[:40]
    texto = T.strip_marks(str(req.get("texto") or ""))
    texto = re.sub(r"[ \t]+", " ", texto).strip()[:MAX_CHARS]
    if len(texto) < 3:
        return {"ok": False, "id": rid, "erro": "O texto está vazio."}
    voz = str(req.get("voz") or "pt-BR-AntonioNeural")
    if voz not in T.EDGE_VOICES:
        voz = "pt-BR-AntonioNeural"
    try:
        vel = max(-50, min(60, int(float(req.get("velocidade") or 0))))
    except ValueError:
        vel = 0
    rate = f"{vel:+d}%"
    partes = pedacos(texto)
    T.log(f"voz {voz} rate {rate}: {len(texto)} caracteres em {len(partes)} pedaços")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        lista = []
        for i, p in enumerate(partes):
            f = tmp / f"p{i:03d}.mp3"
            T.edge_scene(p, voz, rate, f)
            lista.append(f)
        (tmp / "lista.txt").write_text("".join(f"file '{f}'\n" for f in lista), encoding="utf-8")
        out = VOZ / f"out_{rid}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(tmp / "lista.txt"),
                        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-ac", "1", "-b:a", "64k", str(out)], check=True)
    dur = T.ffprobe_ms(out) / 1000
    return {"ok": True, "id": rid, "titulo": str(req.get("titulo") or "")[:80], "voz": voz, "velocidade": vel,
            "caracteres": len(texto), "duracao_s": round(dur, 1), "bytes": out.stat().st_size, "em": int(time.time())}


def main() -> int:
    VOZ.mkdir(exist_ok=True)
    feitos = 0
    for req in sorted(VOZ.glob("req_*.json")):
        rid = req.stem.removeprefix("req_")
        res = VOZ / f"res_{rid}.json"
        if res.exists():
            continue
        try:
            r = processa(req)
        except Exception as e:  # noqa: BLE001
            r = {"ok": False, "id": rid, "erro": str(e)[:300]}
        res.write_text(json.dumps(r, ensure_ascii=False), encoding="utf-8")
        T.log(f"{rid}: {'ok' if r['ok'] else 'ERRO ' + r.get('erro', '')}")
        feitos += 1
    # guarda só as 20 vozes mais recentes (o repositório nunca passa de 1 GB)
    antigos = sorted(VOZ.glob("res_*.json"), key=lambda p: p.stat().st_mtime, reverse=True)[KEEP:]
    for res in antigos:
        rid = res.stem.removeprefix("res_")
        for f in (res, VOZ / f"out_{rid}.mp3", VOZ / f"req_{rid}.json"):
            f.unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
