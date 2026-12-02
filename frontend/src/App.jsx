import { useEffect, useRef, useState } from "react";
import GrafikTraining from "./GrafikTraining.jsx";
import { useDetector } from "./hooks/useDetector.js";
import { ALUR, FITUR, METRIK_RINCI, METRIK_UTAMA, PELATIHAN, PROYEK, TEKNOLOGI } from "./konten.js";

// Video hasil deteksi asli, dibuat dengan backend/buat_demo.py.
const VIDEO_DEMO = "/demo.mp4";

function useAdaVideo() {
  const [ada, setAda] = useState(false);
  useEffect(() => {
    // Vite membalas index.html untuk file yang tidak ada, jadi tipe isinya ikut dicek.
    fetch(VIDEO_DEMO, { method: "HEAD" })
      .then((r) => setAda(r.ok && (r.headers.get("content-type") || "").startsWith("video/")))
      .catch(() => setAda(false));
  }, []);
  return ada;
}

function Kepala({ label, judul, children }) {
  return (
    <header className="kepala">
      <p className="label">{label}</p>
      <h2>{judul}</h2>
      {children && <p className="redup">{children}</p>}
    </header>
  );
}

function MetrikHero() {
  return (
    <div className="metrik-hero">
      <dl>
        {METRIK_UTAMA.map(([nilai, nama]) => (
          <div key={nama}>
            <dt>{nama}</dt>
            <dd>{nilai}</dd>
          </div>
        ))}
      </dl>
      <p>Metrik segmentation mask pada data validasi</p>
    </div>
  );
}

function Hero() {
  const adaVideo = useAdaVideo();
  return (
    <section className="hero-section" id="beranda">
      <div className="isi">
        <div className="atas">
          <a className="brand" href="#beranda">
            <img src="/logo.svg" alt="" width="44" height="44" />
            <span>
              <span className="brand-nama">SIAGA</span>
              <span className="brand-arti">Sistem Identifikasi Aspal Berlubang secara Otomatis</span>
            </span>
          </a>
          <nav aria-label="Navigasi utama">
            <a href="#fitur">Fitur</a>
            <a href="#coba">Demo</a>
            <a href="#performa">Performa</a>
            <a href="#teknologi">Teknologi</a>
          </nav>
        </div>

        <div className="hero">
          <div>
            <p className="label">Computer Vision · Road Safety</p>
            <h1>Jalan Lebih Aman Dimulai dari Deteksi.</h1>
            <p className="pengantar">
              SIAGA memanfaatkan kecerdasan buatan untuk mendeteksi dan memetakan lubang jalan secara
              real-time melalui kamera.
            </p>
            <div className="aksi">
              <a className="btn btn-primary" href="#coba">
                Coba Deteksi
              </a>
              <a className="btn" href="#tentang">
                Tentang SIAGA
              </a>
            </div>
          </div>
          {adaVideo ? (
            <figure className="video-demo">
              {/* Atribut loop bermasalah di WebKit (durasi menjadi 0), jadi diulang manual. */}
              <video
                src={VIDEO_DEMO}
                autoPlay
                muted
                playsInline
                controls
                aria-label="Rekaman hasil deteksi SIAGA"
                onEnded={(e) => {
                  e.currentTarget.currentTime = 0;
                  e.currentTarget.play().catch(() => {});
                }}
              />
              <figcaption>
                Hasil deteksi asli dari model SIAGA.
                {PROYEK.sumberVideo.nama && (
                  <>
                    {" "}
                    Video jalan:{" "}
                    {PROYEK.sumberVideo.url ? (
                      <a href={PROYEK.sumberVideo.url} target="_blank" rel="noreferrer">
                        {PROYEK.sumberVideo.nama}
                      </a>
                    ) : (
                      PROYEK.sumberVideo.nama
                    )}
                  </>
                )}
              </figcaption>
            </figure>
          ) : (
            <MetrikHero />
          )}
        </div>
        {adaVideo && <MetrikHero />}
      </div>
    </section>
  );
}

function Demo() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const { running, detections, stats, error, health, start, stop, bisaGanti, mengganti, gantiKamera } = useDetector({
    videoRef,
    canvasRef,
  });
  const [rasio, setRasio] = useState(null);

  // Bingkai mengikuti bentuk gambar kamera, termasuk saat HP diputar.
  useEffect(() => {
    const video = videoRef.current;
    const perbarui = () => video.videoWidth && setRasio(video.videoWidth / video.videoHeight);
    video.addEventListener("loadedmetadata", perbarui);
    video.addEventListener("resize", perbarui);
    return () => {
      video.removeEventListener("loadedmetadata", perbarui);
      video.removeEventListener("resize", perbarui);
    };
  }, []);

  const adaLubang = detections.length > 0;

  return (
    <section className="coba" id="coba">
      <div className="isi">
        <Kepala label="Live Demonstration" judul="Uji SIAGA langsung di kamera Anda.">
          Arahkan kamera ke foto jalan berlubang, atau ke jalan saat Anda berdiri di tempat yang aman.
        </Kepala>

        {health?.using_placeholder_model && (
          <div className="banner">
            Backend masih memakai model placeholder yang belum dilatih untuk lubang jalan. Taruh hasil
            training di <code>backend/models/best.pt</code>, lalu nyalakan ulang backend.
          </div>
        )}
        {error && (
          <div className="banner" role="alert">
            {error}
          </div>
        )}

        <div className="stage">
          <div>
            <div
              className={`video-wrap ${adaLubang ? "alert" : ""}`}
              style={running && rasio ? { aspectRatio: rasio } : undefined}
            >
              <video ref={videoRef} className="video" muted playsInline />
              <canvas ref={canvasRef} className="overlay" />
              {!running && (
                <div className="placeholder">
                  <p>Gambar hanya dipakai untuk deteksi dan tidak disimpan.</p>
                  <button className="btn btn-terang" onClick={start}>
                    Mulai deteksi
                  </button>
                </div>
              )}
              {adaLubang && <div className="alert-tag">Lubang terdeteksi</div>}
              {running && bisaGanti && (
                <button className="btn btn-terang ganti-kamera" onClick={gantiKamera} disabled={mengganti}>
                  {mengganti ? "Mengganti…" : "Ganti kamera"}
                </button>
              )}
            </div>
            <p className="tips">Untuk hasil terbaik, gunakan cahaya yang cukup dan jaga kamera tetap stabil.</p>
          </div>

          <aside className="panel">
            <p className={`jumlah ${adaLubang ? "jumlah-ada" : ""}`}>
              <strong>{running ? detections.length : "—"}</strong>
              {running ? (adaLubang ? "lubang terdeteksi" : "Belum ada lubang terlihat") : "Deteksi belum dimulai"}
            </p>

            {adaLubang && (
              <ul className="detection-list">
                {detections.map((d, i) => (
                  <li key={i}>
                    <span>{d.label}</span>
                    <span>{(d.confidence * 100).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            )}

            <dl className="stats">
              <dt>Waktu inferensi</dt>
              <dd>{stats.inferenceMs ? `${stats.inferenceMs} ms` : "—"}</dd>
              <dt>Latensi total</dt>
              <dd>{stats.latencyMs ? `${stats.latencyMs} ms` : "—"}</dd>
              <dt>Model</dt>
              <dd>{health ? (health.using_placeholder_model ? "Placeholder COCO" : "YOLOv8s-seg") : "—"}</dd>
            </dl>

            <details>
              <summary>Informasi teknis</summary>
              <dl className="stats">
                <dt>Siapkan frame</dt>
                <dd>{stats.siapkanMs != null ? `${stats.siapkanMs} ms` : "—"}</dd>
                <dt>Kirim dan terima</dt>
                <dd>{stats.jaringanMs != null ? `${stats.jaringanMs} ms` : "—"}</dd>
                <dt>Ukuran frame</dt>
                <dd>{stats.ukuranKb != null ? `${stats.ukuranKb} KB` : "—"}</dd>
                <dt>Frame terkirim</dt>
                <dd>{stats.framesSent}</dd>
                <dt>Ambang confidence</dt>
                <dd>{health?.conf_threshold ?? "—"}</dd>
                <dt>Ukuran input</dt>
                <dd>{health ? `${health.imgsz} px` : "—"}</dd>
              </dl>
            </details>

            {running && (
              <button className="btn" onClick={stop}>
                Hentikan
              </button>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <Hero />

      <section className="terang" id="masalah">
        <div className="isi">
          <Kepala label="The Problem & Solution" judul="Permasalahan nyata, solusi berbasis teknologi." />
          <div className="dua-kolom">
            <div>
              <h3>Permasalahan</h3>
              <p>
                Lubang jalan dapat membahayakan pengguna jalan. Identifikasi secara manual membutuhkan
                pengamatan langsung dan bergantung pada kondisi lingkungan.
              </p>
            </div>
            <div>
              <h3>Solusi SIAGA</h3>
              <p>
                SIAGA memanfaatkan Computer Vision untuk mengidentifikasi lokasi dan bentuk lubang di
                dalam gambar kamera secara otomatis, dengan dukungan model YOLOv8.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="fitur">
        <div className="isi">
          <Kepala label="Key Features" judul="Lebih dari sekadar deteksi." />
          <ul className="fitur">
            {FITUR.map(([judul, isi]) => (
              <li key={judul}>
                <h3>{judul}</h3>
                <p>{isi}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Demo />

      <section className="terang" id="performa">
        <div className="isi">
          <Kepala label="Model Evaluation" judul="Mengukur performa, bukan sekadar mendeteksi.">
            Hasil evaluasi segmentation mask pada data validasi.
          </Kepala>
          <dl className="performa">
            {METRIK_UTAMA.map(([nilai, nama, arti]) => (
              <div key={nama}>
                <dt>{nama}</dt>
                <dd className="nilai">{nilai}</dd>
                <dd>{arti}</dd>
              </div>
            ))}
          </dl>
          <div className="evaluasi">
            <GrafikTraining />
            <div>
              <h3>Bounding box dan mask</h3>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Metrik</th>
                    <th scope="col">Box</th>
                    <th scope="col">Mask</th>
                  </tr>
                </thead>
                <tbody>
                  {METRIK_RINCI.map(([nama, box, mask]) => (
                    <tr key={nama}>
                      <th scope="row">{nama}</th>
                      <td>{box}</td>
                      <td>{mask}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h3>Detail pelatihan</h3>
              <dl className="stats">
                {PELATIHAN.map(([nama, isi]) => (
                  <div key={nama}>
                    <dt>{nama}</dt>
                    <dd>{isi}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section id="teknologi">
        <div className="isi">
          <Kepala label="Behind the Technology" judul="Bagaimana SIAGA bekerja?">
            Computer Vision dan aplikasi web terintegrasi dalam satu sistem deteksi otomatis.
          </Kepala>
          <ol className="alur">
            {ALUR.map(([judul, isi]) => (
              <li key={judul}>
                <h3>{judul}</h3>
                <p>{isi}</p>
              </li>
            ))}
          </ol>
          <dl className="teknologi">
            {TEKNOLOGI.map(([grup, daftar]) => (
              <div key={grup}>
                <dt>{grup}</dt>
                {daftar.map(([ikon, nama]) => (
                  <dd key={ikon}>
                    <i style={{ maskImage: `url(/tech/${ikon}.svg)`, WebkitMaskImage: `url(/tech/${ikon}.svg)` }} />
                    {nama}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="gelap" id="tentang">
        <div className="isi">
          <Kepala label="About the Project" judul="Dari permasalahan nyata menjadi aplikasi yang bisa dicoba." />
          <div className="dua-kolom">
            <div>
              <h3>Tujuan pengembangan</h3>
              <p>
                SIAGA dikembangkan sebagai proyek AI end-to-end, mulai dari pelatihan dan evaluasi model
                Computer Vision hingga integrasinya ke aplikasi web yang interaktif.
              </p>
              {PROYEK.kontribusi.length > 0 && (
                <>
                  <h3>Kontribusi</h3>
                  <ul>
                    {PROYEK.kontribusi.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                </>
              )}
              {PROYEK.github && (
                <a className="btn btn-terang" href={PROYEK.github} target="_blank" rel="noreferrer">
                  Lihat di GitHub
                </a>
              )}
            </div>
            <div>
              <h3>Keterbatasan sistem</h3>
              <ul>
                <li>SIAGA adalah prototipe dan belum menjadi perangkat keselamatan berkendara yang tervalidasi.</li>
                <li>Dengan recall 73%, sebagian lubang masih bisa terlewat.</li>
                <li>Angka performa berasal dari data validasi. Hasil di kondisi lain, seperti malam atau hujan, bisa berbeda.</li>
                <li>Jangan mengoperasikan ponsel atau menguji kamera sambil mengemudi.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
