import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const isCityAdmin = mode === "city";

  return {
    plugins: [react()],

    build: {
      outDir: isCityAdmin ? "dist-city" : "dist",
      emptyOutDir: true,

      rollupOptions: {
        input: isCityAdmin
          ? "city-admin.html"
          : "index.html",
      },
    },
  };
});