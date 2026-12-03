import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET, VITE_API_BASE_URL } = loadEnv(mode, process.cwd(), [
    "API_PROXY_TARGET", "VITE_API_BASE_URL",
  ]);
  let target: URL;
  try {
    const configured = API_PROXY_TARGET || VITE_API_BASE_URL;
    target = new URL(configured || "http://127.0.0.1:3000", "http://127.0.0.1:3000");
    if (!["http:", "https:"].includes(target.protocol) || target.username || target.password ||
        target.hash || target.search || !["/", "/api", "/api/"].includes(target.pathname)) {
      throw new Error();
    }
  } catch {
    throw new Error("Invalid development API proxy URL");
  }

  return {
    plugins: [react()],
    envPrefix: [],
    server: {
      proxy: { "/api": { target: target.origin, changeOrigin: true } },
    },
  };
});
