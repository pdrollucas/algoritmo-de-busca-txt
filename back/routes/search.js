import { Router } from "express";
import multer from "multer";
import { SpanStatusCode } from "@opentelemetry/api";
import { ALGORITHMS, SearchContext } from "../SearchContext.js";
import { tracer } from "../telemetry/instruments.js";
import {
  executionCounter,
  executionDuration,
  comparisonHistogram,
  matchCounter,
  textSizeGauge,
  benchmarkCounter,
} from "../telemetry/instruments.js";
import { logger } from "../telemetry/logger.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ── Helpers ─────────────────────────────────────────────────────────────────

function validateSearchInput(text, pattern, algorithmKey) {
  if (!text || typeof text !== "string") return "Campo 'text' é obrigatório e deve ser uma string.";
  if (!pattern || typeof pattern !== "string") return "Campo 'pattern' é obrigatório e deve ser uma string.";
  if (!algorithmKey) return "Campo 'algorithm' é obrigatório.";
  if (!ALGORITHMS[algorithmKey]) return `Algoritmo '${algorithmKey}' não encontrado. Disponíveis: ${Object.keys(ALGORITHMS).join(", ")}`;
  if (pattern.length > text.length) return null; // valid — zero matches
  return null;
}

function recordMetrics(result, algorithmKey) {
  const attrs = { algorithm: algorithmKey };
  executionCounter.add(1, attrs);
  executionDuration.record(result.time, attrs);
  comparisonHistogram.record(result.comparisons, attrs);
  matchCounter.add(result.matches.length, attrs);
  textSizeGauge.record(result.textLength, attrs);
}

// ── GET /api/algorithms ──────────────────────────────────────────────────────
router.get("/algorithms", (_req, res) => {
  const list = Object.entries(ALGORITHMS).map(([key, algo]) => ({
    key,
    name: algo.name,
    complexity: algo.complexity,
    bestCase: algo.bestCase,
    averageCase: algo.averageCase,
  }));
  res.json({ algorithms: list });
});

// ── POST /api/search ─────────────────────────────────────────────────────────
router.post("/search", async (req, res) => {
  const { text, pattern, algorithm: algorithmKey } = req.body;

  const validationError = validateSearchInput(text, pattern, algorithmKey);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  return tracer.startActiveSpan(`search.${algorithmKey}`, async (span) => {
    try {
      span.setAttributes({
        "search.algorithm": algorithmKey,
        "search.text_length": text.length,
        "search.pattern_length": pattern.length,
        "search.pattern": pattern.slice(0, 100),
      });

      logger.info("Iniciando busca", { algorithm: algorithmKey, textLength: text.length, patternLength: pattern.length });

      const context = new SearchContext(ALGORITHMS[algorithmKey]);
      const result = context.execute(text, pattern);

      span.setAttributes({
        "search.matches_count": result.matches.length,
        "search.comparisons": result.comparisons,
        "search.duration_ms": result.time,
      });
      span.setStatus({ code: SpanStatusCode.OK });

      recordMetrics(result, algorithmKey);

      logger.info("Busca concluída", {
        algorithm: algorithmKey,
        matches: result.matches.length,
        comparisons: result.comparisons,
        durationMs: result.time.toFixed(4),
      });

      res.json({ success: true, result });
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      logger.error("Erro na busca", { algorithm: algorithmKey, error: err.message });
      res.status(500).json({ error: "Erro interno durante a busca." });
    } finally {
      span.end();
    }
  });
});

// ── POST /api/search/file ────────────────────────────────────────────────────
router.post("/search/file", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Arquivo não enviado." });

  const text = req.file.buffer.toString("utf-8");
  const { pattern, algorithm: algorithmKey } = req.body;

  const validationError = validateSearchInput(text, pattern, algorithmKey);
  if (validationError) return res.status(400).json({ error: validationError });

  return tracer.startActiveSpan(`search.file.${algorithmKey}`, async (span) => {
    try {
      span.setAttributes({
        "search.algorithm": algorithmKey,
        "search.text_length": text.length,
        "search.file_name": req.file.originalname,
        "search.pattern": pattern.slice(0, 100),
      });

      logger.info("Busca em arquivo iniciada", {
        algorithm: algorithmKey,
        file: req.file.originalname,
        fileSize: req.file.size,
      });

      const context = new SearchContext(ALGORITHMS[algorithmKey]);
      const result = context.execute(text, pattern);

      span.setAttributes({
        "search.matches_count": result.matches.length,
        "search.comparisons": result.comparisons,
        "search.duration_ms": result.time,
      });
      span.setStatus({ code: SpanStatusCode.OK });

      recordMetrics(result, algorithmKey);

      logger.info("Busca em arquivo concluída", {
        algorithm: algorithmKey,
        matches: result.matches.length,
        durationMs: result.time.toFixed(4),
      });

      res.json({ success: true, result, fileName: req.file.originalname });
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      logger.error("Erro na busca em arquivo", { error: err.message });
      res.status(500).json({ error: "Erro interno ao processar arquivo." });
    } finally {
      span.end();
    }
  });
});

// ── POST /api/benchmark ──────────────────────────────────────────────────────
router.post("/benchmark", async (req, res) => {
  const { text, pattern } = req.body;

  if (!text || !pattern) {
    return res.status(400).json({ error: "Campos 'text' e 'pattern' são obrigatórios." });
  }

  return tracer.startActiveSpan("search.benchmark", async (span) => {
    try {
      span.setAttributes({
        "benchmark.text_length": text.length,
        "benchmark.pattern_length": pattern.length,
        "benchmark.algorithms": Object.keys(ALGORITHMS).join(","),
      });

      logger.info("Benchmark iniciado", { textLength: text.length, patternLength: pattern.length });

      const results = {};

      for (const [key, algo] of Object.entries(ALGORITHMS)) {
        const algoSpan = tracer.startSpan(`benchmark.${key}`, {}, span.spanContext ? undefined : undefined);

        const context = new SearchContext(algo);
        const result = context.execute(text, pattern);
        results[key] = result;

        recordMetrics(result, key);
        algoSpan.end?.();
      }

      benchmarkCounter.add(1);

      span.setStatus({ code: SpanStatusCode.OK });
      logger.info("Benchmark concluído", {
        algorithms: Object.keys(results),
        textLength: text.length,
      });

      res.json({ success: true, results, textLength: text.length, patternLength: pattern.length });
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      logger.error("Erro no benchmark", { error: err.message });
      res.status(500).json({ error: "Erro interno no benchmark." });
    } finally {
      span.end();
    }
  });
});

// ── POST /api/benchmark/file ─────────────────────────────────────────────────
router.post("/benchmark/file", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Arquivo não enviado." });

  const text = req.file.buffer.toString("utf-8");
  const { pattern } = req.body;

  if (!pattern) return res.status(400).json({ error: "Campo 'pattern' é obrigatório." });

  return tracer.startActiveSpan("search.benchmark.file", async (span) => {
    try {
      span.setAttributes({
        "benchmark.text_length": text.length,
        "benchmark.file_name": req.file.originalname,
      });

      const results = {};
      for (const [key, algo] of Object.entries(ALGORITHMS)) {
        const context = new SearchContext(algo);
        results[key] = context.execute(text, pattern);
        recordMetrics(results[key], key);
      }

      benchmarkCounter.add(1, { source: "file" });
      span.setStatus({ code: SpanStatusCode.OK });

      logger.info("Benchmark de arquivo concluído", { file: req.file.originalname });

      res.json({ success: true, results, textLength: text.length, patternLength: pattern.length, fileName: req.file.originalname });
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      logger.error("Erro no benchmark de arquivo", { error: err.message });
      res.status(500).json({ error: "Erro interno." });
    } finally {
      span.end();
    }
  });
});

// ── POST /api/step ───────────────────────────────────────────────────────────
router.post("/step", (req, res) => {
  const { text, pattern, algorithm: algorithmKey } = req.body;

  const validationError = validateSearchInput(text, pattern, algorithmKey);
  if (validationError) return res.status(400).json({ error: validationError });

  // Limita o step-by-step a textos menores para não explodir a resposta
  if (text.length > 5000) {
    return res.status(400).json({ error: "Step-by-step limitado a textos com até 5.000 caracteres." });
  }

  try {
    const context = new SearchContext(ALGORITHMS[algorithmKey]);
    const steps = [];
    for (const step of context.executeStepByStep(text, pattern)) {
      steps.push(step);
      if (steps.length >= 2000) break; // limite de segurança
    }

    res.json({ success: true, steps, algorithm: algorithmKey });
  } catch (err) {
    logger.error("Erro no step-by-step", { error: err.message });
    res.status(500).json({ error: "Erro interno." });
  }
});

export default router;
