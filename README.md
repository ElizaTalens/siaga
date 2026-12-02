# SIAGA — Deteksi Lubang Jalan Real-Time

Website sederhana untuk menguji model segmentasi lubang jalan (`lubang_viskom_final.py`,
YOLOv8s-seg) langsung lewat kamera: arahkan kamera laptop/HP ke jalan, sistem menandai
lubang yang terdeteksi secara live.

Terdiri dari dua bagian:

- **`backend/`** — FastAPI yang memuat model dan menjalankan inferensi (preprocessing,
  ambang confidence, dsb. disamakan dengan notebook aslinya).
- **`frontend/`** — React (Vite) yang mengambil gambar dari kamera browser terus-menerus,
  mengirim ke backend, lalu menggambar kotak/mask hasil deteksi di atas video.

## Menjalankan

Perlu dua terminal (backend & frontend berjalan bersamaan).

```bash
# Terminal 1 — backend
cd backend
python3.12 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`, klik **Mulai Deteksi**, izinkan akses kamera.

> ⚠️ **Catatan storage**: kalau `pip install` gagal dengan "No space left on device",
> cek dulu sisa disk (`df -h /`) — `ultralytics` + `torch` butuh beberapa ratus MB
> sampai ~2GB tergantung platform. Bebaskan storage dulu sebelum install.

## Memakai model hasil training sendiri

Backend otomatis memakai bobot COCO (`yolov8s-seg.pt`) sebagai placeholder sampai kamu
menaruh model hasil training di `backend/models/best.pt`. Lihat [backend/README.md](backend/README.md)
untuk detail (termasuk cara mengambil ambang confidence yang benar dari bagian 7 notebook).

## Mengisi konten website

- **Video hero**: buat dari rekaman jalan berlubang milik sendiri (butuh `ffmpeg`). Hasilnya
  disimpan ke `frontend/public/demo.mp4` dan otomatis tampil di hero.

  ```bash
  cd backend
  venv/bin/python buat_demo.py ~/Downloads/jalan.mp4 --mulai 5 --durasi 10
  ```

- **GitHub, kontribusi, jumlah dataset, dan metrik**: ubah di `frontend/src/konten.js`.

## Menguji dari HP

Browser HP hanya mengizinkan kamera lewat HTTPS. HP dan laptop harus memakai Wi-Fi yang sama.

1. Jalankan backend seperti biasa (port 8000).
2. Di terminal lain: `cd frontend && npm run dev:hp`
3. Di HP, buka alamat `https://<ip-laptop>:5174` yang muncul pada baris **Network**.
4. Browser memperingatkan sertifikat buatan sendiri. Pilih **Lanjutan / Show Details**, lalu
   lanjutkan ke situs. Lakukan ini hanya untuk alamat laptop sendiri.
5. Tekan **Mulai deteksi** dan izinkan kamera. Tombol **Ganti kamera** berpindah antara
   kamera belakang dan depan.

Permintaan `/api` diteruskan ke backend oleh Vite, jadi `VITE_API_URL` tidak perlu diisi.

## Hosting (satu layanan, frontend + backend)

**Vercel**: `vercel.json` membangun frontend dan menjalankan `api/index.py` (FastAPI yang sama,
dengan model ONNX) sebagai fungsi Python. Paketnya ada di `requirements.txt`.

**Docker / Render**: `Dockerfile` membangun frontend dan menjalankan FastAPI dengan ONNX Runtime (tanpa PyTorch).
`render.yaml` adalah konfigurasi untuk Render. Server memakai `deploy/siaga.onnx`; ekspor ulang
file itu dari `best.pt` (`imgsz=640, nms=False`) kalau modelnya diganti.

## Struktur

```
backend/
  main.py          endpoint FastAPI (/api/health, /api/detect)
  model_service.py muat model & jalankan inferensi (sama seperti notebook)
  config.py        path model, ambang confidence, ukuran input
  models/best.pt   taruh bobot hasil training di sini (lihat backend/README.md)
frontend/
  src/App.jsx           tampilan utama
  src/hooks/useDetector.js  logika kamera, capture loop, gambar overlay
  src/config.js         alamat backend & interval capture
```
