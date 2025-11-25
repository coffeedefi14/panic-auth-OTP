import express from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import { registerOtpRoutes } from "./routes/otp";
import { InMemoryStore } from "./stores/inMemoryStore";
import { RedisStore } from "./stores/redisStore";
import { MailgunAdapter } from "./services/mailgunAdapter";
import cfg from "./config";
import path from "path";

dotenv.config();

const app = express();
app.use(bodyParser.json());
// Serve frontend from src/frontend
app.use(express.static(path.join(__dirname, "frontend")));

// Optional: fallback for SPA routing
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "index.html"));
});

// Simple structured logger
const log = (level: string, msg: string, meta?: any) => {
  const out = { ts: new Date().toISOString(), level, msg, ...meta };
  console.log(JSON.stringify(out));
};

// Choose store: Redis if REDIS_URL present, otherwise in-memory (dev)
let store: any;
if (cfg.redisUrl) {
  log("info", "Using Redis store", { redis: cfg.redisUrl });
  store = new RedisStore(cfg.redisUrl);
} else {
  log("info", "Using in-memory store (dev only)");
  store = new InMemoryStore();
}

const mailer = new MailgunAdapter({
  apiKey: cfg.mailgunApiKey,
  domain: cfg.mailgunDomain,
  baseUrl: cfg.mailgunBaseUrl,
  fromAddress: cfg.mailgunFromAddress,
  mock: cfg.mailgunMock,
});

registerOtpRoutes(app, { store, mailer });

app.get("/health", async (_, res) => {
  const redisUp = cfg.redisUrl
    ? await (async () => {
        try {
          // ping redis
          if ((store as any).client && (store as any).client.ping) {
            const p = await (store as any).client.ping();
            return p === "PONG";
          }
          return false;
        } catch (err) {
          return false;
        }
      })()
    : null;

  res.json({ status: "ok", redis: redisUp });
});

app.get("/metrics", (_, res) => res.send("# metrics placeholder\n"));

const port = cfg.port;
let server: any;
if (cfg.nodeEnv !== "test") {
  server = app.listen(port, () => {
    log("info", `OTP service listening on ${port}`, { env: cfg.nodeEnv });
  });
}

// Graceful shutdown
const shutdown = async () => {
  log("info", "Shutdown initiated");
  if (server) {
    server.close(() => {
      log("info", "HTTP server closed");
      process.exit(0);
    });
    // Force exit after timeout
    setTimeout(() => process.exit(1), 10000);
  } else {
    process.exit(0);
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export default app;
