import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import netlify from "@netlify/vite-plugin";

export default defineConfig(({ command }) => ({
  plugins: [react(), command === "build" && netlify()].filter(Boolean),
  server: {
    proxy: {
      "/api": {
        target: "https://open.neis.go.kr",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/hub"),
      },
    },
  },
}));
