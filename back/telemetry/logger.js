import { createLogger, format, transports } from "winston";
import { trace, context } from "@opentelemetry/api";

const { combine, timestamp, printf, colorize } = format;

// Formato customizado que injeta trace/span IDs nos logs
const otelFormat = printf(({ level, message, timestamp, ...meta }) => {
  const span = trace.getActiveSpan();
  const ctx = span?.spanContext();

  const traceId = ctx?.traceId ?? "-";
  const spanId = ctx?.spanId ?? "-";

  const metaStr = Object.keys(meta).length ? ` | ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level.toUpperCase()}] trace=${traceId} span=${spanId} | ${message}${metaStr}`;
});

export const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }), otelFormat),
  transports: [
    new transports.Console({
      format: combine(colorize({ all: true }), timestamp({ format: "HH:mm:ss.SSS" }), otelFormat),
    }),
    new transports.File({
      filename: "logs/error.log",
      level: "error",
      format: combine(timestamp(), otelFormat),
    }),
    new transports.File({
      filename: "logs/combined.log",
      format: combine(timestamp(), otelFormat),
    }),
  ],
});
