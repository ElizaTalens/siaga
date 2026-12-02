// Kosong = alamat yang sama dengan website (diteruskan ke backend oleh proxy di vite.config.js).
// Isi VITE_API_URL kalau backend di-hosting terpisah.
export const API_URL = import.meta.env.VITE_API_URL || "";

// Jeda pengecekan frame baru (ms). Frame berikutnya hanya dikirim setelah hasil sebelumnya
// diterima, jadi kecepatannya mengikuti backend dan jaringan.
export const CAPTURE_INTERVAL_MS = 50;

// Ukuran frame yang dikirim, sama dengan input model (IMGSZ di backend/config.py). Backend
// memang mengubah gambar ke persegi ini, jadi mengirim lebih besar hanya menambah jeda.
export const UKURAN_KIRIM = 640;
