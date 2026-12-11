import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import env from "./config/env.js";
import { isDatabaseConnected } from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import qualificationRoutes from "./routes/qualificationRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import inquiryRoutes from "./routes/inquiryRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import downloadRoutes from "./routes/downloadRoutes.js";
import playRoutes from "./routes/playRoutes.js";
import scoreRoutes from "./routes/scoreRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

// Security headers. The CSP allows the model-viewer script, YouTube trailers and blob: models.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // model-viewer (3D assets page) compiles WebAssembly and loads its Draco/KTX2 decoders from gstatic
        scriptSrc: ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", "https://ajax.googleapis.com", "https://www.gstatic.com"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "blob:", "data:", "https://www.gstatic.com"],
        mediaSrc: ["'self'", "blob:"],
        workerSrc: ["'self'", "blob:"],
        frameSrc: ["https://www.youtube.com", "https://www.youtube-nocookie.com", "https://player.vimeo.com"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

// The React dev server runs on another port; allow it to send the auth cookie.
app.use(cors({ origin: env.clientOrigin.split(",").map((o) => o.trim()), credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok", database: isDatabaseConnected() ? "connected" : "disconnected" });
});

// API routes
app.use("/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/qualifications", qualificationRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/downloads", downloadRoutes);
app.use("/api/plays", playRoutes);
app.use("/api/scores", scoreRoutes);

// Unknown API URLs -> JSON 404
app.use(["/api", "/auth"], notFound);

// In production, Express also serves the built React app (client/dist)
const distDir = path.join(env.rootDir, "client", "dist");
if (env.isProduction && fs.existsSync(distDir)) {
  // redirect: false so /assets (a React route) is not redirected to the dist/assets folder
  app.use(express.static(distDir, { redirect: false }));
  app.get(/^(?!\/(api|auth)\/).*/, (req, res) => res.sendFile(path.join(distDir, "index.html")));
}

app.use(errorHandler);

export default app;
