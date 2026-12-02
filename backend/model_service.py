import time

import cv2
import numpy as np
import torch
from ultralytics import YOLO

import config

print(f"[model_service] Memuat model: {config.MODEL_PATH} "
      f"({'PLACEHOLDER COCO - belum ditraining untuk lubang jalan' if config.USING_PLACEHOLDER else 'bobot hasil training'})")
model = YOLO(config.MODEL_PATH)
if config.DEVICE:
    DEVICE = config.DEVICE
elif torch.cuda.is_available():
    DEVICE = "0"
elif torch.backends.mps.is_available():
    DEVICE = "mps"
else:
    DEVICE = "cpu"
# Pemanasan: inferensi pertama di GPU jauh lebih lambat, jadi dilakukan sebelum ada permintaan.
for _ in range(3):
    model.predict(np.zeros((config.IMGSZ, config.IMGSZ, 3), np.uint8), imgsz=config.IMGSZ, device=DEVICE, verbose=False)
print(f"[model_service] Model siap. conf={config.CONF} imgsz={config.IMGSZ} device={DEVICE} kelas={model.names}")


def siapkan_frame(frame_bgr):
    # Sama seperti bagian 5 notebook: stretch ke persegi imgsz x imgsz,
    # bukan letterbox, agar konsisten dengan preprocessing dataset latih.
    return cv2.resize(frame_bgr, (config.IMGSZ, config.IMGSZ), interpolation=cv2.INTER_LINEAR)


def deteksi(frame_bgr):
    frame_siap = siapkan_frame(frame_bgr)
    t0 = time.perf_counter()
    hasil = model.predict(frame_siap, imgsz=config.IMGSZ, conf=config.CONF, device=DEVICE, verbose=False)[0]
    waktu_inferensi_ms = (time.perf_counter() - t0) * 1000

    deteksi_list = []
    if hasil.boxes is not None and len(hasil.boxes) > 0:
        xyxyn = hasil.boxes.xyxyn.cpu().numpy()   # koordinat ternormalisasi 0-1, langsung berlaku untuk frame asli
        conf = hasil.boxes.conf.cpu().numpy()
        cls = hasil.boxes.cls.cpu().numpy().astype(int)
        mask_poligon = hasil.masks.xyn if hasil.masks is not None else [None] * len(xyxyn)

        for i in range(len(xyxyn)):
            x1, y1, x2, y2 = xyxyn[i].tolist()
            poligon = mask_poligon[i]
            deteksi_list.append({
                "label": model.names.get(int(cls[i]), str(cls[i])),
                "confidence": round(float(conf[i]), 4),
                "bbox": [round(x1, 4), round(y1, 4), round(x2, 4), round(y2, 4)],
                "mask": np.round(poligon.astype(float), 4).tolist() if poligon is not None else None,
            })

    return {
        "detections": deteksi_list,
        "inference_ms": round(waktu_inferensi_ms, 1),
        "model_speed_ms": round(sum(hasil.speed.values()), 1),
        "conf_threshold": config.CONF,
        "using_placeholder_model": config.USING_PLACEHOLDER,
    }
