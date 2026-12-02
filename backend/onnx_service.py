"""Inferensi dengan ONNX Runtime, tanpa PyTorch, untuk hosting dengan RAM kecil.

Antarmukanya sama dengan model_service.py. Dipakai kalau MODEL_PATH berakhiran .onnx.
"""
import time
from types import SimpleNamespace

import cv2
import numpy as np
import onnxruntime as ort

import config

IOU_NMS = 0.5  # bawaan predict di Ultralytics 8.4.211
DEVICE = "cpu (onnx)"
model = SimpleNamespace(names={0: "pothole"})

_opsi = ort.SessionOptions()
_opsi.enable_cpu_mem_arena = False  # hemat RAM
_sesi = ort.InferenceSession(config.MODEL_PATH, _opsi, providers=["CPUExecutionProvider"])
_masukan = _sesi.get_inputs()[0].name
print(f"[onnx_service] Model siap: {config.MODEL_PATH} conf={config.CONF} imgsz={config.IMGSZ}")


def _poligon(koefisien, proto, kotak):
    """Susun mask satu objek, potong sesuai kotaknya, lalu ambil kontur terbesar (0-1)."""
    n = config.IMGSZ
    c, t, l = proto.shape
    mask = (koefisien @ proto.reshape(c, -1)).reshape(t, l)
    mask = cv2.resize(mask, (n, n), interpolation=cv2.INTER_LINEAR) > 0
    x1, y1, x2, y2 = np.round(kotak).astype(int)
    potong = np.zeros((n, n), np.uint8)
    potong[y1:y2, x1:x2] = mask[y1:y2, x1:x2]
    kontur, _ = cv2.findContours(potong, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not kontur:
        return None
    return np.round(max(kontur, key=cv2.contourArea).reshape(-1, 2) / n, 4).tolist()


def deteksi(frame_bgr):
    n = config.IMGSZ
    gambar = cv2.resize(frame_bgr, (n, n), interpolation=cv2.INTER_LINEAR)
    x = gambar[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255

    t0 = time.perf_counter()
    keluaran, proto = _sesi.run(None, {_masukan: x})
    pred = keluaran[0].T  # (8400, 37): cx cy w h, skor, 32 koefisien mask
    pred = pred[pred[:, 4] > config.CONF]
    hasil = []
    if len(pred):
        pojok = np.column_stack([pred[:, :2] - pred[:, 2:4] / 2, pred[:, 2:4]])
        pilih = cv2.dnn.NMSBoxes(pojok.tolist(), pred[:, 4].tolist(), config.CONF, IOU_NMS)
        for i in np.array(pilih).flatten():
            kx, ky, kw, kh = pojok[i]
            kotak = np.clip([kx, ky, kx + kw, ky + kh], 0, n)
            hasil.append({
                "label": model.names[0],
                "confidence": round(float(pred[i, 4]), 4),
                "bbox": np.round(kotak.astype(float) / n, 4).tolist(),
                "mask": _poligon(pred[i, 5:], proto[0], kotak),
            })
    ms = round((time.perf_counter() - t0) * 1000, 1)
    return {
        "detections": hasil,
        "inference_ms": ms,
        "model_speed_ms": ms,
        "conf_threshold": config.CONF,
        "using_placeholder_model": False,
    }
