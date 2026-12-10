"""Speaks Pip's lines in the voice cloned from pip.wav (docs/DEVELOPMENT.md, "Pip's voice").

Run by scripts/generateVoice.ts: python speak.py <job.json>, where the job is [{"key", "text", "take", "out"}].
Each line is cloned with Qwen3-TTS Base, heard back with Whisper, and taken again with the next seed of its
round when the words heard differ from the text. Round n uses seeds 4n to 4n+3, so a take repeats exactly.
The best take is trimmed of silence and written to "out".
"""
import difflib, json, re, sys
from pathlib import Path

import numpy as np, soundfile as sf, torch
import mlx_whisper
from qwen_tts import Qwen3TTSModel

HERE = Path(__file__).parent
MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
WHISPER = "mlx-community/whisper-large-v3-turbo"
TRIES = 4  # seeds in a round
GOOD = 0.9  # share of words heard as written that keeps a take
# Words Whisper writes another way: spoken forms, numbers and US spelling.
SPOKEN = {"wanna": "want to", "gonna": "going to", "im": "i m", "color": "colour", "colors": "colours",
          **{w: str(n) for n, w in enumerate("zero one two three four five six seven eight nine ten".split())}}


def words(text: str) -> list[str]:
    text = text.lower().replace("’", "'").replace("'", " ")
    out: list[str] = []
    for w in re.findall(r"[a-z0-9]+", text):
        out += SPOKEN.get(w, w).split()
    return out


def score(text: str, heard: str) -> float:
    return difflib.SequenceMatcher(None, words(text), words(heard)).ratio()


def trim(wav: np.ndarray, sr: int, pad: float = 0.05) -> np.ndarray:
    win = int(sr * 0.02)
    n = len(wav) // win
    rms = np.sqrt(np.mean(wav[: n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    loud = np.where(rms > max(rms.max() * 10 ** (-40 / 20), 1e-4))[0]
    if len(loud) == 0:
        return wav
    return wav[max(loud[0] * win - int(pad * sr), 0) : min((loud[-1] + 1) * win + int(pad * sr), len(wav))]


def main() -> None:
    job = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    model = Qwen3TTSModel.from_pretrained(MODEL, device_map="mps", dtype=torch.bfloat16)
    voice = model.create_voice_clone_prompt(ref_audio=str(HERE / "pip.wav"), ref_text=(HERE / "pip.txt").read_text(encoding="utf-8"))
    low = []
    for line in job:
        best = None
        for t in range(TRIES):
            torch.manual_seed(1234 + 1111 * (line["take"] * TRIES + t))
            wavs, sr = model.generate_voice_clone(text=line["text"], language="English", voice_clone_prompt=voice)
            wav = trim(np.asarray(wavs[0], dtype=np.float32), sr)
            sf.write(line["out"], wav, sr)
            heard = mlx_whisper.transcribe(line["out"], path_or_hf_repo=WHISPER, language="en")["text"].strip()
            s = score(line["text"], heard)
            if best is None or s > best[0]:
                best = (s, wav, sr, heard)
            if s >= GOOD:
                break
        s, wav, sr, heard = best
        sf.write(line["out"], wav, sr)
        print(f"  {line['key']}{'' if s >= GOOD else f'  (heard: {heard})'}", flush=True)
        if s < GOOD:
            low.append(line["key"])
    if low:
        print(f"Heard differently from the text after {TRIES} takes; listen, and take again with --redo={','.join(low)}")


main()
