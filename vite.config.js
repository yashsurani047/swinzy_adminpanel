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
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (id.includes("recharts") || id.includes("d3-")) return "charts-vendor";
            if (id.includes("lucide-react")) return "icons-vendor";
            if (id.includes("react-dom") || id.includes("/react/")) return "react-vendor";
            return undefined;
          },
        },
      },
    },
  };
});