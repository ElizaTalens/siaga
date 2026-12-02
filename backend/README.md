# SIAGA — Backend

API deteksi lubang jalan. Membungkus model YOLOv8s-seg dari `lubang_viskom_final.py`
(preprocessing stretch ke 640×640, ambang confidence dari bagian 7 notebook) di balik
satu endpoint REST yang dipanggil frontend React.

## Menjalankan

```bash
python3.12 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Saat pertama dijalankan, jika `backend/models/best.pt` belum ada, Ultralytics akan
otomatis mengunduh `yolov8s-seg.pt` (bobot COCO umum) sebagai **placeholder** —
cukup untuk menguji jalur kamera → API → overlay, tapi belum mengenali "pothole"
secara khusus karena belum ditraining untuk itu.

## Memasang model hasil training

Setelah menjalankan `lubang_viskom_final.py` sampai selesai:

1. Unduh `best.pt` dari `SIMPAN/runs/pothole_seg/weights/best.pt` di Google Drive.
2. Taruh di `backend/models/best.pt`.
3. Buka `config.py`, ganti `CONF` dengan ambang dari bagian 7 notebook (nilai yang
   dicetak sebagai *"Ambang confidence terpilih"*).
4. Jalankan ulang server — `backend/models/best.pt` terdeteksi otomatis dan
   placeholder tidak lagi dipakai (lihat log saat startup).

**Kalau `best.pt` di Drive-mu ternyata berupa folder** (berisi ratusan file pecahan,
bukan satu file — ini kejadian umum Colab/Drive, lihat bagian 0 `lubang_viskom.py`):
taruh saja folder itu persis dengan nama `backend/models/best.pt`, tidak perlu di-zip
manual. `config.py` otomatis mendeteksi dan menyusunnya ulang jadi satu file saat
server start (hasilnya di-cache di `backend/models/.best_rebuilt.pt`, dibangun ulang
otomatis kalau folder aslinya berubah).

## Endpoint

- `GET /api/health` — status model yang aktif, apakah masih placeholder, ambang
  confidence, dan daftar kelas.
- `POST /api/detect` — multipart form field `frame` berisi satu citra (jpg/png).
  Mengembalikan daftar deteksi (bbox & poligon mask dinormalisasi 0–1, confidence)
  beserta waktu inferensi.
