import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 13204,
    // Add your public hostname here when serving behind a reverse proxy.
    allowedHosts: [],
  },
});
