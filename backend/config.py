import os
import zipfile

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
TRAINED_WEIGHTS = os.path.join(MODELS_DIR, "best.pt")
REBUILT_CACHE = os.path.join(MODELS_DIR, ".best_rebuilt.pt")


def _susun_ulang_jika_folder(path):
    # Google Drive terkadang menyimpan checkpoint besar sebagai folder berisi
    # ratusan file pecahan, bukan satu file .pt (lihat bagian 0 lubang_viskom.py).
    # Kalau itu terjadi, susun ulang jadi satu arsip zip seperti aslinya sebelum
    # dimuat Ultralytics.
    if not os.path.isdir(path):
        return path

    perlu_dibangun_ulang = (
        not os.path.exists(REBUILT_CACHE)
        or os.path.getmtime(path) > os.path.getmtime(REBUILT_CACHE)
    )
    if perlu_dibangun_ulang:
        nama_arsip = os.path.splitext(os.path.basename(path))[0]  # "best.pt" -> "best"
        print(f"[config] {path} berupa folder, menyusun ulang jadi satu file...")
        with zipfile.ZipFile(REBUILT_CACHE, "w", zipfile.ZIP_STORED, strict_timestamps=False) as z:
            for root, _, files in os.walk(path):
                for f in files:
                    full = os.path.join(root, f)
                    z.write(full, arcname=f"{nama_arsip}/{os.path.relpath(full, path)}")
        jumlah = sum(len(f) for _, _, f in os.walk(path))
        print(f"[config] Selesai menyusun ulang ({jumlah} file) -> {REBUILT_CACHE}")
    return REBUILT_CACHE


# Hasil training notebook (lubang_viskom_final.py) belum tersedia, jadi dipakai
# bobot COCO bawaan Ultralytics sebagai placeholder agar jalur frontend<->backend
# bisa langsung diuji. Begitu best.pt sudah ada, taruh di backend/models/best.pt
# dan sistem otomatis memakainya (termasuk kalau bentuknya folder, bukan file).
PLACEHOLDER_WEIGHTS = "yolov8s-seg.pt"
USING_PLACEHOLDER = not os.environ.get("MODEL_PATH") and not os.path.exists(TRAINED_WEIGHTS)
MODEL_PATH = os.environ.get("MODEL_PATH") or (
    PLACEHOLDER_WEIGHTS if USING_PLACEHOLDER else _susun_ulang_jika_folder(TRAINED_WEIGHTS)
)

# Ambang confidence terpilih pada bagian 7 notebook (F1 mask maksimum di data
# validasi). Hitung ulang dan ganti nilai ini kalau modelnya diganti.
CONF = float(os.environ.get("CONF", 0.409))

# Ukuran input model & cara preprocessing frame, disamakan dengan bagian 5 notebook
# (stretch ke persegi, bukan letterbox), supaya bentuk objek konsisten dengan latihan.
IMGSZ = int(os.environ.get("IMGSZ", 640))

# Perangkat inferensi: "mps" (GPU Apple), "cuda" atau "0" (GPU NVIDIA), "cpu".
# Kosong = pilih otomatis di model_service.py.
DEVICE = os.environ.get("DEVICE", "")
