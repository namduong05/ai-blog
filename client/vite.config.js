import { defineConfig, loadEnv } from "vite";
import { cwd } from "node:process";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, cwd(), "");
  const proxy = {
    "/api": { target: env.API_PROXY_TARGET || "http://localhost:5000" },
  };
  return { plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } };
});
