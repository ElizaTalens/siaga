// ISI SENDIRI: bagian yang kosong otomatis tidak ditampilkan.
export const PROYEK = {
  github: "", // contoh: "https://github.com/username/siaga"
  kontribusi: [], // contoh: ["Melatih model YOLOv8s-seg", "Membangun API FastAPI"]
  sumberVideo: { nama: "", url: "" }, // pemilik video jalan di hero, contoh: { nama: "Nama Kreator / Pexels", url: "https://..." }
  jumlahDataset: "", // contoh: "1.200 gambar"
};

// Semua angka di bawah berasal dari best.pt (train_metrics, train_args, train_results).
// Perbarui kalau modelnya diganti.
export const METRIK_UTAMA = [
  ["80%", "Precision", "Proporsi prediksi positif yang benar."],
  ["73%", "Recall", "Proporsi lubang aktual yang berhasil dideteksi."],
  ["80%", "mAP@50", "Rata-rata Average Precision pada ambang IoU 0,5."],
];

export const METRIK_RINCI = [
  ["Precision", "79,9%", "80,4%"],
  ["Recall", "71,9%", "73,1%"],
  ["mAP@50", "78,6%", "79,8%"],
  ["mAP@50:95", "50,7%", "50,1%"],
];

export const PELATIHAN = [
  ["Model", "YOLOv8s-seg, 11,8 juta parameter"],
  ["Dataset", PROYEK.jumlahDataset],
  ["Epoch", "134 dari maksimum 150 (early stopping)"],
  ["Bobot terbaik", "Epoch 104"],
  ["Ukuran input", "640 × 640 piksel"],
  ["Optimizer", "AdamW, batch 16"],
  ["Rata-rata inferensi", "52 ms per frame (GPU Apple M1, 47 frame)"],
].filter(([, isi]) => isi);

export const FITUR = [
  ["Real-Time Detection", "Frame kamera dianalisis terus-menerus. Frame baru dikirim begitu hasil sebelumnya diterima."],
  ["Instance Segmentation", "Memetakan bentuk dan area setiap lubang, bukan hanya posisinya lewat bounding box."],
  ["Audio Alert", "Memberi notifikasi suara ketika lubang pertama kali terdeteksi."],
  ["Live Performance Monitoring", "Menampilkan jumlah deteksi, waktu inferensi, dan latensi secara langsung."],
];

export const ALUR = [
  ["Kamera", "Browser mengambil frame dan memperkecilnya menjadi 640 × 640."],
  ["API", "FastAPI menerima frame dalam format JPEG."],
  ["Praproses", "OpenCV membaca frame dan memastikan ukurannya 640 × 640."],
  ["Inferensi", "YOLOv8s-seg menghasilkan box, mask, dan confidence."],
  ["Visualisasi", "React menggambar hasilnya di atas video dan membunyikan peringatan."],
];

export const TEKNOLOGI = [
  ["Model", [["python", "Python"], ["pytorch", "PyTorch"], ["ultralytics", "Ultralytics YOLOv8"], ["googlecolab", "Google Colab"]]],
  ["Backend", [["fastapi", "FastAPI"], ["opencv", "OpenCV"], ["numpy", "NumPy"]]],
  ["Frontend", [["javascript", "JavaScript"], ["react", "React"], ["vite", "Vite"]]],
];
