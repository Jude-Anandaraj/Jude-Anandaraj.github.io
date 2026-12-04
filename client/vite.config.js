import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development the React app runs on 5180 and forwards API calls to Express.
// Same-origin requests through the proxy let the HttpOnly auth cookie work without extra setup.
// The API port is read from the project-root .env (PORT), so both always match.
// API_TARGET can still override it, e.g. API_TARGET=http://localhost:4000
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export default defineConfig(({ mode }) => {
  // Only used here in the config; these values are NOT exposed to the browser bundle.
  const rootEnv = loadEnv(mode, rootDir, "");
  const target = process.env.API_TARGET || `http://localhost:${rootEnv.PORT || 3000}`;

  return {
    plugins: [
      react(),
      {
        // GitHub Pages only serves real files. Copying index.html into a folder per page lets links
        // such as /signin or /assets open directly (status 200); 404.html covers anything else.
        name: "github-pages-routes",
        closeBundle() {
          const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "dist");
          const index = path.join(dist, "index.html");
          if (!fs.existsSync(index)) return;
          fs.copyFileSync(index, path.join(dist, "404.html"));
          for (const route of ["skills", "games", "upcoming", "education", "contact", "assets", "play", "projects", "signin", "signup", "profile", "admin"]) {
            fs.mkdirSync(path.join(dist, route), { recursive: true });
            fs.copyFileSync(index, path.join(dist, route, "index.html"));
          }
          // The browser games are plain files, so they get the API address (for play counts) from games/config.js
          const apiUrl = (loadEnv(mode, path.dirname(dist), "VITE_").VITE_API_URL || "").replace(/\/$/, "");
          fs.writeFileSync(path.join(dist, "games", "config.js"), `window.JGR_API_URL = ${JSON.stringify(apiUrl)};\n`);
        },
      },
    ],
    server: {
      port: 5180,
      strictPort: true, // fail clearly instead of silently moving to another port
      proxy: {
        "/api": target,
        "/auth": target,
      },
    },
  };
});
