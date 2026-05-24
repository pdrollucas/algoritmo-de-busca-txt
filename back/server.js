// !! OTel SDK deve ser inicializado ANTES de qualquer import de aplicação
import { startTelemetry } from "./telemetry/sdk.js";
startTelemetry();

import express from "express";
import cors from "cors";
import { mkdir } from "fs/promises";
import { logger } from "./telemetry/logger.js";
import searchRoutes from "./routes/search.js";

const PORT = process.env.PORT || 3001;

// Garante que a pasta de logs existe
await mkdir("logs", { recursive: true });

const app = express();

// ── Middlewares ──────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Log de todas as requisições
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`, { ip: req.ip, contentLength: req.get("content-length") });
  next();
});

// ── Rotas ────────────────────────────────────────────────────────────────────
app.use("/api", searchRoutes);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), version: "1.0.0" });
});

// ── Error handler ────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  logger.error("Erro não tratado", { message: err.message, stack: err.stack });
  res.status(500).json({ error: "Erro interno do servidor." });
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`Servidor iniciado na porta ${PORT}`);
  logger.info(`Health check: http://localhost:${PORT}/health`);
});
