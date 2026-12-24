import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Send /admin to /admin/ so the admin page loads with or without the trailing slash.
const adminSlash = (): Plugin => {
  const redirect = (req: any, res: any, next: () => void) => {
    const [path, query] = (req.url ?? "").split("?");
    if (path !== "/admin") return next();
    res.writeHead(302, { Location: query ? `/admin/?${query}` : "/admin/" });
    res.end();
  };
  return {
    name: "admin-slash",
    configureServer: (server) => void server.middlewares.use(redirect),
    configurePreviewServer: (server) => void server.middlewares.use(redirect),
  };
};

export default defineConfig({
  plugins: [react(), tailwindcss(), adminSlash()],
  build: {
    rollupOptions: {
      input: {
        site: "index.html",
        admin: "admin/index.html",
      },
    },
  },
  server: {
    host: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
      "/media": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
