import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL, CAPTURE_INTERVAL_MS, UKURAN_KIRIM } from "../config.js";

let audioCtx = null;

// Browser HP hanya mengizinkan suara kalau audio disiapkan saat pengguna menekan tombol.
function siapkanAudio() {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume().catch(() => {});
  } catch {
    // Web Audio tidak tersedia; abaikan.
  }
}

function bunyikanPeringatan() {
  if (!audioCtx) return;
  try {
    const ctx = audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Web Audio tidak tersedia; abaikan, ini hanya efek tambahan.
  }
}

function gambarOverlay(canvas, video, deteksi) {
  if (!canvas || !video || !video.videoWidth) return;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  deteksi.forEach((d) => {
    const [x1, y1, x2, y2] = d.bbox;
    const bx = x1 * canvas.width;
    const by = y1 * canvas.height;
    const bw = (x2 - x1) * canvas.width;
    const bh = (y2 - y1) * canvas.height;

    if (d.mask && d.mask.length > 2) {
      ctx.beginPath();
      d.mask.forEach(([mx, my], i) => {
        const px = mx * canvas.width;
        const py = my * canvas.height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = "rgba(189, 85, 50, 0.4)";
      ctx.fill();
    }

    ctx.strokeStyle = "#bd5532";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    const label = `${d.label} ${(d.confidence * 100).toFixed(0)}%`;
    ctx.font = "bold 15px system-ui, sans-serif";
    const textW = ctx.measureText(label).width;
    const labelY = Math.max(by, 18);
    ctx.fillStyle = "#bd5532";
    ctx.fillRect(bx, labelY - 20, textW + 12, 22);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, bx + 6, labelY - 4);
  });
}

function bukaKamera(pilihan) {
  return navigator.mediaDevices.getUserMedia({
    video: { ...pilihan, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
}

const idKamera = (stream) => stream?.getVideoTracks()[0]?.getSettings().deviceId;
const matikan = (stream) => stream?.getTracks().forEach((t) => t.stop());

export function useDetector({ videoRef, canvasRef }) {
  const [running, setRunning] = useState(false);
  const [detections, setDetections] = useState([]);
  const [stats, setStats] = useState({ latencyMs: 0, inferenceMs: 0, framesSent: 0 });
  const [error, setError] = useState(null);
  const [errorKamera, setErrorKamera] = useState(null); // terpisah agar tidak terhapus oleh frame berikutnya
  const [health, setHealth] = useState(null);
  const [bisaGanti, setBisaGanti] = useState(false);
  const [mengganti, setMengganti] = useState(false);
  const arahRef = useRef("environment"); // "environment" = belakang, "user" = depan
  const sesiRef = useRef(0); // naik setiap kamera dibuka/ditutup; hasil dari sesi lama dibuang

  const streamRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const intervalRef = useRef(null);
  const busyRef = useRef(false);
  const deteksiSebelumnyaRef = useRef(0);

  useEffect(() => {
    captureCanvasRef.current = document.createElement("canvas");
    fetch(`${API_URL}/api/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setError("Tidak bisa terhubung ke backend. Pastikan server FastAPI sudah berjalan."));
  }, []);

  const captureAndSend = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || busyRef.current) return;
    busyRef.current = true;
    const sesi = sesiRef.current;
    const t0 = performance.now();
    try {
      const canvas = captureCanvasRef.current;
      canvas.width = UKURAN_KIRIM;
      canvas.height = UKURAN_KIRIM;
      canvas.getContext("2d").drawImage(video, 0, 0, UKURAN_KIRIM, UKURAN_KIRIM);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      const form = new FormData();
      form.append("frame", blob, "frame.jpg");
      const tKirim = performance.now();

      const res = await fetch(`${API_URL}/api/detect`, { method: "POST", body: form });
      if (!res.ok) throw new Error(`Backend merespons status ${res.status}`);
      const data = await res.json();
      const tTerima = performance.now();
      if (sesi !== sesiRef.current) return;
      const hasil = data.detections || [];

      setDetections(hasil);
      gambarOverlay(canvasRef.current, video, hasil);
      setStats((s) => ({
        latencyMs: Math.round(performance.now() - t0),
        inferenceMs: data.inference_ms,
        siapkanMs: Math.round(tKirim - t0),
        jaringanMs: Math.max(0, Math.round(tTerima - tKirim - data.inference_ms)),
        ukuranKb: Math.round(blob.size / 1024),
        framesSent: s.framesSent + 1,
      }));
      setHealth((h) => (h ? { ...h, using_placeholder_model: data.using_placeholder_model } : h));
      setError(null);

      if (deteksiSebelumnyaRef.current === 0 && hasil.length > 0) bunyikanPeringatan();
      deteksiSebelumnyaRef.current = hasil.length;
    } catch (e) {
      if (sesi === sesiRef.current) setError(e.message || "Gagal menghubungi backend");
      await new Promise((r) => setTimeout(r, 1000)); // jangan membanjiri backend yang sedang bermasalah
    } finally {
      busyRef.current = false;
    }
  }, [videoRef, canvasRef]);

  const bersihkan = useCallback(() => {
    sesiRef.current += 1;
    setDetections([]);
    deteksiSebelumnyaRef.current = 0;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  }, [canvasRef]);

  const stop = useCallback(() => {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    matikan(streamRef.current);
    streamRef.current = null;
    setRunning(false);
    bersihkan();
  }, [bersihkan]);

  // Memasang stream ke video. Mengembalikan false kalau pengguna sudah berhenti sementara itu.
  const pasang = useCallback(
    async (stream, sesi) => {
      if (sesi !== sesiRef.current) {
        matikan(stream);
        return false;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      return sesi === sesiRef.current;
    },
    [videoRef]
  );

  const start = useCallback(async () => {
    setErrorKamera(null);
    siapkanAudio();
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorKamera("Browser memblokir kamera karena alamat ini bukan HTTPS. Di HP, buka alamat https:// dari perintah npm run dev:hp.");
      return;
    }
    stop();
    const sesi = sesiRef.current;
    try {
      const stream = await bukaKamera({ facingMode: { ideal: arahRef.current } });
      if (!(await pasang(stream, sesi))) return;
      setRunning(true);
      intervalRef.current = setInterval(captureAndSend, CAPTURE_INTERVAL_MS);
      const perangkat = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      setBisaGanti(perangkat.filter((d) => d.kind === "videoinput").length > 1);
    } catch {
      if (sesi !== sesiRef.current) return;
      stop();
      setErrorKamera("Tidak bisa mengakses kamera. Izinkan akses kamera di browser lalu coba lagi.");
    }
  }, [pasang, stop, captureAndSend]);

  const gantiKamera = useCallback(async () => {
    if (!streamRef.current) return;
    setMengganti(true);
    setErrorKamera(null);
    const idLama = idKamera(streamRef.current);
    const arahLama = arahRef.current;
    const arahBaru = arahLama === "environment" ? "user" : "environment";
    // Banyak HP tidak bisa membuka dua kamera sekaligus, jadi yang lama dimatikan dulu.
    matikan(streamRef.current);
    bersihkan();
    const sesi = sesiRef.current;
    try {
      let stream = await bukaKamera({ facingMode: { ideal: arahBaru } });
      if (idLama && idKamera(stream) === idLama) {
        // Webcam laptop tidak punya arah depan/belakang: pilih perangkat lain secara langsung.
        const perangkat = await navigator.mediaDevices.enumerateDevices();
        const lain = perangkat.find((d) => d.kind === "videoinput" && d.deviceId && d.deviceId !== idLama);
        if (lain) {
          matikan(stream);
          stream = await bukaKamera({ deviceId: { exact: lain.deviceId } });
        }
      }
      if (await pasang(stream, sesi)) arahRef.current = arahBaru;
    } catch {
      if (sesi !== sesiRef.current) return;
      try {
        const stream = await bukaKamera(idLama ? { deviceId: { exact: idLama } } : { facingMode: { ideal: arahLama } });
        if (await pasang(stream, sesi)) setErrorKamera("Kamera lain tidak bisa dibuka. Kembali ke kamera sebelumnya.");
      } catch {
        if (sesi !== sesiRef.current) return;
        stop();
        setErrorKamera("Kamera terputus saat diganti. Tekan Mulai deteksi untuk mencoba lagi.");
      }
    } finally {
      setMengganti(false);
    }
  }, [pasang, stop, bersihkan]);

  useEffect(() => {
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { running, detections, stats, error: errorKamera ?? error, health, start, stop, bisaGanti, mengganti, gantiKamera };
}
