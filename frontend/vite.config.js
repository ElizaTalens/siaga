import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

// Permintaan /api diteruskan ke backend di laptop, jadi HP cukup membuka satu alamat.
const proxy = { "/api": "http://127.0.0.1:8000" };

// "npm run dev"    -> http://localhost:5173 (laptop)
// "npm run dev:hp" -> https://<ip-laptop>:5174 (HP; kamera di HP wajib HTTPS)
export default defineConfig(({ mode }) => {
  const hp = mode === "hp";
  return {
    cacheDir: hp ? "node_modules/.vite-hp" : "node_modules/.vite",
    plugins: [react(), hp && basicSsl()],
    server: { host: true, port: hp ? 5174 : 5173, strictPort: hp, proxy },
    preview: { proxy },
  };
});
