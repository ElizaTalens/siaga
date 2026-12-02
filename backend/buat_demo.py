"""Buat video hasil deteksi asli untuk hero website.

Contoh: venv/bin/python buat_demo.py ~/Downloads/jalan.mp4 --mulai 5 --durasi 10
"""
import argparse
import os
import shutil
import subprocess
import tempfile

import cv2
import numpy as np

import config
import model_service

TERRACOTTA = (50, 85, 189)  # BGR dari #bd5532
KELUARAN = os.path.join(config.BASE_DIR, "..", "frontend", "public", "demo.mp4")


def gambar(frame, deteksi):
    t, l = frame.shape[:2]
    lapisan = frame.copy()
    for d in deteksi:
        if d["mask"]:
            cv2.fillPoly(lapisan, [(np.array(d["mask"]) * [l, t]).astype(np.int32)], TERRACOTTA)
    frame = cv2.addWeighted(lapisan, 0.45, frame, 0.55, 0)
    for d in deteksi:
        x1, y1, x2, y2 = (np.array(d["bbox"]) * [l, t, l, t]).astype(int).tolist()
        cv2.rectangle(frame, (x1, y1), (x2, y2), TERRACOTTA, 3)
        teks = f"{d['label']} {d['confidence']:.0%}"
        (lt, tt), _ = cv2.getTextSize(teks, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2)
        y = max(y1, tt + 12)
        cv2.rectangle(frame, (x1, y - tt - 12), (x1 + lt + 10, y), TERRACOTTA, -1)
        cv2.putText(frame, teks, (x1 + 5, y - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2, cv2.LINE_AA)
    return frame


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("--mulai", type=float, default=0, help="detik awal")
    p.add_argument("--durasi", type=float, default=10, help="panjang video (detik)")
    p.add_argument("--keluaran", default=KELUARAN)
    a = p.parse_args()

    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg belum terpasang (brew install ffmpeg)")
    cap = cv2.VideoCapture(os.path.expanduser(a.video))
    if not cap.isOpened():
        raise SystemExit(f"Video tidak bisa dibuka: {a.video}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    cap.set(cv2.CAP_PROP_POS_MSEC, a.mulai * 1000)

    jumlah = ada = 0
    with tempfile.TemporaryDirectory() as folder:
        mentah = os.path.join(folder, "mentah.mp4")
        penulis = None
        while jumlah < a.durasi * fps:
            ok, frame = cap.read()
            if not ok:
                break
            skala = min(1, 1280 / max(frame.shape[:2]))
            frame = cv2.resize(frame, None, fx=skala, fy=skala, interpolation=cv2.INTER_AREA)
            deteksi = model_service.deteksi(frame)["detections"]
            if penulis is None:
                penulis = cv2.VideoWriter(mentah, cv2.VideoWriter_fourcc(*"mp4v"), fps, frame.shape[1::-1])
            penulis.write(gambar(frame, deteksi))
            jumlah += 1
            ada += bool(deteksi)
        cap.release()
        if penulis is None:
            raise SystemExit("Tidak ada frame yang terbaca. Cek --mulai.")
        penulis.release()
        # H.264 + yuv420p supaya bisa diputar di semua browser, termasuk Safari.
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", mentah, "-vf", "crop=trunc(iw/2)*2:trunc(ih/2)*2",
             "-c:v", "libx264", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", a.keluaran],
            check=True,
        )
    print(f"Selesai: {os.path.abspath(a.keluaran)} ({jumlah} frame, lubang terdeteksi di {ada} frame)")


if __name__ == "__main__":
    main()
