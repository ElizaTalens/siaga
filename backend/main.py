import os
import threading

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

import config

if config.MODEL_PATH.endswith(".onnx"):
    import onnx_service as model_service
else:
    import model_service

MAKS_UKURAN_FRAME = 5 * 1024 * 1024

app = FastAPI(title="SIAGA API", description="Deteksi lubang jalan real-time dari kamera")
kunci_model = threading.Lock()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model_path": os.path.basename(config.MODEL_PATH),
        "using_placeholder_model": config.USING_PLACEHOLDER,
        "conf_threshold": config.CONF,
        "imgsz": config.IMGSZ,
        "device": model_service.DEVICE,
        "classes": model_service.model.names,
    }


# Sengaja "def", bukan "async def": inferensi berjalan di thread terpisah sehingga halaman
# dan /api/health tetap merespons selama model bekerja.
@app.post("/api/detect")
def detect(frame: UploadFile = File(...)):
    data = frame.file.read(MAKS_UKURAN_FRAME + 1)
    if len(data) > MAKS_UKURAN_FRAME:
        raise HTTPException(status_code=413, detail="Ukuran frame terlalu besar")
    frame_bgr = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR) if data else None
    if frame_bgr is None:
        raise HTTPException(status_code=400, detail="Frame tidak bisa dibaca sebagai citra")

    # Satu inferensi pada satu waktu; kalau antrean terlalu lama, minta klien mencoba lagi.
    if not kunci_model.acquire(timeout=20):
        raise HTTPException(status_code=503, detail="Server sedang sibuk, coba lagi sebentar")
    try:
        return model_service.deteksi(frame_bgr)
    finally:
        kunci_model.release()


# Saat di-hosting, hasil build frontend dilayani oleh server yang sama.
if os.environ.get("STATIC_DIR"):
    app.mount("/", StaticFiles(directory=os.environ["STATIC_DIR"], html=True), name="web")
