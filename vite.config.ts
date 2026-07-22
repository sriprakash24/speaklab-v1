import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // In local dev, run `vercel dev` instead to serve /api routes,
      // or point this proxy at a locally running function server.
    },
  },
});
