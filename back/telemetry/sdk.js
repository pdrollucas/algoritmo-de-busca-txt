import { NodeSDK } from "@opentelemetry/sdk-node";
import { Resource } from "@opentelemetry/resources";
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { SimpleSpanProcessor } from "@opentelemetry/sdk-trace-base";

const OTEL_ENDPOINT = process.env.OTEL_ENDPOINT || "http://localhost:4318";

const resource = new Resource({
  [ATTR_SERVICE_NAME]: "search-algorithms",
  [ATTR_SERVICE_VERSION]: "1.0.0",
  "deployment.environment": process.env.NODE_ENV || "development",
});

const traceExporter = new OTLPTraceExporter({
  url: `${OTEL_ENDPOINT}/v1/traces`,
});

const metricExporter = new OTLPMetricExporter({
  url: `${OTEL_ENDPOINT}/v1/metrics`,
});

export const sdk = new NodeSDK({
  resource,
  spanProcessor: new SimpleSpanProcessor(traceExporter),
  metricReader: new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 5000,
  }),
});

export function startTelemetry() {
  sdk.start();
  console.log("[OTel] SDK inicializado e exportando para:", OTEL_ENDPOINT);

  process.on("SIGTERM", async () => {
    await sdk.shutdown();
    console.log("[OTel] SDK encerrado com sucesso.");
  });
}
