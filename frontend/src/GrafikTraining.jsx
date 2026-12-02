import { useState } from "react";
import data from "./data/riwayat_training.json";

const L = 640;
const T = 300;
const M = { atas: 14, kanan: 92, bawah: 38, kiri: 54 };
const SERI = [
  { kunci: "maskMap50", nama: "mAP@50", warna: "var(--grafik-1)" },
  { kunci: "maskMap5095", nama: "mAP@50:95", warna: "var(--grafik-2)" },
];
const n = data.epoch.length;
const x = (i) => M.kiri + (i / (n - 1)) * (L - M.kiri - M.kanan);
const y = (v) => T - M.bawah - v * (T - M.atas - M.bawah);
const persen = (v) => `${(v * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const iTerbaik = data.epoch.indexOf(data.epochTerbaik);

export default function GrafikTraining() {
  const [aktif, setAktif] = useState(null);
  const i = aktif ?? iTerbaik;

  const pilih = (e) => {
    const kotak = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - kotak.left) / kotak.width) * L;
    const idx = Math.round(((px - M.kiri) / (L - M.kiri - M.kanan)) * (n - 1));
    setAktif(Math.max(0, Math.min(n - 1, idx)));
  };

  return (
    <figure className="grafik">
      <figcaption>Perkembangan mAP segmentation mask selama pelatihan</figcaption>
      <p className="grafik-nilai">
        <span>
          Epoch {data.epoch[i]}
          {i === iTerbaik ? " (terbaik)" : ""}
        </span>
        {SERI.map((s) => (
          <span key={s.kunci}>
            <i style={{ background: s.warna }} />
            {s.nama} {persen(data[s.kunci][i])}
          </span>
        ))}
      </p>
      <svg
        viewBox={`0 0 ${L} ${T}`}
        role="img"
        aria-label={`Grafik mAP mask selama ${n} epoch. Nilai rinci tersedia pada tabel di bawah.`}
        onPointerMove={pilih}
        onPointerDown={pilih}
        onPointerLeave={() => setAktif(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={M.kiri} x2={L - M.kanan} y1={y(v)} y2={y(v)} className="garis-bantu" />
            <text x={M.kiri - 8} y={y(v) + 4} textAnchor="end">
              {v * 100}%
            </text>
          </g>
        ))}
        {[1, 25, 50, 75, 100, n].map((e) => (
          <text key={e} x={x(e - 1)} y={T - M.bawah + 18} textAnchor="middle">
            {e}
          </text>
        ))}
        <text x={(M.kiri + L - M.kanan) / 2} y={T - 3} textAnchor="middle">
          Epoch
        </text>
        <line x1={x(i)} x2={x(i)} y1={M.atas} y2={T - M.bawah} className="garis-aktif" />
        {SERI.map((s) => (
          <g key={s.kunci}>
            <polyline
              points={data[s.kunci].map((v, j) => `${x(j).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={s.warna}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx={x(i)} cy={y(data[s.kunci][i])} r="5" fill={s.warna} stroke="var(--kertas)" strokeWidth="2" />
            <text className="label-seri" x={L - M.kanan + 8} y={y(data[s.kunci][n - 1]) + 4}>
              {s.nama}
            </text>
          </g>
        ))}
      </svg>
      <details>
        <summary>Lihat sebagai tabel</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Epoch</th>
              {SERI.map((s) => (
                <th scope="col" key={s.kunci}>
                  {s.nama}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.epoch.map((e, j) =>
              j === 0 || e % 20 === 0 || j === iTerbaik || j === n - 1 ? (
                <tr key={e}>
                  <td>{e}</td>
                  {SERI.map((s) => (
                    <td key={s.kunci}>{persen(data[s.kunci][j])}</td>
                  ))}
                </tr>
              ) : null
            )}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
