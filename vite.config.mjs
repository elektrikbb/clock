import { defineConfig } from "vite";

export default defineConfig({
  build: { target: "esnext", rollupOptions: { input: "dev.html" } },
  plugins: [
    {
      name: "serve-development-entry",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/") req.url = "/dev.html";
          next();
        });
      },
    },
  ],
});
