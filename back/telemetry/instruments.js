import { metrics, trace } from "@opentelemetry/api";

// ── Tracer ──────────────────────────────────────────────────────────────────
export const tracer = trace.getTracer("search-algorithms", "1.0.0");

// ── Meter ───────────────────────────────────────────────────────────────────
const meter = metrics.getMeter("search-algorithms", "1.0.0");

// Contador de execuções por algoritmo
export const executionCounter = meter.createCounter("search.executions", {
  description: "Número total de execuções por algoritmo",
  unit: "executions",
});

// Histograma de tempo de execução
export const executionDuration = meter.createHistogram("search.duration_ms", {
  description: "Tempo de execução em milissegundos",
  unit: "ms",
  advice: { explicitBucketBoundaries: [0, 0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000] },
});

// Histograma de número de comparações
export const comparisonHistogram = meter.createHistogram("search.comparisons", {
  description: "Número de comparações realizadas por busca",
  unit: "comparisons",
  advice: { explicitBucketBoundaries: [0, 100, 500, 1000, 5000, 10000, 50000, 100000] },
});

// Contador de ocorrências encontradas
export const matchCounter = meter.createCounter("search.matches_found", {
  description: "Número total de ocorrências encontradas",
  unit: "matches",
});

// Gauge do tamanho do texto processado
export const textSizeGauge = meter.createHistogram("search.text_size_chars", {
  description: "Tamanho do texto processado em caracteres",
  unit: "chars",
  advice: { explicitBucketBoundaries: [100, 1000, 10000, 100000, 500000, 1000000] },
});

// Contador de comparações de todos os algoritmos (para benchmark)
export const benchmarkCounter = meter.createCounter("search.benchmarks", {
  description: "Número de benchmarks comparativos executados",
  unit: "benchmarks",
});
